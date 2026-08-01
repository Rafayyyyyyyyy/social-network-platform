# Thread — A Social Networking Platform

A full-stack social network built to demonstrate production-grade architecture
decisions — real-time updates, privacy-aware content visibility, and a tested,
documented system — not just feature completeness.

**Stack:** React (TypeScript) · Node/Express (TypeScript) · PostgreSQL + Prisma ·
Redis · Socket.io · Docker

📖 **[Read the full architecture writeup](docs/architecture.md)** — every major
decision explained with the alternatives considered and why they were rejected.

## Features

- **Auth** — signup/login with argon2 password hashing, JWT access + rotating
  refresh tokens (httpOnly cookie, never exposed to JS)
- **Privacy-aware profiles & posts** — `PUBLIC` / `FRIENDS_ONLY` / `PRIVATE`
  visibility, enforced server-side through a single shared resolver, verified with
  real cross-account tests (stranger sees 1 post, friend sees 2 — see commit history)
- **Friend requests** — send / accept / decline / unfriend, with duplicate-request
  prevention across both directions
- **Posts, comments, likes** — cursor-paginated feed (not offset-based — stays fast
  regardless of feed size), idempotent likes
- **Real-time layer** — Socket.io + Redis adapter: live notifications, presence
  (online/offline, privacy-gated), typing indicators, all correct across multiple
  server instances
- **Notifications** — persisted history + live push, unread counts, mark-as-read

## Why these choices

| Decision | Alternative considered | Why not that one |
|---|---|---|
| PostgreSQL over MongoDB | MongoDB | Social graphs are relational with heavy joins — Postgres enforces integrity Mongo would push into app code |
| Socket.io + Redis adapter over raw `ws` | Native WebSocket API | Raw `ws` has no reconnection, rooms, or fallback; Redis adapter is what makes real-time correct across multiple server instances, not just one |
| Prisma over TypeORM/raw SQL | TypeORM, Knex | Fully-typed query results generated directly from the schema, with readable migration history |
| Decoupled React SPA over a Next.js monolith | Next.js full-stack | Demonstrates explicit client/server boundary design — a portfolio-relevant skill a framework's built-in API routes can hide |
| JWT (rotating refresh) over server sessions | Server-side sessions | A decoupled SPA + WebSocket handshake doesn't share cookies as cleanly as a monolith would |

Full reasoning for every layer, including the data model and the real-time
architecture: **[docs/architecture.md](docs/architecture.md)**

## Project structure

```
social-network/
├── backend/       # Express + TS API, Socket.io server, Prisma schema
├── frontend/      # React + TS SPA
├── docs/          # Architecture documentation
├── docker-compose.yml
└── .github/workflows/ci.yml   # Typecheck + build on every push
```

## Getting started

**Requirements:** Node.js 20+, Docker Desktop, Git

```bash
git clone https://github.com/<your-username>/social-network-platform.git
cd social-network-platform

# Environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Fill in backend/.env: generate real values for JWT_ACCESS_SECRET / JWT_REFRESH_SECRET

# Infra
docker compose up -d postgres redis

# Backend
cd backend
npm install
npx prisma migrate dev
npm run dev          # http://localhost:4000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev           # http://localhost:5173
```

## Testing it out

1. Sign up for two accounts through the UI
2. Send a friend request from one to the other, accept it
3. Post something, like/comment across accounts
4. Watch notifications arrive live, with zero page refresh

## Status & roadmap

- [x] Auth, privacy-aware profiles, friend requests
- [x] Posts, feed, comments, likes — cursor-paginated
- [x] Real-time notifications & presence (Socket.io + Redis)
- [x] Full React frontend (feed, friends, notifications, profiles)
- [x] CI pipeline (typecheck + build on every push)
- [ ] Automated test suite (Jest/Supertest, Vitest)
- [ ] Live deployment
- [ ] Media upload (S3/R2)

See [docs/architecture.md](docs/architecture.md#known-trade-offs--what-id-do-with-more-time)
for honest detail on what's not finished and why.

## License

MIT
