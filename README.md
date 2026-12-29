# Med Superhero

A personal, mobile-first Progressive Web App (PWA) for managing medications, stock boxes, expiration dates, therapy schedules, and automated reorder alerts.

> **Project status:** Work in progress — this application is currently under active development.

## Purpose & Key Features

- **Medication Catalog** — Keep track of medications, active ingredients, dosages, unit types (`pill`, `capsule`, `drop`, `ml`, `sachet`, `puff`, `unit`, `other`), and units per box.
- **Box & Expiration Tracking** — Monitor individual boxes with initial/remaining units, expiration dates, and lifecycle status (`active`, `depleted`, `expired`, `discarded`).
- **Therapy Schedules** — Define ongoing or time-bounded therapies with doses assigned to time slots (`morning`, `lunch`, `dinner`, `evening`, `bedtime`, `custom`), optional scheduled times, and ISO days of the week.
- **Smart Alerts via Web Push** — Configurable reorder lead days (global or per-medication) and expiration warning thresholds, paired with a daily scheduled check (`/api/cron/check-stock`) and Service Worker push notifications.
- **Self-Hosted Authentication** — Email/password authentication backed by PostgreSQL with session management handled directly inside the app.
- **Multilingual (`EN` / `IT`)** — Powered by `next-intl` with cookie persistence, `Accept-Language` fallback, and clean URLs (no locale prefixes).
- **Mobile-First PWA** — Installable web app with web app manifest, automatic light/dark mode, and safe-area aware styling.

## AI-Assisted Engineering Workflow

> Built with a structured **AI-assisted (agentic) engineering** workflow — combining rapid iteration with coding agents and strict human-led architecture, review, and quality gates.

- **Human-led architecture** — Product scope, data modeling, self-hosted auth, privacy trade-offs, and UX decisions are directed and reviewed by the author.
- **Explicit agent governance** — Repository rules are codified in [`AGENTS.md`](./AGENTS.md) (English development language, `ComponentName/` folder layout, and modular i18n dictionaries with compile-time key parity).
- **Verification & Git workflow** — Features ship on dedicated branches (`feat/*`, `docs/*`) through Pull Requests, gated by `pnpm typecheck`, `pnpm lint`, `pnpm build`, and automated Vercel deployments.

## Tech Stack

### Framework & UI

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white)
![next-intl](https://img.shields.io/badge/next--intl-5A67D8?style=for-the-badge)

### Backend, Auth & Data

![PostgreSQL](https://img.shields.io/badge/PostgreSQL_17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=000000)
![Better Auth](https://img.shields.io/badge/Better_Auth-18181B?style=for-the-badge)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Web Push / PWA](https://img.shields.io/badge/Web_Push_%2F_PWA-0F766E?style=for-the-badge)

### Tooling

![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)

## Getting Started

Run the application locally on your machine by following the steps below.

### Prerequisites

- **Node.js** 20+
- **pnpm** v12 (via [Corepack](https://nodejs.org/api/corepack.html) or global install)
- **Docker** & **Docker Compose** (for local PostgreSQL)

### 1. Clone the repository

```bash
git clone https://github.com/riccardo-giovarelli/med-superhero.git
cd med-superhero
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env.local
```

Then update `.env.local` with your values:

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (matches `docker-compose.yml` out of the box) |
| `BETTER_AUTH_SECRET` | Random secret key — generate with `openssl rand -hex 32` |
| `BETTER_AUTH_URL` | Server base URL (default: `http://localhost:3000`) |
| `NEXT_PUBLIC_APP_URL` | Public app URL used by the auth client (default: `http://localhost:3000`) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push public key — generate with `pnpm exec web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Web Push private key — generated together with the public key |
| `VAPID_SUBJECT` | Contact URI for Web Push (e.g. `mailto:you@example.com`) |
| `CRON_SECRET` | Secret protecting `/api/cron/check-stock` — generate with `openssl rand -hex 24` |

### 4. Start PostgreSQL

```bash
docker compose up -d
```

### 5. Push the database schema

```bash
pnpm db:push
```

### 6. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create an optimized production build |
| `pnpm start` | Run the production build locally |
| `pnpm lint` | Run ESLint across the repository |
| `pnpm typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `pnpm db:push` | Push Drizzle schema changes directly to PostgreSQL |
| `pnpm db:generate` | Generate SQL migration files under `./drizzle` |
| `pnpm db:migrate` | Apply generated Drizzle migrations |
| `pnpm db:studio` | Open Drizzle Studio to inspect and edit database rows |

## License

Copyright © 2026 Riccardo Giovarelli. All rights reserved. See [LICENSE](./LICENSE) for details.

## Author

**Riccardo Giovarelli**

[![GitHub](https://img.shields.io/badge/GitHub-riccardo--giovarelli-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/riccardo-giovarelli)
