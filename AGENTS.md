# AGENTS.md — Engineering Guardrails, Security, Testing & Regression Rules

This document defines the **mandatory technical rules** for all contributors and AI coding assistants (Cursor, GitHub Copilot, Windsurf, Claude Code) working in the **Orderwise** repository.

---

## 1. Monorepo Boundaries & Shared Contracts (`packages/shared`)
- **Single Source of Truth:** All domain types, interfaces, enums (order statuses, conversation states, channel types, inventory movement types), and `Zod` validation schemas **MUST** be defined in `packages/shared` and imported into `apps/web` and `apps/api`.
- **No Duplicate Types:** Never redefine `Order`, `Product`, `ProductVariant`, `Conversation`, or `SocketEvent` types locally inside `apps/web` or `apps/api`. Any schema change must start in `packages/shared` so TypeScript catches breaking changes across both frontend and backend immediately.

## 2. Six Non-Negotiable System Guardrails
1. **Deterministic Backend Over LLM Math/Mutations:**
   - The LLM is strictly restricted to intent classification, entity extraction (multi-item products, variants, quantities, delivery details, confirmation intent), RAG-based Q&A, and generating conversational responses.
   - All price calculations, discount rules, stock checks, inventory reservations, and order creation/confirmation **MUST** execute inside deterministic NestJS services via `Zod`-validated Tool Calling handlers.
2. **Strict Multi-Tenant Data Isolation:**
   - Every database query (`findMany`, `findFirst`, `updateMany`, `deleteMany`) and `pgvector` similarity search **MUST** filter by `storeId`.
   - Always resolve `storeId` from the authenticated user's verified JWT context—never trust a `storeId` passed in a request body or query parameter.
3. **Overselling Prevention & Concurrency Control:**
   - Maintain the inventory invariant: `onHand = availableToSell + reserved`, with `availableToSell >= 0`.
   - All stock reservations (`RESERVED`) and order confirmations (`CONFIRMED`) must execute inside `prisma.$transaction` using row-level locking (`SELECT ... FOR UPDATE`) or optimistic version checks to prevent overselling under concurrent requests.
4. **Deadlock Avoidance on External Network Calls:**
   - **NEVER** execute external HTTP calls (Meta Messenger API, Zalo OA API, LLM API, Cloudinary) inside a PostgreSQL `prisma.$transaction` block. Commit database transactions first, then dispatch outbound messages or AI jobs asynchronously via BullMQ.
5. **Webhook & Order Idempotency:**
   - Deduplicate incoming Meta Messenger and Zalo OA webhooks using `externalMessageId` before enqueuing BullMQ jobs.
   - Enforce an `idempotencyKey` on order creation endpoints to prevent duplicate orders from network retries or double submissions.
6. **Human-in-the-Loop (HITL) Precedence & Shipping Lock:**
   - When a conversation is in `NEEDS_HUMAN_REVIEW` or `HUMAN_TAKEOVER` state, the AI Orchestrator **MUST NOT** send automated replies until a human operator explicitly switches the conversation back to `AI_ACTIVE`.
   - Once an order's `fulfillmentStatus` reaches `SHIPPING`, block any automated or manual cancellation/modification; post-delivery issues must go through `RETURN_REQUESTED`.

## 3. Authentication, Database Query Hardening & Data Security
- **Stored XSS Defense (Input/Output Sanitization & CSP):**
  - Sanitize all user-generated text (customer messages, names, addresses, order notes, imported CSV fields) using `isomorphic-dompurify` or strict HTML stripping both at ingestion and inside Backend response mappers/interceptors when mapping DB records to API DTOs.
  - Set strict `Content-Security-Policy` (CSP) and `X-Content-Type-Options: nosniff` HTTP headers on both `apps/api` and `apps/web`.
  - **STRICTLY FORBIDDEN:** Never use `dangerouslySetInnerHTML` in `apps/web` to render chat messages, customer details, or AI responses.

- **JWT with Mandatory `jti` & Instant Revocation:**
  - Every issued Access Token and Refresh Token **MUST** include a unique `jti` (UUIDv4) claim alongside `sub`, `storeId`, and `role`.
  - Auth Guards must validate `jti` against Redis session/revocation state on protected requests. Logout, password reset, account suspension, or RBAC permission downgrades must immediately revoke active `jti` entries in Redis.
  - Refresh Tokens must enforce single-use rotation (`jti` rotation); reuse of a previously rotated `jti` must immediately invalidate all active sessions for that user.
