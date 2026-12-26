# deploy/

Running your own Nabu instance (gameplan §14.5): the web app and the API behind Caddy over HTTPS,
with Postgres. One `.env` file configures it.

| File | What |
|---|---|
| `compose.yaml` | Postgres, the API, Caddy with the web app; optional `llm` (Ollama) and `speech` profiles |
| `Caddyfile` | HTTPS for your domain; the app and the API on one origin |
| `api.Dockerfile`, `web.Dockerfile`, `speech.Dockerfile` | The images, built from the repository root |
| `.env.example` | Every setting, with what it does (all are passed to the API: Settings below) |
| `smoke.sh` | A running instance, end to end: sign up, upload, sync, export, delete |
| `firebase/` | Rules for the report intake (ADR 0055), merged into a shared project's |
| `pages/` | The GitHub Pages demo (local-only) |

## Run it

On a server with Docker, and a domain pointing at it (ports 80 and 443 open):

```sh
git clone --recurse-submodules https://github.com/iwsfutcmd/nabu && cd nabu
cp deploy/.env.example deploy/.env      # set NABU_DOMAIN and POSTGRES_PASSWORD at least
docker compose -f deploy/compose.yaml --env-file deploy/.env up -d --build
deploy/smoke.sh https://your.domain     # optional: checks the instance end to end
```

- **Course bundles** are built, not kept in the repository (ADR 0178). The first build of the images
  compiles every course (some minutes, inside the `bundles` stage, `bundles.sh`). Run `pnpm bundles`
  first and the images take `apps/web/public/bundles` as they find it (so after a pull, run it again,
  or delete that folder).
- **HTTPS:** Caddy gets a certificate for `NABU_DOMAIN` by itself. The microphone and the
  service worker need a secure context.
- **Trying it on your own machine:** `NABU_DOMAIN=localhost` makes Caddy use its own local CA.
  `smoke.sh` skips certificate checks for localhost. A browser needs the CA trusted first
  (`docker compose -f deploy/compose.yaml exec web caddy trust`); until then it refuses the
  service worker.
- **The database:** migrations run when the API starts. Postgres keeps its data in the
  `postgres` volume.
- **Abuse limits** are on (ADR 0067). Caddy passes the client's address; `NABU_RATE_LIMITS=off`
  turns them off. Request bodies are bounded too: an upload of events over about 4 MB, or any other
  request over 1 MB (a recording to score, 4 MB), is refused with 413 before it is read.
- **Content-Security-Policy:** Caddy sends one (`Caddyfile`): the app loads only its own files, the
  API on its origin and the reports intake (`firestore.googleapis.com`). If you serve the API from
  another origin, or file reports elsewhere, add it to `connect-src`. The e2e suite runs under this
  policy, so a change to it is tested there.
- **Minors:** if the instance may serve them, set `NABU_MIN_AGE` (ADR 0069). Sign-up then asks the
  person's age, neutrally, and keeps nothing of it. Which age is right depends on where you serve.

## Options

- **Leagues, reminders, review:** `NABU_LEAGUES`, `NABU_PUSH` and `NABU_ADMIN_TOKEN` in `.env`
  (see `.env.example`).
- **Reviewers** (ADR 0074): with `NABU_ADMIN_TOKEN` set, make an account a reviewer of some
  courses (`["*"]`: all):

  ```sh
  curl -X PUT https://<host>/admin/v1/reviewers -H "Authorization: Bearer $NABU_ADMIN_TOKEN" \
    -H "Content-Type: application/json" -d '{"email": "…", "handle": "…", "courses": ["fa"]}'
  ```

  They review from the app's course list. Their sign-offs come out of
  `GET /admin/v1/signoffs?course=fa`, a file `nabu review apply` takes as it is. Approved reports
  come out of `GET /admin/v1/reports.jsonl?status=approved`, for `nabu reports promote`.
- **Game rules** (§12): to change them, mount a `game.json` into both the web image
  (`/srv/www/game.json`) and the API (set `NABU_GAME` to its path; see below). The API checks the
  file when it starts; the game check, the account export and reminders (their streak and quests)
  follow it.
- **Reminders to the apps:** with `NABU_PUSH=1`, `NABU_FCM_SERVICE_ACCOUNT` (Android) and
  `NABU_APNS_KEY` with `NABU_APNS_KEY_ID`, `NABU_APNS_TEAM_ID`, `NABU_APNS_TOPIC` (iOS) are paths
  to the credential files, mounted into the API (below). The files stay on the server, never in
  the repository.
