# api/main.py — FastAPI Backend for FakeNewsDetector Platform

import sys
import os
import time
import re
import asyncio
from pathlib import Path

# Add parent directory to path so we can import fact_check_agent
sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from typing import Optional
import json

app = FastAPI(
    title="FakeNewsDetector API",
    description="AI-powered fact-checking platform API",
    version="1.0.0",
)

# ── CORS ─────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Models ────────────────────────────────────────────────────────────
class AnalyzeRequest(BaseModel):
    claim: str

    @field_validator("claim")
    @classmethod
    def claim_must_not_be_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Le champ claim ne peut pas être vide.")
        if len(v.strip()) < 10:
            raise ValueError("L'affirmation doit contenir au moins 10 caractères.")
        if len(v.strip()) > 1000:
            raise ValueError("L'affirmation ne peut pas dépasser 1000 caractères.")
        return v.strip()


class PipelineStep(BaseModel):
    name: str
    status: str  # "completed" | "failed" | "pending"
    duration_ms: int


class AnalyzeResponse(BaseModel):
    claim: str
    sources: list
    analyse: dict
    score_fiabilite: float
    score_pourcentage: int
    verdict: str
    niveau_confiance: str
    explication: str
    rapport: str
    clickbait_score: int
    manipulation_score: int
    clickbait_detected: bool
    manipulation_detected: bool
    pipeline_steps: list
    duration_ms: int
    stats: Optional[dict] = None


# ── Clickbait & Manipulation Detection ───────────────────────────────
CLICKBAIT_KEYWORDS = [
    "choc", "incroyable", "urgent", "exclusif", "scandaleux",
    "shocking", "unbelievable", "breaking", "must see", "you won't believe",
    "incredible", "amazing", "wow", "omg", "wtf",
]

MANIPULATION_FEAR = [
    "danger", "menace", "catastrophe", "alerte", "risque mortel",
    "threat", "disaster", "crisis", "emergency", "deadly",
]

MANIPULATION_ANGER = [
    "scandale", "honte", "trahison", "corruption", "complot",
    "scandal", "shame", "betrayal", "outrage", "disgrace",
]

MANIPULATION_URGENCY = [
    "maintenant", "immédiatement", "avant qu'il soit trop tard",
    "now", "immediately", "act now", "don't wait", "last chance",
]


def compute_clickbait_score(claim: str) -> int:
    score = 0
    text = claim.lower()

    # Multiple exclamation marks
    exclamation_count = claim.count("!")
    if exclamation_count >= 2:
        score += min(exclamation_count * 10, 30)

    # Excessive caps (>30% of alpha chars)
    alpha_chars = [c for c in claim if c.isalpha()]
    if alpha_chars:
        caps_ratio = sum(1 for c in alpha_chars if c.isupper()) / len(alpha_chars)
        if caps_ratio > 0.30:
            score += int(caps_ratio * 40)

    # Sensationalist question marks
    if "?" in claim and any(w in text for w in ["vraiment", "really", "actually", "possible"]):
        score += 15

    # Clickbait keywords
    for kw in CLICKBAIT_KEYWORDS:
        if kw in text:
            score += 15

    return min(score, 100)


def compute_manipulation_score(claim: str) -> int:
    score = 0
    text = claim.lower()

    for term in MANIPULATION_FEAR:
        if term in text:
            score += 20

    for term in MANIPULATION_ANGER:
        if term in text:
            score += 20

    for term in MANIPULATION_URGENCY:
        if term in text:
            score += 15

    return min(score, 100)


# ── Pipeline Runner ───────────────────────────────────────────────────
async def run_pipeline(claim: str) -> dict:
    """Import and run the LangGraph pipeline from fact_check_agent."""
    import importlib.util
    import sys as _sys
    from langchain_core.messages import HumanMessage

    # Load fact_check_agent without executing asyncio.run(main()) at module level.
    # We do this by temporarily patching asyncio.run to a no-op before import.
    import asyncio as _asyncio

    _original_run = _asyncio.run

    def _noop_run(*args, **kwargs):
        pass  # suppress the module-level asyncio.run(main()) call

    _asyncio.run = _noop_run
    try:
        # Force re-import each time so the patch is applied
        if "fact_check_agent" in _sys.modules:
            fca = _sys.modules["fact_check_agent"]
        else:
            spec = importlib.util.spec_from_file_location(
                "fact_check_agent",
                str(Path(__file__).parent.parent / "fact_check_agent.py"),
            )
            fca = importlib.util.module_from_spec(spec)
            _sys.modules["fact_check_agent"] = fca
            spec.loader.exec_module(fca)
    finally:
        _asyncio.run = _original_run

    graph = await fca.build_graph()

    result = await graph.ainvoke(input={
        "claim": claim,
        "messages": [HumanMessage(content=claim)],
    })
    return result


