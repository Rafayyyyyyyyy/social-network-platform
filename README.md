# Social Network Platform

A full-stack social networking platform with real-time updates, built to
demonstrate production-grade architecture decisions, not just feature
completeness.

**Stack:** React (TS) · Node/Express (TS) · PostgreSQL + Prisma · Redis ·
Socket.io · Docker · GitHub Actions

## Why these choices

| Decision | Alternative considered | Why we didn't use it |
|---|---|---|
| PostgreSQL over MongoDB | MongoDB | Social graphs (friendships, likes, comments) are relational with heavy joins; Postgres enforces referential integrity Mongo would push into application code. |
| Socket.io over raw `ws` | Native WebSocket API | Raw `ws` has no reconnection, room, or fallback handling out of the box — Socket.io is the maintained, production-standard layer on top of it. |
| Prisma over TypeORM/raw SQL | TypeORM, Knex | Type-safe query results generated from the schema itself, and first-class migration tooling. |
| Decoupled React SPA over Next.js monolith | Next.js full-stack | Demonstrates explicit client/server boundary design — a skill a framework's built-in API routes can obscure in a portfolio piece. |
| JWT (access + refresh) over sessions | Server-side sessions | A decoupled SPA + WebSocket handshake doesn't share cookies as cleanly as a monolith would; JWT is the standard fit here. |

Full reasoning for every layer is in [`docs/architecture.md`](docs/architecture.md) *(coming in a later phase)*.

## Project structure

```
social-network/
├── backend/          # Express + TS API, Socket.io server, Prisma schema
├── frontend/          # React + TS SPA
├── docker-compose.yml # Postgres + Redis + backend + frontend, one command
└── .github/workflows/ # CI/CD pipeline
```

## Getting started (local dev)

1. Copy env templates:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
2. Fill in `backend/.env` secrets (JWT secrets, S3 credentials).
3. Start everything:
   ```bash
   docker compose up --build
   ```
4. Backend: http://localhost:4000 · Frontend: http://localhost:5173

## Build roadmap

- [x] **Phase 0** — Repo scaffold, Docker Compose, env strategy
- [x] **Phase 1.1–1.2** — Backend project setup, Prisma data model
- [ ] Phase 1.3 — Auth (JWT access/refresh, password hashing)
- [ ] Phase 2 — REST API: profiles, posts, comments, likes, friend requests
- [ ] Phase 3 — Real-time layer (Socket.io + Redis adapter)
- [ ] Phase 4 — Frontend
- [ ] Phase 5 — Testing
- [ ] Phase 6 — CI/CD + deployment
- [ ] Phase 7 — README polish, live demo, LinkedIn writeup

## License

MIT
