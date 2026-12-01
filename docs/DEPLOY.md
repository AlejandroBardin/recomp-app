# Deployment

Recomp ships as a single container: Express serves the API and the built Vite
frontend from `frontend/dist` on the same port (`3001`).

## Docker Compose (any host)

```bash
docker compose up -d --build
docker compose exec recomp node src/seed.js   # optional demo data
```

The SQLite database lives in the `recomp-data` volume at `/data/recomp.db`.

## Kamal (reference deployment)

`config/deploy.yml` deploys to an ARM64 server behind `kamal-proxy` with SSL.
The image is built remotely for the server architecture.

Prerequisites:

- `SSH_PRIVATE_KEY` and `DOCKER_HUB_TOKEN` as GitHub Actions secrets.
- DNS record for the host pointing at the server.
- A persistent volume mounted at `/opt/recomp/data` and `DB_PATH=/data/recomp.db`
  inside the container (already set in the Dockerfile).

Deploy manually from **GitHub → Actions → Deploy → Run workflow**.

### Database

The DB is a single SQLite file (WAL mode). Two ways to back it up:

1. In-app: **Progreso → Datos → Exportar JSON** (portable, versioned).
2. On the server: copy the volume, e.g.
   `docker cp <container>:/data/recomp.db ./recomp-$(date +%F).db`.

To restore a JSON export, use **Importar JSON** in the same card. It replaces all
data inside a transaction; a corrupt file leaves the database untouched.

### Healthcheck

`GET /up` returns `OK`. Point your proxy or orchestrator at it.

## Security

The app has no authentication: anyone who reaches the port controls the data.
Put it behind a reverse proxy with auth (or a private network), and set
`CORS_ORIGIN` to your public origin. See [../SECURITY.md](../SECURITY.md).
