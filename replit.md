# EcoCash Loan App

A mobile-first fintech loan application platform with Telegram-based admin approval, real-time status updates, and PostgreSQL persistence.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/ecocash run dev` — run the frontend (port 19851)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS + Framer Motion + Wouter
- API: Express 5 + Socket.IO
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Telegram: axios + Bot API

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/index.ts` — Drizzle DB schema
- `artifacts/api-server/src/routes/applications.ts` — loan + login + OTP routes
- `artifacts/api-server/src/routes/telegram.ts` — Telegram webhook handler
- `artifacts/api-server/src/lib/telegram.ts` — Telegram messaging helpers
- `artifacts/api-server/src/lib/sockets.ts` — Socket.IO setup
- `artifacts/ecocash/src/pages/` — all frontend pages

## Architecture decisions

- Contract-first: OpenAPI spec gates codegen → React Query hooks → frontend wiring
- Telegram webhook at `/api/telegram/callback` handles approve/reject inline buttons
- Frontend polls status every 2s using React Query `refetchInterval` (no WS needed on frontend)
- Socket.IO on backend emits real-time events to application rooms
- All application IDs stored in localStorage for persistence across page navigations
- Rate limiting: 200 req/15min general, 20 req/10min for application submissions

## Product

Users apply for loans through a 3-step form → EcoCash login → OTP verification. Admin receives every step in Telegram with Approve/Reject buttons. Approval unlocks the next page in real time.

## User flow

`/` → `/apply` (3-step form) → `/submitted` (5s countdown) → `/login` (waiting for admin) → `/otp` → `/loading` → `/success` or `/rejected`

## Telegram callback data format

- `approve_app_{id}` / `reject_app_{id}` — application
- `approve_login_{loginId}` / `reject_login_{loginId}` — login
- `correct_otp_{otpId}` / `wrong_otp_{otpId}` — OTP

## Gotchas

- Telegram webhook must be registered: `POST https://api.telegram.org/bot{TOKEN}/setWebhook?url=https://your-domain.com/api/telegram/callback`
- Socket.IO path is `/api/socket.io` (proxied under `/api`)
- DB push (`pnpm --filter @workspace/db run push`) required after any schema change
- Frontend polls `/login-status` and `/otp-status` every 2s — no manual refresh needed

## Render Deployment

See `render.yaml` for full config. Set env vars: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. Database auto-provisions via Render PostgreSQL.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
