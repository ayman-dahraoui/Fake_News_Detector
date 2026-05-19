from mcp.server.fastmcp import FastMCP
from dotenv import load_dotenv
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')
load_dotenv()

# 1. Instance du serveur
mcp = FastMCP("verdict-server")


@mcp.tool()
def generate_verdict(
    claim: str,
    nb_confirme: int,
    nb_contredit: int,
    nb_neutre: int,
    score_fiabilite: float
) -> dict:
    """
    Génère un verdict final basé sur l'analyse des sources.
    Utilise cet outil APRÈS analyze_sources et detect_bias.
    
    Args:
        claim: L'affirmation originale vérifiée.
        nb_confirme: Nombre de sources qui confirment l'affirmation.
        nb_contredit: Nombre de sources qui contredisent l'affirmation.
        nb_neutre: Nombre de sources neutres.
        score_fiabilite: Score de fiabilité des sources (entre 1 et 3).
    
    Returns:
        Dict avec verdict, explication et niveau de confiance.
    """

    # Calcul du verdict
    # ─────────────────────────────────────────
    # Règle 1 : plus de sources contredisent → FAUX
    # Règle 2 : plus de sources confirment   → VRAI
    # Règle 3 : égalité ou pas assez d'info  → INCERTAIN
    # ─────────────────────────────────────────

    total_sources = nb_confirme + nb_contredit + nb_neutre

    if total_sources == 0:
        return {
            "claim": claim,
            "verdict": "⚠️ INCERTAIN",
            "explication": "Aucune source trouvée pour vérifier cette affirmation.",
            "niveau_confiance": "faible"
        }

    if nb_contredit > nb_confirme:
        verdict = "❌ FAUX"
        explication = (
            f"{nb_contredit} source(s) sur {total_sources} "
            f"contredisent cette affirmation."
        )

    elif nb_confirme > nb_contredit:
        verdict = "✅ VRAI"
        explication = (
            f"{nb_confirme} source(s) sur {total_sources} "
            f"confirment cette affirmation."
        )

    else:
        verdict = "⚠️ INCERTAIN"
        explication = (
            f"Les sources sont partagées : "
            f"{nb_confirme} confirment, {nb_contredit} contredisent."
        )

    # Calcul du niveau de confiance
    # basé sur le score de fiabilité de detect_bias
    if score_fiabilite >= 2.5:
        niveau_confiance = "élevé"
    elif score_fiabilite >= 1.5:
        niveau_confiance = "moyen"
    else:
        niveau_confiance = "faible"

    return {
        "claim": claim,
        "verdict": verdict,
        "explication": explication,
        "niveau_confiance": niveau_confiance,
        "score_fiabilite": score_fiabilite,
        "stats": {
            "total_sources": total_sources,
            "nb_confirme": nb_confirme,
            "nb_contredit": nb_contredit,
            "nb_neutre": nb_neutre
        }
    }


@mcp.tool()
def format_report(
    claim: str,
    verdict: str,
    explication: str,
    niveau_confiance: str,
    sources: list[dict]
) -> str:
    """
    Formate le rapport final en texte lisible pour l'utilisateur.
    Utilise cet outil EN DERNIER après generate_verdict.

    Args:
        claim: L'affirmation vérifiée.
        verdict: Le verdict généré (VRAI/FAUX/INCERTAIN).
        explication: L'explication du verdict.
        niveau_confiance: Le niveau de confiance (élevé/moyen/faible).
        sources: La liste des sources utilisées.

    Returns:
        Rapport final formaté en texte.
    """

    # Construction du rapport
    rapport = f"""
╔══════════════════════════════════════════╗
         🔍 RAPPORT DE VÉRIFICATION
╚══════════════════════════════════════════╝

📌 AFFIRMATION :
   "{claim}"

{verdict}

📊 EXPLICATION :
   {explication}

🎯 NIVEAU DE CONFIANCE : {niveau_confiance}

🌐 SOURCES CONSULTÉES :
"""
    # Ajout de chaque source
    for i, source in enumerate(sources, 1):
        rapport += f"   {i}. {source.get('site', 'Source inconnue')}\n"
        rapport += f"      → {source.get('title', '')}\n"

    rapport += """
══════════════════════════════════════════
   ⚠️  Ce rapport est généré par IA.
   Vérifiez toujours les sources directement.
══════════════════════════════════════════
"""
    return rapport


# 2. Lancement stdio
if __name__ == "__main__":
    mcp.run(transport="stdio")