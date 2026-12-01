# Contributing to Recomp

Thanks for taking the time to contribute. Recomp is a small, local-first app:
keeping it simple and privacy-respecting matters more than adding features.

## Ground rules

- **No personal data in the repo.** No real body photos, weight logs, exports or
  API keys. The app ships with a neutral SVG avatar and demo seed data only.
- **Local-first.** Data stays in SQLite on the user's machine. Do not add
  telemetry, analytics or third-party trackers.
- **Spanish UI, English code.** User-facing strings are Spanish (rioplatense,
  neutral tone, no guilt); identifiers, comments in code and technical docs are
  English.
- **Small PRs.** One concern per pull request, with a test when it touches the
  backend.

## Development setup

Requires Node.js 20.19+ or 22.12+ (CI uses Node 20).

```bash
# Backend (port 3001)
cd backend
npm install
npm run seed        # optional: demo profile, foods, weights and workouts
npm run dev

# Frontend (port 5173, proxies /api to 3001)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Tests

```bash
cd backend && npm test        # API integration tests on a temporary DB
cd frontend && npm run build  # production build check
```

The API tests never touch your development database: they spawn the server with
`DB_PATH` pointing at a temp file.

## Code style

- No CSS framework and no state library by design. Hand-written CSS in
  `frontend/src/styles.css`; React hooks only.
- Backend is a single Express app in `backend/src/server.js`, schema in
  `db.js`, gamification math in `gamify.js`. Keep SQL in prepared statements.
- Deleting a record must revert the XP it granted (`xp_events` by `source` and
  `ref_id`). Add a test if you touch that logic.
- Dates are local `YYYY-MM-DD` strings; do not introduce UTC shifts.

## Commits and PRs

- Conventional-ish commits in Spanish: `feat:`, `fix:`, `docs:`, `test:`,
  `chore:`.
- Describe **what** changed and **why**, plus how you verified it.
- For UI changes, include a screenshot or a short clip. Use demo data, never
  your own.

## Adding avatar renders

The avatar art is optional and personal. If you add your own PNGs:

1. Put them in `frontend/public/avatar/` following `ASSET_MAP.md`.
2. Run `cd frontend && npm run avatar:manifest` to regenerate `manifest.json`.
3. Commit the PNGs **and** the manifest.

Never commit photos of a real person (including yourself) to this repository.

## Reporting bugs

Open an issue with the template. For security problems, follow
[SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

By contributing you agree that your work is released under the MIT license
(see [LICENSE](LICENSE)).
