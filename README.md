# Recomp

**Body-recomposition tracker that plays like an RPG.** Log food, workouts, weight
and daily habits; watch a hero level up as you lose fat. Mobile-first, Spanish
UI, local-first, no accounts, no telemetry.

[![CI](https://github.com/AlejandroBardin/recomp-app/actions/workflows/ci.yml/badge.svg)](https://github.com/AlejandroBardin/recomp-app/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-black.svg)](LICENSE)

> Personal project, single-user by design. There is no sign-up and no cloud:
> your data lives in a SQLite file on the machine you run it on.

## What it does

| Area | Details |
|---|---|
| **Food log** | Per-meal kcal, autocomplete from your own history (accent-insensitive), "outside real hunger" flag and an hourly impulsive-eating pattern. |
| **Workouts** | MET-based calorie estimate (Compendium of Physical Activities), sets/reps or minutes. |
| **Weight** | Chart with goal line, new-low XP, and an energy-balance estimate of fat lost (7 700 kcal ≈ 1 kg of adipose tissue). |
| **Profile** | Mifflin-St Jeor BMR, TDEE, a deficit capped at 1 % of body weight per week, and a warning if the target falls below BMR. |
| **Gamification** | 5 XP pillars, levels 1–100, 8 ranks (Pordiosero → Guerrero Celestial), streak, daily missions, a modular avatar and a level-up effect. |
| **Anxiety centre** | A global SOS button: 4-4-6 guided breathing → a concrete action → log the episode (intensity, trigger, whether the impulse passed). |
| **History** | Day-by-day aggregate of food, exercise, missions, weight, XP and anxiety. |
| **Data** | Versioned JSON export/import; the DB is one file you can back up. |
| **PWA** | Installable, offline app shell, iOS/Android icons. |

The avatar art is **optional and personal**: the repository ships a neutral SVG
hero that still evolves with your progress. See [ASSET_MAP.md](ASSET_MAP.md) if
you want to add your own renders.

## Quick start

### Docker (recommended)

```bash
docker compose up -d --build
# open http://localhost:3001
```

Data is stored in the `recomp-data` volume. To seed demo data:

```bash
docker compose exec recomp node src/seed.js
```

### Local development

Requires **Node.js 20.19+** (or 22.12+).

```bash
# Terminal 1 — API on :3001
cd backend
npm install
npm run seed      # optional demo data
npm run dev

# Terminal 2 — Vite on :5173 with /api proxied to :3001
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## Tests

```bash
cd backend && npm test        # 15 API integration tests on a temp DB
cd frontend && npm run build  # production build
```

The suite covers profiles, weight/XP rules, MET calories, food suggestions,
missions, anxiety XP, history, character tiers, export/import and rollback on a
corrupt import. CI runs both on Node 20.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | HTTP port. |
| `DB_PATH` | `backend/data/recomp.db` | SQLite file (WAL mode). In Docker: `/data/recomp.db`. |
| `CORS_ORIGIN` | `*` | Restrict CORS to your origin in production. |

There is **no authentication**. If you expose Recomp to the internet, put it
behind a reverse proxy with auth (see [SECURITY.md](SECURITY.md)).

## API

All endpoints return JSON. Dates are local `YYYY-MM-DD`.

```
GET    /up                      healthcheck
GET    /api/summary             consumed / burned / net / latest weight / targets
GET    /api/character           level, XP, streak, pillar tiers, accessories
GET    /api/days?limit=30       day-by-day aggregates
GET    /api/energy?days=30      accumulated balance and estimated fat change
GET    /api/export              full versioned JSON backup
POST   /api/import?mode=replace restore a backup (replaces everything)
```

CRUD for `/api/exercises`, `/api/logs`, `/api/food`, `/api/weights`,
`/api/habits`, `/api/anxiety` and `/api/profile`. See
[backend/src/server.js](backend/src/server.js) for the exact shapes.

## Deployment

The reference deployment is Kamal to an ARM server behind kamal-proxy; see
[docs/DEPLOY.md](docs/DEPLOY.md). Any Docker host works.

## Roadmap and contributing

- [ROADMAP.md](ROADMAP.md) — what's next and good first issues.
- [CONTRIBUTING.md](CONTRIBUTING.md) — setup, tests, style, avatar rules.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) · [SECURITY.md](SECURITY.md)

Please don't commit personal health data or body photos. Use demo data.

## Español

App personal de recomposición corporal: registro de comidas, ejercicio, peso y
hábitos, con gamificación estilo RPG (niveles, misiones, avatar), centro de
ansiedad con respiración guiada e historial día por día. Mobile first, tono
neutro y sin culpa. Los datos quedan en tu SQLite; se exportan y restauran en
JSON. Arranque rápido: `docker compose up -d --build` y abrí
<http://localhost:3001>.

## License

[MIT](LICENSE) © 2026 Alejandro Bardin
