# fact_check_agent.py — Version 4 Agents LangGraph

import asyncio
import os
import time
import datetime
from typing import Annotated, List
from typing_extensions import TypedDict
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI

# ── LangGraph ────────────────────────────────────────────────────────
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

# ── LangChain ────────────────────────────────────────────────────────
from langchain_core.messages import (
    HumanMessage, SystemMessage,
    BaseMessage, ToolMessage
)
from langchain_mcp_adapters.client import MultiServerMCPClient
import json

load_dotenv()


def parse_mcp_result(result) -> dict | list:
    """Convertit le résultat brut d'un outil MCP (str, list de content, dict) en dict/list Python."""
    if isinstance(result, dict):
        return result
    if isinstance(result, list):
        # Parfois c'est une liste de dicts Python directs
        if result and isinstance(result[0], dict) and "sources" not in result[0] and "text" not in result[0]:
            return result
        # Sinon c'est une liste de TextContent MCP → extraire le JSON du premier item
        if result:
            item = result[0]
            text = item.get("text") if isinstance(item, dict) else getattr(item, "text", None)
            if text:
                try:
                    return json.loads(text)
                except Exception:
                    return text  # texte brut (ex: rapport formaté)
        return {}
    if isinstance(result, str):
        try:
            return json.loads(result)
        except Exception:
            return {}
    return {}

# ════════════════════════════════════════════════════════════════════
# ÉTAPE 1 — State partagé entre les 4 agents (cours LangGraph étape 1)
# ════════════════════════════════════════════════════════════════════
class AgentState(TypedDict):
    messages        : Annotated[List[BaseMessage], add_messages]
    claim           : str    # affirmation originale
    sources         : list   # résultat Agent 1 Recherche
    analyse         : dict   # résultat Agent 2 Analyse
    score_fiabilite : float  # résultat Agent 2 detect_bias
    verdict         : dict   # résultat Agent 3 Verdict
    rapport         : str    # résultat Agent 4 Rapport


# ════════════════════════════════════════════════════════════════════
# ÉTAPE 2 — LLM + Client MCP (3 serveurs)
# ════════════════════════════════════════════════════════════════════
llm = ChatOpenAI(
    model="openai/gpt-4o-mini",
    api_key=os.getenv("OPENROUTER_API_KEY"),
    base_url="https://openrouter.ai/api/v1",
    temperature=0
)

client = MultiServerMCPClient({
    "search": {
        "command": "python",
        "args": ["servers/search_server.py"],
        "transport": "stdio",
    },
    "analysis": {
        "command": "python",
        "args": ["servers/analysis_server.py"],
        "transport": "stdio",
    },
    "verdict": {
        "command": "python",
        "args": ["servers/verdict_server.py"],
        "transport": "stdio",
    },
})

# ════════════════════════════════════════════════════════════════════
# MIDDLEWARE — Audit + Retry (cours section 10.10)
# ════════════════════════════════════════════════════════════════════
def audit_tool_call(tool_name: str, args: dict, debut: float):
    duree = round(time.time() - debut, 2)
    ts    = datetime.datetime.now(datetime.UTC).strftime("%H:%M:%S")
    print(f"\n[AUDIT {ts}] outil={tool_name}")
    print(f"             args={args}")
    print(f"             durée={duree}s | status=OK")


async def run_with_retry(tool, args, config, max_retries=3):
    last_error = None
    for attempt in range(1, max_retries + 1):
        try:
            return await tool.ainvoke(args, config)
        except (ConnectionError, TimeoutError) as e:
            last_error = e
            wait       = 2 ** (attempt - 1)
            print(f"[RETRY {attempt}/{max_retries}] outil={tool.name} attente={wait}s")
            await asyncio.sleep(wait)
    return f"Outil indisponible après {max_retries} tentatives : {last_error}"


async def call_tool(tool, args):
    """Appelle un outil MCP avec audit et retry."""
    debut  = time.time()
    result = await run_with_retry(tool, args, config={})
    audit_tool_call(tool.name, args, debut)
    return result


# ════════════════════════════════════════════════════════════════════
# ÉTAPE 3 — Les 4 Nœuds Agents (cours LangGraph étape 3)
# ════════════════════════════════════════════════════════════════════

