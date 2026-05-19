# servers/search_server.py

from mcp.server.fastmcp import FastMCP
from tavily import TavilyClient
from dotenv import load_dotenv
import os
import re
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')
load_dotenv()

mcp    = FastMCP("search-server")
client = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))


def nettoyer_texte(texte: str, max_chars: int = 150) -> str:
    """Nettoie le texte pour éviter les erreurs Groq."""
    if not texte:
        return ""
    texte = re.sub(r'[*#\n\t\\]', ' ', texte)
    texte = re.sub(r'["\']', '', texte)
    texte = re.sub(r'\s+', ' ', texte).strip()
    return texte[:max_chars]


@mcp.tool()
def search_claim(claim: str) -> dict:
    """
    Recherche une affirmation sur le web via Tavily.
    Utilise cet outil EN PREMIER pour toute affirmation à vérifier.
    Retourne une liste de sources web réelles avec leur contenu.

    Args:
        claim: L affirmation à vérifier.

    Returns:
        Dict avec claim, found, tavily_answer et sources.
    """

    
    try:
       
        response = client.search(
            query=claim,
            max_results=5,          # ← plus de résultats
            include_answer=True,
            search_depth="advanced" # ← recherche plus profonde
        )
        sources = []
        for result in response.get("results", []):
            url = result.get("url", "")
            

            
            if any(x in url for x in [
             
             "spotify.com",
             "amazon.com"
            ]):
              continue
            
            sources.append({
                "site"   : url,
                "title"  : nettoyer_texte(result.get("title", ""),   80),
                "content": nettoyer_texte(result.get("content", ""), 150),
                "score"  : result.get("score", 0)
            })

        return {
            "claim"        : claim,
            "found"        : len(sources) > 0,
            "tavily_answer": nettoyer_texte(
                response.get("answer", ""), 200
            ),
            "sources"      : sources
        }

    except Exception as e:
        return {
            "claim"  : claim,
            "found"  : False,
            "sources": [],
            "error"  : str(e)
        }


@mcp.tool()
def fetch_source(url: str) -> dict:
    """
    Récupère le contenu complet d une URL spécifique.
    Utilise cet outil pour approfondir une source trouvée.

    Args:
        url: L URL complète de la source à analyser.

    Returns:
        Dict avec le contenu de la page.
    """
    try:
        response = client.extract(urls=[url])
        if response.get("results"):
            result  = response["results"][0]
            content = result.get("raw_content", "")
            return {
                "url"    : url,
                "content": nettoyer_texte(content, 200),
                "success": True
            }
        return {"url": url, "content": "", "success": False}

    except Exception as e:
        return {"url": url, "success": False, "error": str(e)}


if __name__ == "__main__":
    mcp.run(transport="stdio")