<div align="center">
<p><img src="./public/icons/icon.svg" alt="Med Superhero logo" width="72" height="72" /></p>
<h1>Med Superhero</h1>
<p>Personal, mobile-first PWA for managing medications, stock boxes, therapy schedules, and reorder alerts.</p>
<p>
  <a href="https://med-superhero.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-med--superhero.vercel.app-0F766E?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/Status-In_Development-F59E0B?style=for-the-badge" alt="Status: In Development" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-All_Rights_Reserved-18181B?style=for-the-badge" alt="License: All Rights Reserved" /></a>
</p>
<p>
  <a href="#overview">Overview</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#getting-started">Getting Started</a>
</p>
</div>

---

> [!NOTE]
> **Work in progress** — This application is currently under active development. Feel free to explore the [live demo](https://med-superhero.vercel.app) and register a test account.

## Overview

- **Medication & Box Inventory** — Track medications, dosages, remaining units, and expiration dates.
- **Therapy Schedules** — Organize recurring or time-bounded plans by time slot and day of the week.
- **Automated Reorder Alerts** — Scheduled stock checks paired with Web Push notifications.
- **Self-Hosted Auth & Security** — Email/password auth in PostgreSQL with DB-backed rate limiting and HTTP security headers.
- **JSON:API v1.1 Domain API** — Standardized REST endpoints (`/api/v1/*`, `application/vnd.api+json`) with compound documents (`included`) and Zod-mapped `errors` pointers.
- **Multilingual Mobile-First PWA** — English & Italian (`next-intl`, clean URLs) with automatic light/dark mode.

## AI-Assisted Engineering Workflow

> Built with a structured **AI-assisted (agentic) engineering** workflow — combining rapid iteration with coding agents and strict human-led architecture, review, and quality gates.

- **Human-led architecture** — Product scope, data modeling, self-hosted auth, privacy trade-offs, and UX decisions are directed and reviewed by the author.
- **Explicit agent governance** — Repository rules are codified in [`AGENTS.md`](./AGENTS.md) (English development language, **JSDoc** inline documentation, `ComponentName/` folder layout, **[JSON:API v1.1](https://jsonapi.org/)** domain APIs, and modular i18n dictionaries with compile-time key parity).
- **Verification & Git workflow** — Features ship on dedicated branches (`feat/*`, `docs/*`) through Pull Requests, gated by `pnpm typecheck`, `pnpm lint`, `pnpm build`, and automated Vercel deployments.

## Architecture

```mermaid
flowchart LR
    UI["Web App & PWA (React · Tailwind)"] <-->|"Login & Sessions"| Auth["Auth & Security (Better Auth · Rate Limit)"]
    UI <-->|"App features"| Server["Next.js Server (JSON:API v1.1 · i18n · Alerts)"]
    Auth <--> DB[("PostgreSQL (Drizzle ORM)")]
    Server <--> DB
    Server -.->|"Web Push"| UI
```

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
![JSON:API](https://img.shields.io/badge/JSON%3AAPI_1.1-0F766E?style=for-the-badge)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Web Push / PWA](https://img.shields.io/badge/Web_Push_%2F_PWA-0F766E?style=for-the-badge)

### Tooling

![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)
![JSDoc](https://img.shields.io/badge/JSDoc-1F2937?style=for-the-badge)

## Getting Started

**Prerequisites:** Node.js 20+, [pnpm](https://pnpm.io/) v12, Docker & Docker Compose.

```bash
# 1. Clone the repository
git clone https://github.com/riccardo-giovarelli/med-superhero.git
cd med-superhero

# 2. Install dependencies
pnpm install

# 3. Configure environment variables
cp .env.example .env.local

# 4. Start local PostgreSQL
docker compose up -d

# 5. Push the database schema
pnpm db:push

# 6. Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

<details>
<summary><strong>Environment variables reference</strong></summary>

<br />

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (matches `docker-compose.yml` out of the box) |
| `BETTER_AUTH_SECRET` | Random secret key — generate with `openssl rand -hex 32` |
| `BETTER_AUTH_URL` | Server base URL (default: `http://localhost:3000`) |
| `NEXT_PUBLIC_APP_URL` | Public app URL used for metadata and origins (default: `http://localhost:3000`) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push public key — generate with `pnpm exec web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Web Push private key — generated together with the public key |
| `VAPID_SUBJECT` | Contact URI for Web Push (e.g. `mailto:you@example.com`) |
| `CRON_SECRET` | Secret protecting `/api/cron/check-stock` — generate with `openssl rand -hex 24` |

</details>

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