# ── Agent 1 : Recherche ──────────────────────────────────────────────
# Agent 1 — REMPLACE le return par ceci
async def agent_recherche(state: AgentState) -> AgentState:
    print("\n" + "="*50)
    print("🔎 AGENT 1 — RECHERCHE")
    print("="*50)

    claim = state["claim"]

    result = await call_tool(
        tools_map["search_claim"],
        {"claim": claim}
    )

    result  = parse_mcp_result(result)
    sources = result.get("sources", []) if isinstance(result, dict) else []

    print(f"   → {len(sources)} sources trouvées")

    return {
        "sources" : sources,
        "messages": [HumanMessage(
            content=f"Agent Recherche : {len(sources)} sources trouvées pour '{claim}'"
        )]
    }


# ── Agent 2 : Analyse ────────────────────────────────────────────────
async def agent_analyse(state: AgentState) -> AgentState:
    print("\n" + "="*50)
    print("🧪 AGENT 2 — ANALYSE (LLM)")
    print("="*50)

    sources = state["sources"]
    claim   = state["claim"]

    if not sources:
        print("   → Aucune source à analyser")
        return {
            "analyse"        : {"resume": {"nb_confirme": 0, "nb_contredit": 0, "nb_neutre": 0}},
            "score_fiabilite": 0.0,
            "messages"       : [HumanMessage(content="Agent Analyse : aucune source trouvée")]
        }

    # Construire le bloc texte des sources pour le LLM
    sources_text = ""
    for i, src in enumerate(sources, 1):
        titre   = src.get("title", "")
        contenu = src.get("content", "")[:400]
        sources_text += f"\nSource {i}:\n  Titre: {titre}\n  Contenu: {contenu}\n"

    prompt = f"""Tu es un expert en vérification des faits (fact-checking).

Affirmation à vérifier : "{claim}"

Voici {len(sources)} sources trouvées sur internet :
{sources_text}

Pour chaque source, analyse si elle CONFIRME, CONTREDIT ou est NEUTRE par rapport à l'affirmation.

Règles :
- CONFIRME : la source appuie directement l'affirmation ou présente des preuves en sa faveur.
- CONTREDIT : la source réfute l'affirmation ou présente des preuves contraires.
- NEUTRE : la source parle du sujet mais ne prend pas position claire.

Réponds UNIQUEMENT avec ce format exact (une ligne par source, rien d'autre) :
Source 1: confirme
Source 2: contredit
Source 3: neutre
..."""

    print(f"   → Analyse LLM de {len(sources)} sources...")
    llm_response = await llm.ainvoke([
        SystemMessage(content="Tu es un fact-checker expert. Réponds uniquement dans le format demandé."),
        HumanMessage(content=prompt)
    ])

    # Parser la réponse LLM
    confirme  = []
    contredit = []
    neutre    = []

    lines = llm_response.content.strip().split("\n")
    for i, src in enumerate(sources):
        classification = "neutre"
        if i < len(lines):
            line = lines[i].lower()
            if "contredit" in line:
                classification = "contredit"
            elif "confirme" in line:
                classification = "confirme"

        src_info = {
            "site"          : src.get("site", ""),
            "title"         : src.get("title", ""),
            "classification": classification
        }

        if classification == "contredit":
            contredit.append(src_info)
        elif classification == "confirme":
            confirme.append(src_info)
        else:
            neutre.append(src_info)

    # detect_bias pour le score de fiabilité (inchangé)
    bias  = await call_tool(tools_map["detect_bias"], {"sources": sources})
    bias  = parse_mcp_result(bias)
    score = bias.get("score_fiabilite", 0) if isinstance(bias, dict) else 0

    analyse = {
        "claim"    : claim,
        "confirme" : confirme,
        "contredit": contredit,
        "neutre"   : neutre,
        "resume"   : {
            "nb_confirme" : len(confirme),
            "nb_contredit": len(contredit),
            "nb_neutre"   : len(neutre)
        }
    }

    resume = analyse["resume"]
    print(f"   → confirme={resume['nb_confirme']} | contredit={resume['nb_contredit']} | neutre={resume['nb_neutre']} | score={score}")

    return {
        "analyse"        : analyse,
        "score_fiabilite": score,
        "messages"       : [HumanMessage(
            content=f"Agent Analyse LLM : confirme={resume['nb_confirme']}, contredit={resume['nb_contredit']}, score={score}"
        )]
    }