- **SQL Injection & Query Exfiltration Defense:**
  - Use Prisma's type-safe query builder for standard operations. For raw queries (e.g., `SELECT ... FOR UPDATE` row locks or `pgvector` `<=>` cosine distance queries), **ONLY** use parameterized `Prisma.sql` tagged templates (`$queryRaw\`...\``).
  - **STRICTLY FORBIDDEN:** Never use `$queryRawUnsafe`, `$executeRawUnsafe`, or string concatenation/interpolation to build SQL queries.
  - Never expose raw database records directly in API responses; always apply explicit Prisma `select` projections to exclude sensitive columns (`passwordHash`, `tokenHash`, `channelAccessToken`, `webhookSecret`) at the query level.
  - Connect the application to PostgreSQL using a least-privilege database role (never `superuser`) and enforce tenant scoping (`storeId`) at both application middleware and database policy layers.
- **Backend-Enforced RBAC, PII Masking & Safe Continuous Learning:**
  - Enforce role and permission checks using NestJS Guards (`@Roles()`, `@Permissions()`), never relying solely on frontend UI hiding.
  - Customer phone numbers and street addresses must be masked before leaving the API layer (e.g., `0905***548`) for staff accounts lacking the `VIEW_FULL_PII` permission.
  - Before auto-embedding resolved `PENDING_REVIEW` cases into `pgvector` (`AiFeedbackDataset`), the background worker **MUST** scrub all customer PII (names, phone numbers, addresses) and bind the vector record strictly to that store's `storeId`.
- **Immutable Audit Logs:**
  - Every mutation to product pricing, store policies, order statuses, or inventory adjustments must write an `AuditLog` record containing `actorId`, `actorType` (`USER` | `AI` | `SYSTEM`), `beforeState`, and `afterState`.

## 4. Mandatory Automated Testing Gates (Unit, Integration & AI Eval)
No feature, bug fix, or refactoring task is considered complete without passing automated tests:
- **Unit Tests (`*.spec.ts`):**
  - Required for all pricing/discount calculators, inventory math (`onHand`, `reserved`, `ATS`), PII masking utilities, `packages/shared` Zod schemas, and AI Tool Calling handlers (testing valid inputs, missing slots, and out-of-stock edge cases with mocked dependencies).
- **Integration & Concurrency Tests (`*.e2e-spec.ts`):**
  - Required for API endpoints, NestJS RBAC/JWT guards, webhook ingestion, and database transactions against a real test PostgreSQL + Redis instance:
    - **Auth Security Tests:** Verify revoked `jti` access tokens and reused refresh tokens are immediately rejected with `401`.
    - **Tenant Isolation Tests:** Verify requests from `Store A` cannot read or mutate resources belonging to `Store B`.
    - **Idempotency Tests:** Verify duplicate webhook payloads (`externalMessageId`) or duplicate order requests (`idempotencyKey`) execute only once.
    - **Concurrency Stress Tests:** Execute parallel order confirmation requests (`Promise.all`) against a variant with `ATS = 1` and verify strictly 1 succeeds while all others fail gracefully without negative stock.
- **AI Prompt & Tool Regression Tests:**
  - Any modification to system prompts, RAG retrieval logic, or Tool Calling schemas must pass the golden conversation test suite (covering Vietnamese slang/abbreviations, multi-item orders, final confirmation checks, `PENDING_REVIEW` escalations, and `SHIPPING` cancellation blocks).

## 5. Regression Prevention & UI/UX Consistency
- **Backward-Safe Edits:** Before modifying core services (`InventoryService`, `OrderService`, `AiOrchestratorService`, `ChannelWebhookService`), run the existing test suite (`pnpm test` and `pnpm test:e2e`) and verify edge cases against `docs/07-QA-REGRESSION-CHECKLIST.md`.
- **No Silent External Failures:** Catch and log structured errors from Meta, Zalo, and LLM providers; push failed outbound messages to a BullMQ retry queue (with bounded exponential backoff) and surface immediate connection alerts to Store Owners and Platform Admins.
- **Design System Adherence:** All frontend components in `apps/web` must use `shadcn/ui` primitives and semantic Tailwind tokens (`bg-background`, `text-foreground`, `bg-primary`, etc.) defined in `docs/05-UI-UX-DESIGN-SYSTEM.md` so Light Mode and Dark Mode remain visually consistent.