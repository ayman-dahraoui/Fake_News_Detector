from mcp.server.fastmcp import FastMCP
from dotenv import load_dotenv

load_dotenv()

# 1. Instance du serveur
mcp = FastMCP("analysis-server")


@mcp.tool()
def analyze_sources(sources: list[dict], claim: str) -> dict:
    """
    Analyse une liste de sources pour déterminer si elles confirment
    ou contredisent une affirmation donnée.
    Utilise cet outil APRÈS search_claim pour analyser les résultats.

    Args:
        sources: Liste de sources retournées par search_claim.
                 Chaque source contient 'site', 'title', 'content', 'score'.
        claim: L'affirmation originale à vérifier.

    Returns:
        Dict avec 'confirme', 'contredit', 'neutre' et 'analyse_detail'.
    """

    confirme = []
    contredit = []
    neutre = []

    # Mots-clés qui indiquent une CONFIRMATION
    mots_confirmation = [
        "prouvé", "confirmé", "vrai", "réel", "exact",
        "scientifiquement", "démontré", "officiel", "certifié",
        "proven", "confirmed", "true", "real", "verified"
    ]

    # Mots-clés qui indiquent une CONTRADICTION
    mots_contradiction = [
        "faux", "mythe", "théorie", "complot", "démenti",
        "contredit", "réfuté", "fake", "false", "incorrect",
        "debunked", "misinformation", "conspiracy", "erreur"
    ]

    for source in sources:
        content = source.get("content", "").lower()
        title = source.get("title", "").lower()
        texte_complet = content + " " + title

        score_confirmation = sum(
            1 for mot in mots_confirmation if mot in texte_complet
        )
        score_contradiction = sum(
            1 for mot in mots_contradiction if mot in texte_complet
        )

        source_info = {
            "site": source.get("site", ""),
            "title": source.get("title", ""),
            "score_pertinence": source.get("score", 0),
            "score_confirmation": score_confirmation,
            "score_contradiction": score_contradiction
        }

        if score_contradiction > score_confirmation:
            contredit.append(source_info)
        elif score_confirmation > score_contradiction:
            confirme.append(source_info)
        else:
            neutre.append(source_info)

    return {
        "claim": claim,
        "total_sources": len(sources),
        "confirme": confirme,
        "contredit": contredit,
        "neutre": neutre,
        "resume": {
            "nb_confirme": len(confirme),
            "nb_contredit": len(contredit),
            "nb_neutre": len(neutre)
        }
    }


@mcp.tool()
def detect_bias(sources: list[dict]) -> dict:
    """
    Évalue la fiabilité globale des sources trouvées.
    Utilise cet outil APRÈS analyze_sources pour scorer la fiabilité.

    Args:
        sources: Liste de sources retournées par search_claim.

    Returns:
        Dict avec le score de fiabilité global et le détail par source.
    """

    # Sites reconnus comme fiables
    SITES_FIABLES = [
        "wikipedia.org", "who.int", "oms.int", "nasa.gov",
        "nature.com", "pubmed.ncbi", "reuters.com", "lemonde.fr",
        "nationalgeographic", "bbc.com", "franceinfo.fr",
        "scientificamerican.com", "britannica.com"
    ]

    # Sites à faible fiabilité
    SITES_FAIBLES = [
        "facebook.com", "twitter.com", "tiktok.com",
        "forum", "blog", "wordpress", "tumblr"
    ]

    detail = []
    score_total = 0

    for source in sources:
        site = source.get("site", "").lower()

        if any(fiable in site for fiable in SITES_FIABLES):
            fiabilite = "haute"
            score = 3
        elif any(faible in site for faible in SITES_FAIBLES):
            fiabilite = "faible"
            score = 1
        else:
           fiabilite = "moyenne"
           score = 2

        score_total += score
        detail.append({
            "site": source.get("site", ""),
            "fiabilite": fiabilite,
            "score": score
        })

    # Score moyen sur 3
    nb_sources = len(sources)
    score_moyen = round(score_total / nb_sources, 2) if nb_sources > 0 else 0

    if score_moyen >= 2.5:
        niveau_global = "Sources fiables"
    elif score_moyen >= 1.5:
        niveau_global = "Sources moyennement fiables"
    else:
        niveau_global = "Sources peu fiables"

    return {
        "score_fiabilite": score_moyen,
        "niveau_global": niveau_global,
        "detail_sources": detail,
        "nb_sources_analysees": nb_sources
    }


# 2. Lancement stdio
if __name__ == "__main__":
    mcp.run(transport="stdio")