# ── Agent 3 : Verdict ────────────────────────────────────────────────
# Agent 3 — REMPLACE le return par ceci
async def agent_verdict(state: AgentState) -> AgentState:
    print("\n" + "="*50)
    print("⚖️  AGENT 3 — VERDICT")
    print("="*50)

    analyse = state["analyse"]
    resume  = analyse.get("resume", {"nb_confirme": 0, "nb_contredit": 0, "nb_neutre": 0})

    verdict = await call_tool(
        tools_map["generate_verdict"],
        {
            "claim"          : state["claim"],
            "nb_confirme"    : resume.get("nb_confirme", 0),
            "nb_contredit"   : resume.get("nb_contredit", 0),
            "nb_neutre"      : resume.get("nb_neutre", 0),
            "score_fiabilite": state["score_fiabilite"]
        }
    )

  

    verdict = parse_mcp_result(verdict)
    if isinstance(verdict, list):
        verdict = next((item for item in verdict if isinstance(item, dict) and "verdict" in item), {})


    return {
        "verdict" : verdict,
        "messages": [HumanMessage(
            content=f"Agent Verdict : {verdict.get('verdict')} — confiance {verdict.get('niveau_confiance')}"
        )]
    }


# ── Agent 4 : Rapport ────────────────────────────────────────────────
# Agent 4 — REMPLACE le return par ceci
async def agent_rapport(state: AgentState) -> AgentState:
    print("\n" + "="*50)
    print("📋 AGENT 4 — RAPPORT")
    print("="*50)

    verdict = state["verdict"]

    rapport = await call_tool(
        tools_map["format_report"],
        {
            "claim"           : state["claim"],
            "verdict"         : verdict.get("verdict", ""),
            "explication"     : verdict.get("explication", ""),
            "niveau_confiance": verdict.get("niveau_confiance", ""),
            "sources"         : state["sources"]
        }
    )

    rapport_parsed = parse_mcp_result(rapport)
    if isinstance(rapport_parsed, str):
        rapport_texte = rapport_parsed
    elif isinstance(rapport_parsed, dict) and "text" in rapport_parsed:
        rapport_texte = rapport_parsed["text"]
    else:
        rapport_texte = str(rapport_parsed)

    print("   → Rapport généré ✅")

    return {
        "rapport" : rapport_texte,
        "messages": [HumanMessage(
            content="Agent Rapport : rapport final généré"
        )]
    }


# ════════════════════════════════════════════════════════════════════
# ÉTAPE 4 — Construction du graphe (cours LangGraph étape 4)
# ════════════════════════════════════════════════════════════════════
async def build_graph():

    # Récupère tous les outils des 3 serveurs
    tools = await client.get_tools()

    print(f"\n→ {len(tools)} outils découverts :")
    for t in tools:
        print(f"   • {t.name}")

    # Index global des outils par nom
    global tools_map
    tools_map = {tool.name: tool for tool in tools}

    # ── Construction du graphe séquentiel ───────────────────────────
    workflow = StateGraph(AgentState)

    # Ajout des 4 nœuds agents
    workflow.add_node("agent_recherche", agent_recherche)
    workflow.add_node("agent_analyse",   agent_analyse)
    workflow.add_node("agent_verdict",   agent_verdict)
    workflow.add_node("agent_rapport",   agent_rapport)

    # Edges séquentiels : 1 → 2 → 3 → 4
    workflow.add_edge(START,             "agent_recherche")
    workflow.add_edge("agent_recherche", "agent_analyse")
    workflow.add_edge("agent_analyse",   "agent_verdict")
    workflow.add_edge("agent_verdict",   "agent_rapport")
    workflow.add_edge("agent_rapport",   END)

    graph = workflow.compile()
    return graph


# ════════════════════════════════════════════════════════════════════
# ÉTAPE 5 — Exécution (cours LangGraph étape 5)
# ════════════════════════════════════════════════════════════════════
async def main():

    graph = await build_graph()

    affirmation = "paris est la capital du maroc"

    print(f"\n🔍 Vérification : '{affirmation}'")
    print("=" * 50)

    reponse = await graph.ainvoke(input={
        "claim"   : affirmation,
        "messages": [HumanMessage(content=affirmation)]
    })

    print("\n\n" + "="*50)
    print("📋 RÉSULTAT FINAL")
    print("="*50)
    print(reponse["rapport"])


asyncio.run(main())