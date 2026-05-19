# FakeNewsDetector — AI Fact-Checking Platform

Plateforme professionnelle de vérification d'informations basée sur l'intelligence artificielle.

## Architecture

```
FakeNewsDetector/
├── api/                    ← FastAPI backend (NE PAS MODIFIER)
│   └── main.py             ← Endpoints HTTP qui wrappent le pipeline LangGraph
├── servers/                ← Serveurs MCP (NE PAS MODIFIER)
│   ├── search_server.py
│   ├── analysis_server.py
│   └── verdict_server.py
├── fact_check_agent.py     ← Pipeline LangGraph 4 agents (NE PAS MODIFIER)
├── frontend/               ← React + Vite + Tailwind + Framer Motion
│   └── src/
│       ├── pages/          ← AnalyzePage, HistoryPage, DashboardPage
│       ├── components/     ← VerdictCard, PipelineProgress, CircularScore...
│       ├── lib/            ← api.ts, history.ts, utils.ts
│       └── types/          ← TypeScript types
├── start_api.bat           ← Lance le backend FastAPI
└── start_frontend.bat      ← Lance le frontend Vite
```

## Démarrage

### 1. Backend FastAPI

```bash
# Installer les dépendances API
pip install fastapi uvicorn python-multipart

# Lancer le serveur (depuis la racine du projet)
python -m uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload
```

Ou double-cliquer sur `start_api.bat`

### 2. Frontend React + Vite

```bash
cd frontend
npm install
npm run dev
```

Ou double-cliquer sur `start_frontend.bat`

L'application sera disponible sur **http://localhost:3000**

## Fonctionnalités

- **Analyse IA** — Pipeline LangGraph 4 agents (Recherche → NLP → Vérification → Score → Verdict)
- **Score de fiabilité** — Jauge circulaire animée 0-100%
- **Détection clickbait & manipulation** — Barres de progression avec badges d'alerte
- **Sources vérifiées** — Liste avec niveau de fiabilité par source
- **OCR** — Upload d'images pour extraire le texte automatiquement
- **Historique** — Sauvegarde locale des analyses avec filtres
- **Dashboard** — Graphiques Recharts (camembert + barres 7 jours)
- **UI premium** — Dark mode, glassmorphism, animations Framer Motion, particules

## Variables d'environnement (.env)

```
OPENROUTER_API_KEY=...
TAVILY_API_KEY=...
```