# ── Endpoints ─────────────────────────────────────────────────────────
@app.get("/api/v1/health")
async def health():
    return {"status": "ok", "service": "FakeNewsDetector API"}


@app.post("/api/v1/analyze")
async def analyze(request: AnalyzeRequest):
    global_start = time.time()

    steps_timing = {}

    try:
        # Run pipeline with step timing simulation
        step_start = time.time()
        result = await run_pipeline(request.claim)
        total_pipeline_ms = int((time.time() - step_start) * 1000)

        # Build pipeline steps (distribute time proportionally)
        step_names = ["Recherche", "NLP", "Vérification", "Score", "Verdict"]
        step_weights = [0.30, 0.20, 0.25, 0.10, 0.15]
        pipeline_steps = []
        for name, weight in zip(step_names, step_weights):
            pipeline_steps.append({
                "name": name,
                "status": "completed",
                "duration_ms": int(total_pipeline_ms * weight),
            })

        # Extract fields from pipeline result
        sources = result.get("sources", [])
        analyse = result.get("analyse", {})
        score_fiabilite = float(result.get("score_fiabilite", 0) or 0)

        # Clamp score_fiabilite to [1, 3] range for percentage calc
        score_clamped = max(1.0, min(3.0, score_fiabilite)) if score_fiabilite > 0 else 1.0
        score_pourcentage = round(((score_clamped - 1) / 2) * 100)

        verdict_data = result.get("verdict", {})
        if isinstance(verdict_data, dict):
            verdict_str = verdict_data.get("verdict", "⚠️ INCERTAIN")
            niveau_confiance = verdict_data.get("niveau_confiance", "faible")
            explication = verdict_data.get("explication", "")
        else:
            verdict_str = str(verdict_data)
            niveau_confiance = "faible"
            explication = ""

        rapport = result.get("rapport", "")
        if not isinstance(rapport, str):
            rapport = str(rapport)

        # Clickbait & manipulation
        clickbait_score = compute_clickbait_score(request.claim)
        manipulation_score = compute_manipulation_score(request.claim)

        duration_ms = int((time.time() - global_start) * 1000)

        return {
            "claim": request.claim,
            "sources": sources if isinstance(sources, list) else [],
            "analyse": analyse if isinstance(analyse, dict) else {},
            "score_fiabilite": score_fiabilite,
            "score_pourcentage": score_pourcentage,
            "verdict": verdict_str,
            "niveau_confiance": niveau_confiance,
            "explication": explication,
            "rapport": rapport,
            "clickbait_score": clickbait_score,
            "manipulation_score": manipulation_score,
            "clickbait_detected": clickbait_score > 60,
            "manipulation_detected": manipulation_score > 60,
            "pipeline_steps": pipeline_steps,
            "duration_ms": duration_ms,
            "stats": verdict_data.get("stats") if isinstance(verdict_data, dict) else None,
        }

    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except asyncio.CancelledError:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail="Erreur pipeline : opération annulée (serveur MCP inaccessible ou timeout)",
        )
    except Exception as e:
        # Log the real error to console for debugging
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Erreur pipeline : {type(e).__name__} — {str(e)[:200]}",
        )


@app.post("/api/v1/ocr")
async def ocr_extract(file: UploadFile = File(...)):
    """Extract text from an uploaded image using pytesseract."""
    # Validate file type
    allowed_types = ["image/png", "image/jpeg", "image/jpg", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=422,
            detail="Format non supporté. Utilisez PNG, JPEG ou WEBP",
        )

    # Read file content
    content = await file.read()

    # Check file size (10 MB max)
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=422,
            detail="Fichier trop volumineux (max 10 Mo)",
        )

    try:
        import pytesseract
        from PIL import Image
        import io

        image = Image.open(io.BytesIO(content))
        extracted_text = pytesseract.image_to_string(image, lang="fra+eng")
        extracted_text = extracted_text.strip()

        if not extracted_text:
            raise HTTPException(
                status_code=422,
                detail="Aucun texte détectable dans l'image",
            )

        return {"extracted_text": extracted_text, "success": True}

    except HTTPException:
        raise
    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="Service OCR non disponible. Installez pytesseract et Pillow.",
        )
    except Exception as e:
        raise HTTPException(
            status_code=422,
            detail="Aucun texte détectable dans l'image",
        )
