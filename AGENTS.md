# AGENTS.md — EthSwap Engineering Rules & Architecture Guide

This repository implements **EthSwap**, a production-oriented consumer-to-consumer item-for-item exchange web platform. All contributions MUST strictly adhere to `EthSwap_Production_Web_Development_Guide.pdf` and the rules below.

---

## 1. Product Scope & Strict Exclusions

- **Web-only release**: Responsive browser application (desktop, tablet, mobile browsers) built with Next.js App Router. Do NOT build native mobile apps (Android/iOS/Expo), PWA offline workflows, or mobile-specific API clients.
- **No Docker**: Do NOT create `Dockerfile`, `docker-compose.yml`, or container-dependent scripts. Run services natively or against managed PostgreSQL/Redis/S3 via `.env` and PowerShell `npm` scripts.
- **No AI / ML**: No chatbots, LLM integrations, computer vision, image-similarity detection, automated fraud scoring, or AI valuation.
- **No Online Payments / Checkout / Shipping / GPS**:
  - No shopping cart, checkout, wallets, escrow, seller payouts, auctions, or payment gateways.
  - No courier integration, shipping, delivery tracking, or live GPS coordinates (use City and Sub-city/Area text fields only).
- **Currency (ETB)**:
  - Optional cash balancing is strictly in **ETB** (`currency = "ETB"`).
  - Store all monetary values as **integer minor units** (`Int`, e.g., `cashAmountMinor`, `estimatedValueMinor` in santim; 100 santim = 1 ETB). NEVER use JavaScript floating-point numbers for stored money.
  - Whenever `cashAmountMinor > 0`, `cashPayer` (`PROPOSER` or `RECIPIENT`) MUST be explicit.
  - Optional listing estimated value MUST be labelled **"Owner's estimate"** in the UI, never as an authoritative price.

---

## 2. Technology Stack & Monorepo Layout

- **Package manager**: `npm workspaces` (no `pnpm`, no `yarn`, no `turbo`).
- **Frontend (`apps/web`)**: Next.js App Router, React, TypeScript, Tailwind CSS, Radix UI / shadcn-style primitives, React Hook Form, Zod, Vitest.
- **Backend (`apps/api`)**: NestJS modular monolith under `/api/v1`, OpenAPI/Swagger at `/api/docs`, Prisma + PostgreSQL, Redis + BullMQ, Argon2id, Pino structured logging, Helmet, Cookie-Parser, Throttler, Jest + Supertest.
- **Shared packages**:
  - `packages/domain-types`: Shared enums, state-machine transition maps, and ETB money helpers.
  - `packages/contracts`: Shared Zod validation schemas, DTO contracts, pagination types, and Section 13.2 error envelope types.
  - `packages/config`: Shared TypeScript / ESLint configuration.
  - `packages/prisma`: PostgreSQL `schema.prisma`, migrations, `seed.ts`, and generated Prisma Client export.
- **E2E testing (`tests/e2e`)**: Playwright.

---

## 3. Coding Standards & Architectural Boundaries

- **Strict TypeScript**: `strict: true` everywhere. Avoid `any` unless strictly justified and isolated.
- **Thin Controllers**: NestJS controllers handle HTTP concerns only (route params, auth context, DTO validation, response mapping). Controllers MUST NOT execute Prisma queries or contain business logic.
- **Service / Policy / Repository separation**:
  - `*.controller.ts`: HTTP boundary + DTOs + guards.
  - `*.service.ts`: Use cases, transactions, audit & outbox coordination.
  - `*.policy.ts`: Pure domain rules, state transitions, ownership & eligibility checks.
  - `*.repository.ts`: Encapsulated Prisma persistence queries.
  - `mappers/`: Explicit response mappers. NEVER return raw Prisma models, `passwordHash`, `refreshTokenHash`, internal moderation notes, or private contact fields.
