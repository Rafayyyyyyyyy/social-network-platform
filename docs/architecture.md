# Architecture

This document explains the reasoning behind every major technical decision in this
project — not just what was built, but why, and what the alternatives were.

## Table of contents

1. [System overview](#system-overview)
2. [Backend stack](#backend-stack)
3. [Data model](#data-model)
4. [Authentication](#authentication)
5. [Privacy & visibility system](#privacy--visibility-system)
6. [Real-time layer](#real-time-layer)
7. [Frontend stack](#frontend-stack)
8. [Known trade-offs & what I'd do with more time](#known-trade-offs--what-id-do-with-more-time)

## System overview

```
┌─────────────┐       HTTPS/REST        ┌──────────────┐
│   React     │ ───────────────────────▶│   Express    │
│  (Vite SPA) │                         │   API server │
│             │◀────WebSocket (Socket.io)│              │
└─────────────┘                         └──────┬───────┘
                                                │
                                   ┌────────────┼────────────┐
                                   ▼            ▼            ▼
                             ┌──────────┐ ┌──────────┐ ┌───────────┐
                             │PostgreSQL│ │  Redis   │ │  (future) │
                             │ (Prisma) │ │(presence,│ │ S3 media  │
                             │          │ │ pub/sub) │ │  storage  │
                             └──────────┘ └──────────┘ └───────────┘
```

The backend and frontend are deliberately **decoupled** — separate codebases talking
over a REST API and a WebSocket connection, rather than a single Next.js-style
full-stack framework. For a portfolio project specifically, this was chosen over the
"simpler" monolithic option because it demonstrates explicit client/server boundary
design, which a framework's built-in API routes tend to obscure.

## Backend stack

| Layer | Choice | Alternative considered | Why this one |
|---|---|---|---|
| Runtime | Node.js + Express + TypeScript | Django/DRF + Channels | Express + Socket.io keeps HTTP and WebSocket handling in one language/runtime. Django's real-time story needs a second async runtime (ASGI/Channels) alongside its sync one — more moving parts for the same result. |
| Database | PostgreSQL | MongoDB | The core data (friendships, likes, comments) is a relational graph with heavy joins. Postgres enforces referential integrity at the DB level; Mongo would push that into application code. |
| ORM | Prisma | TypeORM, raw SQL/Knex | Generates fully-typed query results directly from the schema, and has first-class migration tooling with a readable history (see `prisma/migrations/`). |
| Real-time | Socket.io + Redis adapter | raw `ws` | Raw WebSockets have no built-in reconnection, room abstraction, or transport fallback — Socket.io is the maintained layer on top that handles this. The Redis adapter is what lets `io.to(room).emit()` work correctly across multiple server instances, not just one process. |
| Auth | JWT (short-lived access + rotating refresh token) | Server-side sessions | A decoupled SPA + WebSocket handshake doesn't share cookies as cleanly as a same-origin monolith would. Refresh tokens are stored **hashed** in the DB (never raw) so a database leak alone can't be used to impersonate users, and each refresh **rotates** the token — a stolen-but-unused refresh token becomes worthless the next time the real user refreshes. |
| Password hashing | argon2id | bcrypt | Winner of the Password Hashing Competition; more resistant to GPU-based cracking than bcrypt. |
| Validation | Zod | Manual checks, Joi | Schema-driven, and the inferred TypeScript types come for free from the same schema used to validate — no drift between "what we validate" and "what we type." |

## Data model

Full schema with inline reasoning comments: [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma)

The one decision worth calling out specifically: **friendships are a single row per
pair**, not a boolean array on `User`, and not two rows (one per direction). A join
table with `(requesterId, addresseeId, status)` is what lets us answer "who has a
pending request to me" efficiently and enforce referential integrity — an array field
can't be queried that way, and two rows per friendship risks the two sides drifting
out of sync (one accepted, one still pending).

## Authentication

```
Signup/Login
  → argon2id hash verified
  → access token (15 min, JWT, sent in response body)
  → refresh token (7 days, JWT, set as httpOnly cookie — never readable by JS)
  → refresh token's hash stored in DB, for revocation

Every subsequent request
  → Authorization: Bearer <access token>
  → 401 if expired → frontend calls /auth/refresh automatically
  → refresh rotates: old token revoked, new pair issued
```

The access token is deliberately kept **in memory only** on the frontend (a Zustand
store, not `localStorage`) — an XSS vulnerability anywhere in the app could read
`localStorage` directly, but can't reach an in-memory JS variable it doesn't have a
reference to, and definitely can't read an httpOnly cookie at all.

## Privacy & visibility system

Every piece of user-generated content (profile fields, posts) carries a visibility
level (`PUBLIC` / `FRIENDS_ONLY` / `PRIVATE`), resolved server-side through one shared
function: [`resolveVisibility()`](../backend/src/utils/visibility.ts). Every endpoint
that returns content — profile lookups, the feed, a user's posts, comments, likes —
funnels through this same function, so the privacy rule only has to be correct in one
place instead of re-implemented per-endpoint.

Viewing a post or profile you're not allowed to see returns the same `404` as one that
doesn't exist at all — this is intentional. Returning a `403` would let someone probe
for which post IDs or usernames are real; a `404` gives no information either way.

## Real-time layer

- **JWT verified during the Socket.io handshake**, before the connection completes —
  rejecting bad auth at connect time is both more secure and cheaper than accepting
  the socket and checking on every message.
- **Personal rooms** (`user:<id>`): every "notify this user" call is
  `io.to('user:<id>').emit(...)`, reaching every open tab/device for that user without
  the caller needing to track individual socket IDs.
- **Presence tracked in Redis, not process memory**: an in-memory `Map` only reflects
  one server process's view of who's online. The moment this scales past one
  instance, that view becomes wrong. Redis SETs (`presence:sockets:<userId>`) are the
  single shared source of truth every instance reads and writes, so presence stays
  correct regardless of how many backend processes are running.

## Frontend stack

| Layer | Choice | Why |
|---|---|---|
| Framework | React + Vite + TypeScript | Fast dev server, no framework-level opinions about backend structure (see "decoupled" note above) |
| Styling | Tailwind CSS, custom design tokens | A considered visual identity (indigo/amber palette, Fraunces/Inter/Plex Mono type system) rather than default component-library styling |
| State | Zustand | Minimal boilerplate for the one piece of genuinely global state (auth) — most other state is local to the page that needs it |
| Data fetching | Axios with a response interceptor | Automatic, transparent access-token refresh on `401` — concurrent requests during a refresh are queued rather than each triggering their own refresh call, which would race against the backend's rotation logic |
| Real-time client | socket.io-client | Matches the server; connects/reconnects automatically as the access token changes |

## Known trade-offs & what I'd do with more time

Being upfront about this is more useful than pretending the project is "finished":

- **No automated test suite yet.** Every feature in this repo was manually
  verified end-to-end with real HTTP requests and a live Socket.io test client during
  development, but there's no Jest/Vitest suite committed. Next step: Supertest for
  the API, Vitest + Testing Library for components.
- **Not deployed to a live URL.** Deliberately deprioritized in favor of finishing
  and documenting the system properly within a limited timeframe. The stack is
  container-ready (`Dockerfile.prod` for the backend, standard Vite static build for
  the frontend) and designed against a specific free-tier hosting plan
  (Neon for Postgres, Upstash for Redis, Render/Koyeb for the backend, Vercel for the
  frontend) — see commit history for the in-progress setup.
- **No media upload yet.** `Post.mediaUrls` exists in the schema and API, but the
  actual S3/R2 presigned-upload flow isn't wired up on the frontend.
- **Rate limiting is basic.** Global + auth-specific limits exist via
  `express-rate-limit`, but a production system would want per-user (not just per-IP)
  limits, especially for post creation.
