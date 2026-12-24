# Daysktop

Self-hosted app to import and browse your journal data (Dailyo export).

## Stack
- Frontend: Angular + Angular Material (`apps/frontend`)
- Backend: NestJS + Prisma (`apps/backend`)
- DB: PostgreSQL (via `docker-compose.yml`)

## Running in dev

Requires Docker Desktop running, Node.js and npm installed.

**1. Start Postgres** (from the repo root)

```bash
docker compose up -d
```

**2. Start the backend** (NestJS, http://localhost:3000)

```bash
cd apps/backend
npm install               # first time only / after a dependency change
npx prisma migrate dev    # applies Prisma migrations to the DB
npm run start:dev
```

**3. Start the frontend** (Angular, http://localhost:4200) — in another terminal

```bash
cd apps/frontend
npm install    # first time only / after a dependency change
npm run start  # equivalent to `ng serve`
```

## Preview mode

Set `PREVIEW_MODE=true` in `apps/frontend/.env` (see `.env.example`) or in the
environment, then use `npm run start` or `npm run build`: the app runs without a
backend, on read-only sample data. Calling `ng` directly ignores the variable.
GitHub Pages is deployed in this mode.

The preview lives in `apps/frontend/src/preview`. A new endpoint read by the app
needs its sample data in `preview-backend.ts`; modifications are refused by default.

## AI chat (optional)

The ChatAI tab talks to any LLM with an OpenAI-compatible API and tool calling,
and gives it read access to your entries through `apps/mcp-server`. To run one
locally with [Ollama](https://ollama.com):

1. Build the MCP server (once, and again after any change to it). The backend
   starts it by itself:

   ```bash
   cd apps/mcp-server
   npm install
   npm run build
   ```

2. Download a model: `ollama pull qwen3.5:4b`
3. In the app, open Settings > AI integration, set the base URL
   (`http://localhost:11434/v1`) and the model (`qwen3.5:4b`), then test the
   connection.

## Multiple worktrees (several agents on the same PC)

One Postgres container is shared; each worktree gets its own database
(`daysktop` for the main worktree, `daysktop_<worktree-dir-name>` for the
others). From inside any worktree:

```bash
cd apps/backend
npm run db:worktree             # override the DB name with DB_NAME=<name> npm run db:worktree
```

It creates the database if missing, points `apps/backend/.env` at it, and
applies migrations + seed. Also give each worktree its own ports
(`PORT` in `apps/backend/.env`, `ng serve --port ... --proxy-config ...`).

## Stopping

- Backend / frontend: `Ctrl+C` in their respective terminal.
- Postgres: `docker compose down` (data stays in the `postgres_data` Docker volume, it is not lost).

## Notes

- Postgres listens on `localhost:5432`, credentials in `docker-compose.yml` (`daysktop` / `daysktop`), used by `apps/backend/.env` (`DATABASE_URL`).
- Do NOT run `npm install prisma@latest` on this project: Prisma's `latest` npm tag currently points to an 8.x release candidate with a completely different CLI (no more classic `prisma migrate dev`). Stick to an explicit 6.x version (currently `6.19.3`).
