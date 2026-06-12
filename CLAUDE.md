# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Nestly backend API — NestJS + MongoDB (Mongoose) + Stellar blockchain. Handles auth, savings goals, wallet (stablecoin holdings), group savings, transactions, notifications, and the legacy vault feature.

## Commands

```bash
# Install dependencies
pnpm install

# Development (watch mode)
pnpm start:dev

# Production build
pnpm build
pnpm start:prod

# Lint (auto-fix)
pnpm lint

# Tests
pnpm test          # unit tests
pnpm test:e2e      # end-to-end tests
pnpm test:cov      # coverage
```

## Environment

Copy `.env.example` to `.env` and fill in values before running. Required vars:

- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` / `JWT_REFRESH_SECRET` — signing secrets
- `STELLAR_NETWORK` — `testnet` or `mainnet`
- `TWILIO_*` — SMS OTP delivery (optional; OTP still works without it, just not delivered)

Swagger docs available at `http://localhost:3000/docs` when running.

## Architecture

### Module Structure

Each domain is a self-contained NestJS module under `src/`:

| Module | Responsibility |
|---|---|
| `auth` | Phone OTP → JWT access + refresh tokens; biometric token login |
| `users` | Profile, streak tracking, tier calculation |
| `goals` | Savings goal CRUD, contributions, weekly chart data |
| `wallet` | Stellar balance aggregation, stablecoin holdings, withdrawals |
| `savings` | Aggregate summary across all goals (locked/flexible totals) |
| `groups` | Rotating and joint savings groups, payout rotation logic |
| `transactions` | Immutable ledger of all money movements, grouped by date |
| `notifications` | In-app notifications created by other services |
| `legacy-vault` | Beneficiary management, allocation rebalancing, check-in countdown |
| `account` | Settings (auto-save schedule, biometric, currency) and bank accounts |
| `stellar` | Stellar SDK wrapper — shared by auth, wallet, goals |

### Stellar Integration

Every new user gets a Stellar keypair generated at signup (`stellar.service.ts`). On testnet, accounts are funded via Friendbot and trustlines for USDC/USDT/PYUSD are established automatically (async, non-blocking).

- Real balances are read directly from Horizon via `getBalances(publicKey)`
- Payments use `sendPayment(secretKey, destination, asset, amount)`
- The user's `stellarSecretKey` is stored in MongoDB — **never expose this in API responses** (the `wallet.service.ts` and `users.service.ts` both `.select('-stellarSecretKey')`)

### Auth Flow

1. `POST /auth/request-otp` — generates 6-digit code, stores in `otps` collection (TTL index: 10 min), sends via Twilio
2. `POST /auth/verify-otp` — validates code, creates user + Stellar account if new, returns `{ accessToken, refreshToken, isNew }`
3. All protected routes use `JwtAuthGuard` which calls the JWT strategy; the full Mongoose user document is injected as `req.user`
4. Controllers type the injected user as `any` (required by `isolatedModules` + `emitDecoratorMetadata` — do not change this back to `UserDocument`)

### Transaction Ledger Pattern

Every money movement (goal contribution, withdrawal, group payout, streak bonus) creates a `Transaction` document via `txModel.create()` in the relevant service. The transactions module only reads — it never writes directly. This keeps the ledger immutable from the API layer.

### Notifications Pattern

`NotificationsService` is exported and injected into Goals, Groups, and other modules that need to fire notifications. Notifications are created internally — there is no `POST /notifications` endpoint. The frontend only reads and marks them read.

### Streak & Tier Logic (`users.service.ts`)

- `updateStreak()` is called on every goal contribution
- If last contribution was >14 days ago → streak resets to 1
- If 7–14 days ago → streak increments
- Tiers: Starter (default) → Steady (8w+ or 2 goals) → Committed (26w+ or 5 goals) → Vault Keeper (52w+ or 10 goals)

### Legacy Vault Rebalancing

When a beneficiary's allocation changes, `rebalance()` proportionally adjusts all other beneficiaries so total stays at 100%. Allocation colors are assigned by index from a fixed 5-color palette.
