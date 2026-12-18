# FlowForge

AI-native workflow automation platform — a fairer, AI-first alternative to n8n / Make / Zapier.
Build workflows visually on a canvas, wire them with `{{ expressions }}`, run them on a
queue-backed execution engine, and let AI build and debug them for you.

> **No Docker required.** Local dev uses free cloud services (Neon, Upstash, Qdrant Cloud).

## Features

- **Visual canvas editor** — React Flow canvas with drag-and-drop (or click-to-add) node picker,
  animated edges, snap-to-grid, minimap, and full **undo/redo** for both nodes *and* connections
  (`Ctrl+Z` / `Ctrl+Y`, 50-step history).
- **Expression system** — any text field accepts `{{ $json.email }}`-style expressions that resolve
  at runtime (`$json`, `$input`, `$node["Name"]`, `$now`, `$today`, `$env`, …) with autocomplete
  and a live resolved-value preview in the editor.
- **n8n-style item model** — data between nodes is always an array of items; downstream nodes
  process every item.
- **Inline data inspector** — after a run, select any node to see its Input / Output / Schema as a
  table or syntax-highlighted JSON, anchored to the node on the canvas. Nodes light up live
  (running → success / error) over Socket.io.
- **Execution engine** — BullMQ worker with a Kahn's-algorithm DAG scheduler (parallel per wave),
  per-node timeouts, and durable `delay` pauses via checkpoint + delayed jobs.
- **Triggers** — webhook, cron, and polling via a dedicated trigger server.
- **AI features** — natural-language workflow builder (streamed), one-click error diagnosis, and
  next-node suggestions (OpenAI `gpt-4o` / `gpt-4o-mini`), plus optional Qdrant vector memory.
- **Teams & security** — multi-tenant orgs with roles (Owner / Admin / Builder / Viewer), JWT auth
  with refresh-token rotation, AES-256-GCM encrypted credentials, audit trail.
- **Execution history** — per-node input/output, durations, error messages, manual re-run and cancel.

## Tech stack

| Layer    | Choice                                                      |
| -------- | ----------------------------------------------------------- |
| Monorepo | Turborepo + pnpm workspaces                                 |
| Language | TypeScript 5.4 (strict)                                     |
| Backend  | NestJS 10 · Prisma 5 · Zod · BullMQ 5 · Socket.io           |
| Frontend | React 18 + Vite · Tailwind CSS · React Flow (`@xyflow/react`) · Zustand · TanStack Query v5 |
| Data     | PostgreSQL (Neon) · Redis (Upstash) · Qdrant Cloud          |
| AI       | OpenAI `gpt-4o` / `gpt-4o-mini` · `text-embedding-3-small`  |
| Email    | Resend                                                      |

## Architecture

```
            ┌────────────┐   REST + WebSocket    ┌────────────┐
 Browser ──▶│  apps/web  │◀─────────────────────▶│  apps/api  │──▶ Postgres (Prisma)
            │ React/Vite │                       │   NestJS   │──▶ Qdrant / OpenAI
            └────────────┘                       └─────┬──────┘
                                                       │ enqueue (BullMQ / Redis)
   webhooks / cron ──▶ ┌────────────────┐              ▼
                       │ trigger-server │──▶ Redis ──▶ ┌────────────┐
                       └────────────────┘              │ apps/worker│  DAG executor
                                                       │  + node-sdk│  → live updates via
                                                       └────────────┘    Redis pub/sub → API → Socket.io
```

## Monorepo layout

```
apps/
  web/             React canvas + dashboard UI
  api/             NestJS REST + WebSocket API
  worker/          Execution worker (DAG executor, expression resolution)
  trigger-server/  Webhook / cron / polling trigger server
packages/
  types/           Shared TypeScript contracts (workflow, node, execution)
  db/              Prisma schema + client + credential crypto
  node-sdk/        Node definitions, registry, expression evaluator
  queue/           BullMQ job definitions
  ui/              Shared React component library (placeholder)
```

## Prerequisites

- Node.js 20 LTS, pnpm 10
- Free cloud accounts (all free tier — $0 for dev):
  - **Neon** (Postgres) — https://neon.tech
  - **Upstash** (Redis) — https://upstash.com
  - **Qdrant Cloud** (vectors) — https://cloud.qdrant.io
  - **OpenAI** (AI) — https://platform.openai.com
  - **Resend** (email) — https://resend.com
- Windows note: if the repo lives under OneDrive, consider excluding it from sync to avoid
  `node_modules` churn.

## Quickstart (local dev, no Docker)

```bash
pnpm install
cp .env.example .env
# Edit .env — set DATABASE_URL, REDIS_URL, JWT_*/ENCRYPTION_KEY, OPENAI_API_KEY, ...
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev          # starts api (3001), worker, trigger-server (3002), web (5173)
```

Demo login after seeding: `owner@flowforge.dev` / `Password123!`

> **Redis note:** BullMQ needs a Redis-protocol (TCP) connection. Use Upstash's `rediss://`
> connection string for `REDIS_URL` — not the REST API URL.

