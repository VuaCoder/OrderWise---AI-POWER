# Orderwise — AI-Powered Omnichannel Sales & Inventory Assistant

**Orderwise** is a unified web platform built for small retail shops and micro-businesses to centralize customer conversations, automate product consultation, draft validated orders, and synchronize real-time inventory across multiple messaging channels.

## Key Capabilities
- **Omnichannel Unified Inbox:** Centralize and manage customer chats from **Facebook Messenger**, **Zalo Official Account (OA)**, and an embeddable **Web Chat Widget** in a single workspace.
- **Grounded AI Sales Assistant:** Powered by Retrieval-Augmented Generation (RAG) and deterministic Tool Calling to answer inquiries on pricing, product variants, stock availability, and store policies without hallucination.
- **Automated Order Drafting & Validation:** Extract purchase intent and delivery details directly from chat, validate prices and stock before confirmation, and route edge-case orders to a merchant review queue.
- **Concurrency-Safe Inventory Management:** Track *On-Hand*, *Reserved*, and *Available-to-Sell (ATS)* stock in real time with automatic stock holds and scheduled expiration to prevent overselling.
- **Human-in-the-Loop (HITL) Handoff:** Seamlessly pause AI automation and transfer complex or out-of-policy conversations to human staff with full context summaries and operational audit logs.

## Tech Stack
- **Frontend:** Next.js, TypeScript, Tailwind CSS, shadcn/ui, Socket.IO Client
- **Backend:** Node.js, NestJS, TypeScript, RESTful API, Socket.IO
- **Database & Vector Search:** PostgreSQL, Prisma ORM, `pgvector`
- **Queue & Caching:** Redis, BullMQ
- **AI & Integrations:** LLM API (Function Calling & Embeddings), Meta Messenger Platform API, Zalo OA OpenAPI, Cloudinary
- **Tooling & Infrastructure:** pnpm workspace, Docker, GitHub Actions

## Getting Started

### Prerequisites
- Node.js (v20+) & `pnpm` (v9+)
- Docker & Docker Compose

### Local Setup
1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Start infrastructure services (PostgreSQL with `pgvector` & Redis):**
   ```bash
   docker-compose up -d
   ```

3. **Configure environment variables:**
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

4. **Run database migrations and seed data:**
   ```bash
   pnpm --filter @orderwise/api prisma migrate dev
   pnpm --filter @orderwise/api prisma db seed
   ```

5. **Start development servers:**
   ```bash
   pnpm dev
   ```
   - Web Application: `http://localhost:3000`
   - API Documentation (Swagger): `http://localhost:4000/api/docs`