- **A local model** for the AI features: `--profile llm` starts Ollama. Pull a model
  (`docker compose … exec ollama ollama pull <model>`), then set `NABU_LLM=ollama`,
  `NABU_LLM_URL=http://ollama:11434` and `NABU_LLM_MODEL`. The judge stays off until evaluations
  open its gates (`evals/`).
- **Speech scoring**, tiers 1–2: `--profile speech` builds the speech service. CPU PyTorch and the
  recognizers make it several gigabytes, and CI does not build it. Then set
  `NABU_SPEECH_URL=http://speech:8790`.

## Settings

`compose.yaml` passes the API every setting it reads, each empty unless `deploy/.env` sets it, and
an empty setting is an unset one. `.env.example` says what each does:

| Settings | What |
|---|---|
| `NABU_RATE_LIMITS`, `NABU_RATE_LIMIT_SIGN_UP`, `_SIGN_IN`, `_EVENTS` | Abuse limits: off, or one as `<max>/<seconds>` |
| `NABU_MIN_AGE` | The age gate (ADR 0069) |
| `NABU_GAME`, `NABU_LEAGUES` | The game's rules (a path), weekly leagues |
| `NABU_PUSH`, `NABU_VAPID_SUBJECT`, `NABU_VAPID_PRIVATE_JWK` | Practice reminders by Web Push |
| `NABU_FCM_SERVICE_ACCOUNT`, `NABU_APNS_KEY`, `_KEY_ID`, `_TEAM_ID`, `_TOPIC`, `_SANDBOX` | Reminders to the Android and iOS apps (paths and ids) |
| `NABU_ADMIN_TOKEN` | The review endpoints (`/admin/v1`) |
| `NABU_LLM`, `NABU_LLM_MODEL`, `NABU_LLM_URL`, `NABU_LLM_KEY`, `NABU_LLM_TIMEOUT_MS` | The model for the AI features |
| `NABU_AI_KILL`, `NABU_AI_BUDGET_USER`, `NABU_AI_BUDGET_INSTANCE` | Features switched off; model calls a day |
| `NABU_GATES`, `NABU_BUNDLES` | The judge's gates and the course bundles the AI features read (paths) |
| `NABU_SPEECH_URL` | The speech service |

`NABU_TRUST_PROXY` is fixed at 1 (Caddy is the only way in). `NABU_PGLITE` and `NABU_TEST_HOOKS`
are for development and tests, and compose never passes them. `apps/api/test/compose.test.ts`
fails when the API reads a setting compose does not pass, or `.env.example` does not list;
`smoke.sh` checks on a running instance that one (`NABU_GAME`) reaches the API's container.

### Files the API reads

A setting that names a file names it inside the API's container. Mount the files with an override
file, named after `compose.yaml` in every command (`-f` turns off compose's own search for one):

```yaml
# deploy/compose.override.yaml
services:
  api:
    volumes:
      - /etc/nabu/game.json:/run/nabu/game.json:ro
      - /etc/nabu/fcm.json:/run/nabu/fcm.json:ro
```

```sh
docker compose -f deploy/compose.yaml -f deploy/compose.override.yaml --env-file deploy/.env up -d --build
```

and set `NABU_GAME=/run/nabu/game.json`, `NABU_FCM_SERVICE_ACCOUNT=/run/nabu/fcm.json` in
`deploy/.env`. The API runs as the image's `node` user: the files must be readable by it.

## Back up and restore

```sh
# A dump, from the running instance (plain SQL; compress it as you like):
docker compose -f deploy/compose.yaml --env-file deploy/.env exec -T postgres \
  pg_dump -U nabu -d nabu --clean --if-exists > nabu-$(date +%F).sql

# Restore into a running instance (it replaces what is there):
docker compose -f deploy/compose.yaml --env-file deploy/.env exec -T postgres \
  psql -U nabu -d nabu < nabu-2026-11-06.sql
```

Everything an instance knows is in Postgres: accounts, the event logs, the review queues. The
`caddy-data` volume holds the certificates, which Caddy can always get again.

## Upgrade

```sh
git pull
docker compose -f deploy/compose.yaml --env-file deploy/.env up -d --build
```

Back up first. The API applies new migrations when it starts. Migrations are only ever added,
never edited (CLAUDE.md), so a migration never rewrites old data in place.

One upgrade does rewrite data: the first start of a version with the lexical model (on main since
2026-11-21) rewrites every stored learner event of the shape before it in the new one, in place
(`apps/api/src/upgrade.ts`), and logs how many it rewrote and which it left as they were. The dump
you take before that upgrade is the server's only copy of the old rows; each learner's device
keeps its own old events aside.
