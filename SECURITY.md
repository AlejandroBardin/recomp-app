# Security policy

## Supported versions

Only the latest commit on `main` is supported.

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Email
**alejandro@codemate.com.ar** with:

- what you found and where (endpoint, file, commit),
- steps to reproduce,
- impact (data exposure, denial of service, etc.).

You can expect an acknowledgement within 72 hours and a fix or mitigation plan
within 14 days for valid reports.

## Scope and threat model

Recomp is a single-user, self-hosted app. There is no account system and no
tenancy: whoever reaches the HTTP port controls all the data. That means:

- **Exposing it to the internet requires a reverse proxy with authentication**
  (or a private network). The app itself does not authenticate requests.
- CORS is controlled by `CORS_ORIGIN` (default `*` for the dev proxy). Set it to
  your origin in production.
- The SQLite database is the source of truth. Back it up with `GET /api/export`
  or by copying the file.
- Do not import JSON exports from untrusted sources: an import replaces all
  data, and while columns are validated, a malicious export can still alter
  your history.

Known non-goals: multi-user isolation, encryption at rest, audit logging.
