# Orderwise — AI-Powered Omnichannel Sales & Order Operations SaaS

Orderwise is a multi-tenant B2B SaaS platform designed for small retail enterprises and established household businesses (SMEs) with steady daily inbound customer message volume. Customers interact naturally on **Facebook Messenger, Zalo OA, or an embedded Web Chat Widget** without installing or logging into any new app, while business owners and staff operate inside a unified **Orderwise Web Application** featuring Hybrid RAG product/policy consulting, multi-item order extraction, atomic stock reservation, Human-in-the-Loop (HITL) exception handling, and a continuous PII-scrubbed AI learning loop.

---

## Architecture & Monorepo Structure

```text
orderwise/
├── apps/
│   ├── web/                  # Next.js 16 (App Router) + Tailwind CSS + shadcn/ui + lucide-react
│   └── api/                  # NestJS + Prisma ORM + PostgreSQL (pgvector) + BullMQ + Socket.IO
├── packages/
│   └── shared/               # Shared TypeScript DTOs, Enums, Zod Validation Schemas & Constants
├── docs/                     # Complete System Architecture, Database, AI, UI/UX, API & QA Specs
│   ├── 01-BUSINESS-CONTEXT.md
│   ├── 02-SYSTEM-ARCHITECTURE.md
│   ├── 03-DATABASE-DESIGN.md
│   ├── 04-AI-ORCHESTRATION.md
│   ├── 05-UI-UX-DESIGN-SYSTEM.md
│   ├── 06-API-SOCKET-CONTRACT.md
│   └── 07-QA-REGRESSION-CHECKLIST.md
├── AGENTS.md                 # Engineering Constitution, Security & Coding Guardrails
├── docker-compose.yml        # Local PostgreSQL 16 (pgvector) & Redis infrastructure
├── package.json              # Root pnpm workspace scripts
└── pnpm-workspace.yaml
```

---

## Local Development Setup (Native Node.js + Docker Infrastructure)

### Prerequisites

- **Node.js** `>= 22.x` & **pnpm** `>= 9.x`
- **Docker & Docker Compose** (used strictly for PostgreSQL 16 + `pgvector` and Redis)

### Quick Start

1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Start PostgreSQL (`pgvector`) & Redis:**
   ```bash
   docker compose up -d
   ```
3. **Configure environment variables:**
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```
4. **Run database migrations & seed demo retail catalog:**
   ```bash
   pnpm --filter @orderwise/api prisma migrate dev
   pnpm --filter @orderwise/api prisma db seed
   ```
5. **Start both Backend (`apps/api`) and Frontend (`apps/web`) in watch mode:**
   ```bash
   pnpm dev
   ```

   - **Web Dashboard:** `http://localhost:3000`
   - **Backend REST & Socket.IO Gateway:** `http://localhost:4000/api/v1`
