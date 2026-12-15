# AGENTS.md — Orderwise Engineering & Security Constitution

This file defines mandatory architectural, security, and quality guardrails for all human contributors and AI coding assistants working on **Orderwise**.

---

## 1. Monorepo Workspace Boundaries (`pnpm`)

- **`packages/shared`**: Single source of truth for TypeScript types, enums, domain error codes, and `Zod` validation schemas. Both `apps/web` and `apps/api` must import contracts from `@orderwise/shared`—never duplicate DTOs or enums.
- **`apps/api` (NestJS)**: Modular monolith handling REST endpoints (`/api/v1`), Socket.IO rooms (`store:{storeId}`), Prisma ORM (`pgvector`), BullMQ workers, Channel Adapters, and AI Orchestration.
- **`apps/web` (Next.js App Router)**: Mobile-first B2B SaaS dashboard built with Tailwind CSS, `shadcn/ui`, and `lucide-react`.

---

## 2. Authentication, RBAC & Operational PII Rules

- **JWT + Redis `jti` Revocation:**
  - Issue short-lived Access Tokens (`15m`) and single-use Refresh Tokens (`7d`) exclusively via **`HttpOnly; Secure; SameSite=Strict`** cookies. Never store tokens in `localStorage` or `sessionStorage`.
  - Every JWT carries a unique `jti` stored in Redis. Auth guards must verify both cryptographic signature and active `jti` presence in Redis so `/auth/logout` and password changes take effect immediately.
  - Refresh token rotation revokes the old `refresh_jti` immediately; presenting an already-rotated `refresh_jti` triggers reuse detection and purges all active sessions for that `userId`.
- **Two-Tier Role Model:**
  - **Platform Scope (`User.platformRole`):** `SUPER_ADMIN` (tenant management, system health, platform audit logs) and `PLATFORM_SUPPORT` (bulk CSV import assistance & webhook diagnostics; strictly blocked from reading private merchant chat threads or unmasked customer PII).
  - **Store Scope (`StoreMember.storeRole`):** `SHOP_OWNER` (full store configuration, exception approval, bulk exports, store audit logs), `SALES_AGENT` (omnichannel inbox, AI toggle, draft orders, exception escalation), and `WAREHOUSE_STAFF` (inbound restocks, in-store sales, inventory adjustments, order fulfillment `PACKING` -> `DELIVERED`).
- **Operational PII & Anti-Harvesting Rules:**
  - `SHOP_OWNER` and `SALES_AGENT` receive **unmasked** customer phone numbers and shipping addresses inside active conversations and orders so sales staff can verify delivery details and handle exceptions accurately.
  - To prevent bulk data theft without blocking sales operations:
    1. Bulk customer/order export endpoints (`EXPORT_CUSTOMERS`) are restricted strictly to `SHOP_OWNER`.
    2. Customer directory listing APIs for `SALES_AGENT` enforce a hard pagination cap (`limit <= 20`) and a Redis sliding-window rate limit (`30 requests/minute`).
    3. Every PII lookup or contact update writes a `PII_ACCESSED` / `PII_UPDATED` entry to `AuditLog`.
    4. `PLATFORM_SUPPORT` and `SUPER_ADMIN` always receive masked PII (`0905***548`).

---

## 3. Data Security, SQLi & Stored XSS Defenses

- **Tenant Isolation:** Resolve `storeId` exclusively from the verified JWT session—never trust client-supplied `storeId` parameters. Every tenant query must filter by `storeId`.
- **SQL Injection Defense:** Use Prisma's parameterized query API. Raw SQL (for `SELECT ... FOR UPDATE` row locks and `pgvector` `<=>` cosine distance searches) must use `Prisma.sql` tagged templates (`$queryRaw\`...\``). **`$queryRawUnsafe` is strictly forbidden.\*\*
- **Stored XSS Defense (Input/Output Sanitization & CSP):**
  - Sanitize all user-generated text (customer messages, names, addresses, order notes, imported CSV fields) using `isomorphic-dompurify` or strict HTML stripping both at ingestion and inside Backend response mappers/interceptors when mapping DB records to API DTOs.
  - Set strict `Content-Security-Policy` (CSP) and `X-Content-Type-Options: nosniff` HTTP headers on both `apps/api` and `apps/web`.
  - **STRICTLY FORBIDDEN:** Never use `dangerouslySetInnerHTML` in `apps/web` to render chat messages, customer details, or AI responses.

---

## 4. Concurrency, Transactions & Zero N+1 Policy

- **Atomic Stock Mutations:** All stock reservations (`DRAFT`), confirmations (`CONFIRMED`), and releases must execute inside `prisma.$transaction` using deterministic `variantId` lexical sorting + `SELECT ... FOR UPDATE` row locks. Never hold open DB transactions across external HTTP calls (OpenAI, Gemini, Meta, Zalo).
- **Zero N+1 Queries:** Never invoke `prisma.*` inside loops (`map`, `for...of`, `forEach`). Use nested `include` / `select` or batched `IN` queries.

---

## 5. UI/UX & Pre-Merge Quality Gates

- **Iconography & Theme:** Use `lucide-react` icons only (no Unicode emojis in UI chrome). Support both Light Mode and Dark Mode via semantic Tailwind/CSS tokens.
- **Pre-Merge Gates:** Every PR must pass `pnpm typecheck`, `pnpm lint`, `pnpm test` (unit), and `pnpm test:e2e` (integration + concurrency stress tests).
