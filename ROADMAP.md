# Roadmap

Ordered by value for a single user who wants to lose fat without guilt.
Everything here is a suggestion: open an issue before starting something big.

## Now

- [x] PWA: installable, offline shell, icons and manifest.
- [x] Export/import of all data as versioned JSON (`/api/export`, `/api/import`).
- [x] API integration tests and CI (build + tests on every push).
- [x] Neutral SVG avatar: no personal photos required.

## Next (high value, small scope)

- [ ] **Open Food Facts search** in the food view, merged into `/api/foods/suggest`
      with a 5 s timeout and a local cache. Keep manual entry as fallback.
- [ ] **Anxiety by hour chart**: the API already returns `stats.byHour`; show
      "your peaks are around 23 h" in Progreso.
- [ ] **Weekly review**: one card with averages (kcal, protein if added, weight
      trend, missions completed, anxiety episodes) and a single sentence.
- [ ] **Trend smoothing**: 7-day moving average on the weight chart so the line
      stops lying.
- [ ] **CSV export** for spreadsheets, alongside JSON.
- [ ] **Demo mode**: a Docker flag that seeds dated demo data and disables writes,
      for screenshots and contributors.

## Later

- [ ] **Multi-user** with per-user data scoping (big: changes the threat model).
- [ ] **Import from Apple Health / Google Fit** (weight and workouts).
- [ ] **Macros**: protein/fat/carbs per food entry, with a protein target.
- [ ] **Per-pillar streaks** (físico, alimentación, hábitos, oración, trabajo).
- [ ] **i18n**: Spanish first, English second; extract strings from JSX.
- [ ] **Optional avatar packs** (CC0) so new users see more than the SVG hero.
- [ ] **Photo progress log** stored locally, never in the repo, with a clear
      delete-all button.

## Good first issues

- Add `aria-label` to icon-only buttons and verify keyboard navigation.
- Show the selected tab with `aria-current`.
- Empty states for "no foods today" and "no weight yet".
- Replace `window.confirm` in the import flow with an inline confirmation.
- Add a `docker compose` healthcheck against `/up`.
