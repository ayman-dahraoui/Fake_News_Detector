# middlewares.py

import time
from datetime import datetime
from langchain_core.messages import ToolMessage


# ── MIDDLEWARE 1 : AUDIT ─────────────────────────────────────────────
# Affiche chaque appel d'outil avec :
# - le nom de l'outil appelé
# - les arguments passés
# - le temps d'exécution
# - le statut (OK ou ERREUR)

def audit_middleware(request, handler):
    """
    Journalise chaque appel d'outil MCP.
    Affiche : outil, arguments, durée, statut.
    """
    tool_name = request.tool_call["name"]
    args      = request.tool_call["args"]
    ts        = datetime.utcnow().strftime("%H:%M:%S")

    print(f"\n[AUDIT {ts}] outil={tool_name}")
    print(f"            args={args}")

    # On mesure le temps d'exécution
    debut = time.time()

    try:
        result = handler(request)
        duree  = round(time.time() - debut, 2)
        print(f"            status=OK | durée={duree}s")
        return result

    except Exception as e:
        duree = round(time.time() - debut, 2)
        print(f"            status=ERREUR | durée={duree}s | erreur={e}")
        raise


# ── MIDDLEWARE 2 : RETRY ─────────────────────────────────────────────
# Si un outil échoue à cause d'une erreur réseau,
# on réessaie automatiquement jusqu'à 3 fois
# avec un délai qui double à chaque tentative : 1s, 2s, 4s

def retry_middleware(request, handler):
    """
    Réessaie automatiquement en cas d'erreur réseau.
    3 tentatives max avec backoff exponentiel : 1s, 2s, 4s.
    """
    tool_name  = request.tool_call["name"]
    last_error = None

    for attempt in range(1, 4):  # 3 tentatives max
        try:
            return handler(request)

        except (ConnectionError, TimeoutError) as e:
            last_error = e
            wait       = 2 ** (attempt - 1)  # 1s, 2s, 4s
            print(
                f"[RETRY {attempt}/3] outil={tool_name} "
                f"attente={wait}s erreur={e}"
            )
            time.sleep(wait)

    # Toutes les tentatives ont échoué
    return ToolMessage(
        content=f"Outil indisponible après 3 tentatives : {last_error}",
        tool_call_id=request.tool_call["id"],
    )