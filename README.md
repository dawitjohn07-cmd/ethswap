# EthSwap — Production Web Application

EthSwap is a consumer-to-consumer item-for-item exchange web platform built as a responsive **Next.js App Router** frontend and a **NestJS** modular-monolith REST API (`/api/v1`) backed by **PostgreSQL + Prisma**, **Redis + BullMQ**, **S3-compatible object storage**, and **Resend** transactional email.

## Architecture & Scope

- **Web-only release**: Responsive browser UI (`WEB-01` through `WEB-28`). No native mobile app, AI/ML, online payments/checkout, courier/shipping, GPS tracking, or Docker.
- **Currency**: Optional cash balancing strictly in **ETB**, stored as integer minor units (santim) with explicit payer direction.
- **Transactional state machines**: Named domain operations (`publishListing`, `acceptProposal`, `cancelExchange`, `confirmCompletion`, `hideListing`, `restoreListing`) with PostgreSQL transactions and concurrency protection.
- **Security**: Argon2id password hashing, HttpOnly rotating refresh cookies, CSRF origin/token protection, default-deny RBAC, resource ownership policies, and immutable audit logs.

## Prerequisites (Windows — No Docker)

1. **Node.js LTS** (>= 20) & **npm** (>= 10)
2. **Git**
3. **PostgreSQL** (local PostgreSQL 15+ or managed PostgreSQL such as Supabase/Neon)
4. **Redis** (optional locally for background workers, or managed Redis such as Upstash)
5. **S3-compatible storage** (Cloudflare R2 / Supabase Storage) & **Resend** API key for email delivery

## PowerShell Local Setup

```powershell
# 1. Verify prerequisites
node --version
npm --version
git --version

# 2. Copy environment template and fill in credentials
Copy-Item .env.example .env

# 3. Install workspace dependencies
npm install

# 4. Generate Prisma client, run migrations, and seed development data
npm run db:generate
npm run db:migrate
npm run db:seed

# 5. Start the API (Terminal 1)
npm run dev:api

# 6. Start the Web App (Terminal 2)
npm run dev:web
```

- Web application: `http://localhost:3000`
- API base URL: `http://localhost:4000/api/v1`
- OpenAPI / Swagger docs: `http://localhost:4000/api/docs`

## Validation Commands

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

## Monorepo Layout

- `apps/web` — Next.js App Router frontend
- `apps/api` — NestJS modular monolith backend
- `packages/prisma` — Prisma schema, migrations, and seed script
- `packages/domain-types` — Shared domain enums, state transitions, and ETB money helpers
- `packages/contracts` — Shared Zod schemas, DTOs, and error envelope contracts
- `packages/config` — Shared TypeScript / lint presets
- `docs/` — Architecture, API, business rules, decisions, and operations runbooks
- `tests/` — Playwright end-to-end tests and fixtures