## Environment variables

See [`.env.example`](.env.example) for the full list. Never commit your real `.env`.

**Workflow expressions and `$env`:** for security, `{{ $env.X }}` only exposes variables whose
names start with `FLOWFORGE_PUBLIC_`. Infrastructure secrets (`OPENAI_API_KEY`, `DATABASE_URL`,
`ENCRYPTION_KEY`, `JWT_*`, `REDIS_URL`, …) are never reachable from a workflow expression.

## Expressions

```text
{{ $json.email }}                         current item field (raw value, keeps its type)
Hi {{ $json.name }}, you have {{ $json.items.length }} items    mixed text → string
{{ $node["HTTP Request"].json.status }}   output of an upstream node
{{ $input.all().length }}                 all incoming items
{{ $now }}  {{ $today }}                  ISO timestamp / YYYY-MM-DD
{{ $env.FLOWFORGE_PUBLIC_API_BASE }}      whitelisted public env var
```

A field that is *entirely* one expression returns the raw value (number, object, array); mixed
text returns an interpolated string. Failures throw an error that includes the offending template.

## Node library (60 nodes)

| Group           | Nodes |
| --------------- | ----- |
| Triggers (7)    | Webhook, Cron, Manual, Email (IMAP), Form, Error, File Watch |
| Communication (6) | Send Email, Slack, Gmail Send, Gmail Read, Discord, Microsoft Teams |
| Data & Storage (8) | HTTP Request, PostgreSQL, MySQL, MongoDB, Redis, Google Sheets Read/Write, Airtable |
| Productivity (8) | Notion Page/Database, GitHub Issue/PR, Jira, Linear, Trello, Asana |
| CRM & Sales (6) | HubSpot Contact/Deal, Salesforce, Pipedrive, Stripe, Shopify |
| Logic & Flow (10) | IF, Switch, Merge, Loop Over Items, Split In Batches, Wait, Stop and Error, Execute Workflow, Filter, Delay |
| Data Transform (7) | Set, Edit Fields, Aggregate, Split Out, Sort, Remove Duplicates, Summarize |
| Code (2)        | JavaScript, Python |
| AI (6)          | AI Agent, AI Transform, OpenAI Chat, Classify Text, Extract Data, Summarize Text |

**Implementation status:** 28 nodes are fully implemented (the core triggers, HTTP, Send Email,
Slack, all logic/transform nodes except Wait / Execute Workflow, JavaScript, and all AI nodes).
The remaining 32 (third-party integrations, Wait, Execute Workflow, Python) are placed on the
canvas with full config schemas and return a graceful `coming_soon` result until their
executors land. They are marked **Beta** in the picker.

## Useful scripts

| Command            | What it does                            |
| ------------------ | --------------------------------------- |
| `pnpm dev`         | Run all apps in watch mode              |
| `pnpm build`       | Build all packages (Turborepo)          |
| `pnpm test`        | Run unit tests (Jest)                   |
| `pnpm typecheck`   | Type-check all packages                 |
| `pnpm db:generate` | Regenerate the Prisma client            |
| `pnpm db:migrate`  | Create/apply a migration (dev)          |
| `pnpm db:seed`     | Seed a demo org, users, workflow        |
| `pnpm db:reset`    | Drop, recreate, re-migrate, and re-seed |

## Notable implementation decisions

- **No Docker:** local dev uses Neon / Upstash / Qdrant Cloud free tiers.
- **AI provider:** OpenAI (`gpt-4o`, `gpt-4o-mini`) with JSON-mode structured outputs; embeddings
  via `text-embedding-3-small`.
- **Owned UI primitives:** the frontend ships its own small `components/ui/` set (toast, dialog,
  dropdown, switch, …) instead of shadcn/Radix, keeping the dependency tree free of native addons.
- **Web build = typecheck:** `apps/web` runs `tsc --noEmit` for `build`; Vite's dev server is
  used for development. (Vite's production build relies on rollup's native binary, which this
  development machine's Application Control policy blocks — enable `vite build` on a host that
  permits it.)
- **Test runner:** Jest + ts-jest (pure JS; native runners like Vitest can't start under the
  same policy).
- **Sandboxing:** the JavaScript code node and expressions run via `node:vm` (isolated-vm is a
  native addon). `vm` is **not** a hardened security boundary — for untrusted multi-tenant code,
  use `isolated-vm` or worker-thread isolates on a host that permits native addons.
- **Loop nodes:** `Loop Over Items` / `Split In Batches` shape data (every node already runs over
  all items); true per-item sub-graph re-execution would need cycle support in the DAG executor.
- **Seeding:** `bcryptjs` (no native build); auth uses `bcrypt` — hashes interoperate.

## Roadmap

- Real executors for the remaining 32 placeholder nodes (OAuth flows for Gmail / Sheets / Salesforce, …)
- Sub-graph looping and `Wait` / `Execute Workflow` support in the executor
- Production build pipeline for the web app, CI, and Docker-free deployment guide
- Billing and plan enforcement
