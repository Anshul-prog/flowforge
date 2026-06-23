# FlowForge

AI-native workflow automation platform — a fairer, AI-first alternative to n8n / Make / Zapier.

> **Status:** Step 1 (Foundation) — code complete; runs `migrate` + `seed` once a
> Neon `DATABASE_URL` is set. Built in 9 sequential steps (see Build order).
>
> **No Docker required.** Local dev uses free cloud services (Neon, Upstash, Qdrant Cloud).

## Tech stack

| Layer    | Choice                                                      |
| -------- | ----------------------------------------------------------- |
| Monorepo | Turborepo + pnpm workspaces                                 |
| Language | TypeScript 5.4 (strict)                                     |
| Backend  | NestJS 10 · Prisma 5 · Zod · BullMQ 5                        |
| Frontend | React 18 + Vite · React Flow 11 · Zustand · TanStack Query  |
| Data     | PostgreSQL (Neon) · Redis (Upstash) · Qdrant Cloud          |
| AI       | OpenAI `gpt-4o` / `gpt-4o-mini` · `text-embedding-3-small`  |

## Monorepo layout

```
apps/
  web/             React canvas + UI scaffold     (Step 6 — scaffold only; design done separately)
  api/             NestJS REST + WebSocket         (Step 2/3/7/8)
  worker/          Execution worker process        (Step 4)
  trigger-server/  Webhook/cron trigger server     (Step 5)
packages/
  types/           Shared TypeScript contracts     ✅
  db/              Prisma schema + client + crypto  ✅
  node-sdk/        Integration node SDK + nodes    (Step 4)
  queue/           BullMQ job definitions          (Step 4)
  ui/              Shared React component library   (Step 6)
```

## Prerequisites

- Node.js 20 LTS, pnpm 10
- Free cloud accounts (all free tier — $0 for dev):
  - **Neon** (Postgres) — https://neon.tech
  - **Upstash** (Redis) — https://upstash.com
  - **Qdrant Cloud** (vectors) — https://cloud.qdrant.io
  - **OpenAI** (AI) — https://platform.openai.com
  - **Resend** (email) — https://resend.com
- Windows note: repo currently lives under OneDrive; consider excluding it from
  sync to avoid `node_modules` churn.

## Quickstart (local dev, no Docker)

```bash
pnpm install
cp .env.example .env
# Edit .env — at minimum set DATABASE_URL to your Neon connection string.
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm db:studio   # (optional) browse the DB
```

Demo login after seeding: `owner@flowforge.dev` / `Password123!`

You only need each service when its step lands: `DATABASE_URL` now (Step 1),
`REDIS_URL` at Step 4, `OPENAI_API_KEY` / `QDRANT_*` at Step 8, R2 + Resend at Step 9.

> **Redis note (Step 4):** BullMQ needs a Redis-protocol (TCP) connection. Use
> Upstash's `rediss://` connection string for `REDIS_URL` — not the REST API URL.

## Useful scripts

| Command            | What it does                            |
| ------------------ | --------------------------------------- |
| `pnpm build`       | Build all packages (Turborepo)          |
| `pnpm test`        | Run unit tests (Jest)                   |
| `pnpm typecheck`   | Type-check all packages                 |
| `pnpm db:generate` | Regenerate the Prisma client            |
| `pnpm db:migrate`  | Create/apply a migration (dev)          |
| `pnpm db:seed`     | Seed a demo org, users, workflow        |
| `pnpm db:reset`    | Drop, recreate, re-migrate, and re-seed |

## Build order

1. **Foundation** — monorepo, DB schema + crypto, shared types ✅
2. API core — NestJS, auth, users, orgs
3. Workflow CRUD, credentials, projects, audit
4. Execution engine — queue, worker, DAG executor, 12 nodes
5. Triggers — webhook, cron, polling
6. Frontend — scaffold + API client/stores/router only (UI design done separately)
7. Real-time — collaboration + live execution streaming
8. AI features — builder, error diagnosis, suggestions (OpenAI)
9. Polish — email (Resend), onboarding API, failure alerts

## Notable implementation decisions

- **No Docker:** local dev uses Neon / Upstash / Qdrant Cloud free tiers.
- **AI provider:** OpenAI (`gpt-4o`, `gpt-4o-mini`) with JSON-mode structured
  outputs; embeddings via `text-embedding-3-small`.
- **Frontend:** `apps/web` is scaffolded (Vite, router, TanStack Query, Zustand,
  Socket.io client, React Flow, typed API client) but **not designed** — the
  visual design is applied separately.
- **Package manager:** pnpm. **Shared contracts:** `NodeDefinition` / workflow
  types live in `@flowforge/types`; `node-sdk` imports them.
- **Test runner:** Jest + ts-jest (pure-JS; this machine's Application Control
  policy blocks native `.node` addons, so native runners like Vitest can't start).
- **Seeding:** `bcryptjs` (no native build); auth uses `bcrypt` — hashes interoperate.
- **Schema fixes vs. spec (required to validate):** named the
  `Workflow ↔ WorkflowVersion` `versions` relation; `OrgMember.role` default
  `MEMBER` → `VIEWER` (MEMBER absent from the `OrgRole` enum).