- **Module encapsulation**: Modules communicate through exported application services or domain events; never import another module's private repository.
- **Never duplicate authoritative business rules in the frontend**: Frontend validation is for UX feedback only; the API enforces all invariants.
- **Consistent Error Contract (Section 13.2)**:
  ```json
  {
    "success": false,
    "error": {
      "code": "LISTING_NOT_AVAILABLE",
      "message": "This listing is no longer available.",
      "requestId": "server-generated-correlation-id",
      "details": []
    }
  }
  ```
  Never expose stack traces or raw SQL errors in responses.

---

## 4. Authentication, Sessions & Security

- **Password hashing**: Argon2id (`argon2` library) only. Never invent custom cryptography.
- **HttpOnly Cookies**: Short-lived access token + rotating refresh token stored in `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookies. NEVER store bearer tokens in `localStorage` or `sessionStorage`.
- **Revocable Sessions**: Store hashed refresh tokens in `Session`. Refresh rotates the token and revokes/invalidates old tokens; logout revokes the session immediately.
- **CSRF Protection**: State-changing cookie-authenticated requests (`POST`, `PATCH`, `PUT`, `DELETE`) MUST validate `Origin`/`Referer` against the configured web origin allowlist and/or a double-submit CSRF cookie + header (`x-csrf-token`).
- **Default-Deny RBAC + Resource Ownership**:
  - Roles: `VISITOR` (unauthenticated), `MEMBER`, `MODERATOR`, `SUPPORT`, `ADMIN`.
  - Every protected endpoint requires authentication + capability/role guard + service-level resource ownership check.
  - Moderators cannot alter accepted trade terms or grant themselves admin privileges.
  - Admins cannot mark an exchange completed on behalf of a participant.
  - Sensitive actions require a reason and write an immutable `AuditLog` record with `actorId`, `action`, `targetType`, `targetId`, `requestId`, and `metadata`.
- **XSS & Messaging Safety**: User text (especially `ExchangeMessage.body`) must be escaped and rendered as plain text—never render user-supplied HTML. Messages cannot be edited after sending.
- **Upload Safety**: Validate file signatures/MIME types, enforce size and count limits, generate safe object keys, and serve only safe image content types via S3/R2.

---

## 5. Transactional State Machines & Concurrency

Never mutate status strings arbitrarily from page handlers or generic CRUD endpoints. Always use named domain operations:

- `publishListing()` — Validates required fields + ≥1 image; transitions `DRAFT` → `ACTIVE`.
- `acceptProposal()` — Recipient-only. Runs inside a PostgreSQL transaction (`prisma.$transaction`) with row-level locking (`SELECT ... FOR UPDATE`) / conditional `updateMany` checks verifying both members are `ACTIVE` and both listings are `ACTIVE` and owned by the expected participants. Atomically reserves both listings (`RESERVED`), creates one `Exchange` with an immutable JSON `termsSnapshot`, marks the proposal `ACCEPTED`, and writes in-app `Notification` + `EmailOutbox` rows in the same transaction. Two concurrent accepts MUST NOT reserve the same listing twice (fails with `409 Conflict`).
- `cancelExchange()` — Participant-only before completion; requires a reason; transitions `ACTIVE` → `CANCELLED` and releases reserved listings back to `ACTIVE` only if still eligible (not hidden, removed, or expired).
- `confirmCompletion()` — Participant-only; records a unique `(exchangeId, memberId)` `ExchangeConfirmation`. Transitions exchange to `COMPLETED` and both listings to `EXCHANGED` ONLY when both participants have confirmed.
- `hideListing()` / `restoreListing()` — Moderator/Admin audited operations requiring a reason.

---

## 6. UI/UX & Accessibility Rules

- Target **WCAG 2.2 AA** for core flows: keyboard navigation, semantic labels, accessible dialogs/tabs/menus.
- **Status indicators**: Always display **text label + icon**; never rely on colour alone.
- **All important screens** must handle loading, empty, error, success, and permission-denied states.
- **Destructive actions** (archive, remove, cancel exchange, suspend account, role change) require explicit confirmation dialogs.
- Include the Section 14.2 Trust & Safety reminder on public discovery and exchange workspace pages.
