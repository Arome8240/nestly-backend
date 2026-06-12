# Nestly — Full Stack Task Tracker

## Stack

- **Backend:** NestJS · MongoDB (Mongoose) · Stellar SDK · JWT · Twilio
- **Mobile:** Expo (React Native) · Expo Router · NativeWind · Stellar
- **Blockchain:** Stellar testnet — USDC, USDT, PYUSD stablecoins

---

## Backend — Completed

- [x] All 10 feature modules (auth, users, goals, wallet, savings, groups, transactions, notifications, legacy-vault, account)
- [x] Mongoose schemas for all models
- [x] Stellar SDK wrapper (keypair gen, Friendbot, trustlines, balances)
- [x] JWT auth (OTP → access + refresh tokens), biometric login
- [x] Swagger docs at /docs
- [x] Global validation pipe, CORS
- [x] .env.example, .gitignore, CLAUDE.md

## Backend — Remaining

### Bug Fixes

- [ ] Fix `refresh()` token validation — currently uses `bcrypt.hash` + `===` instead of `bcrypt.compare` loop; tokens will never validate
- [ ] Fix Twilio `from:` field — `config.get('twilio.phoneNumber')` returns `string | undefined`, will throw at runtime

### Missing Endpoints

- [ ] `POST /auth/logout` — revoke refresh token, clear stored hashes
- [ ] `GET /home` — single aggregated endpoint: balance + goals + recent txs + streak + monthly sparkline
- [ ] `POST /wallet/deposit` — record an inbound deposit, create transaction record

### Missing Logic

- [ ] Wire real Stellar payments into `goals.service.ts contribute()` — currently only writes DB, never calls `stellarService.sendPayment()`
- [ ] Wire real Stellar payments into `groups.service.ts contribute()`
- [ ] Streak bonus transaction — create a `streak_bonus` Transaction + Notification when user hits weekly streak milestone
- [ ] Auto-save scheduler — `@nestjs/schedule` cron job to fire weekly `contribute()` for goals with `autoSaveAmount` set
- [ ] OTP rate limiting — throttle `POST /auth/request-otp` (e.g. `@nestjs/throttler`)
- [ ] Referral/invite system — `POST /account/invite`, award $10 credit on signup with referral code

---

## Mobile — Remaining

### Infrastructure (install + build first)

- [ ] Install `expo-secure-store` — secure JWT token storage
- [ ] Install `expo-local-authentication` — real device biometric/Face ID
- [ ] Install `axios` — HTTP client
- [ ] Build `lib/api.ts` — base Axios instance with auth header injection + token refresh interceptor
- [ ] Build `lib/auth-store.ts` — Zustand store for `{ accessToken, refreshToken, user }` persisted to SecureStore
- [ ] Install `zustand` — state management

### Auth Flow (wire real screens to backend)

- [ ] `app/welcome.tsx` — "Create account" → `POST /auth/request-otp`, navigate to OTP screen
- [ ] `app/otp.tsx` — replace hardcoded digits with real keyboard input, call `POST /auth/verify-otp`, store tokens
- [ ] `app/biometric.tsx` — call `expo-local-authentication`, on success call `POST /auth/biometric-register`, store token
- [ ] `app/_layout.tsx` — add auth guard: redirect to `/onboarding` if no token, to `/(tabs)` if token exists
- [ ] Logout handler in profile screen — call `POST /auth/logout`, clear SecureStore, redirect to welcome

### Replace Mock Data (screen by screen)

- [ ] Home `(tabs)/index.tsx` — fetch `GET /home` for balance, goals, recent transactions, streak
- [ ] Savings `(tabs)/savings.tsx` — fetch `GET /savings` + `GET /goals`
- [ ] Wallet `(tabs)/wallet.tsx` — fetch `GET /wallet`; wire Deposit/Withdraw buttons
- [ ] Profile `(tabs)/profile.tsx` — fetch `GET /users/me`; wire settings rows to `PUT /account/settings`
- [ ] Goal detail `app/goal-detail.tsx` — fetch `GET /goals/:id` (pass id via router params)
- [ ] Create goal `app/create-goal.tsx` — wire final confirm step to `POST /goals`
- [ ] Groups `app/groups.tsx` — fetch `GET /groups`; wire contribute button
- [ ] Transactions `app/transactions.tsx` — fetch `GET /transactions`
- [ ] Notifications `app/notifications.tsx` — fetch `GET /notifications`; call `PATCH /notifications/:id/read`
- [ ] Legacy Vault `app/legacy/index.tsx` — fetch `GET /legacy-vault`
- [ ] Legacy Vault add `app/legacy/add.tsx` — wire confirm step to `POST /legacy-vault/beneficiaries`

### UX Polish

- [ ] Loading skeletons / spinners on all data screens
- [ ] Empty states (no goals yet, no transactions yet)
- [ ] Error states with retry (network errors, 401 auto-redirect to login)
- [ ] Goal contribution action — add "Add funds" button to GoalCard / goal detail screen

---

## Priority Order

1. Backend bug fixes (refresh token, Twilio)
2. Backend: logout + home summary + deposit endpoints
3. Backend: wire Stellar into contribute flows
4. Mobile: lib/api.ts + auth store + SecureStore
5. Mobile: wire auth screens (welcome → otp → biometric)
6. Mobile: auth guard in _layout.tsx
7. Mobile: replace mock data screen by screen (home → savings → wallet → goals → rest)
8. Mobile: loading/error/empty states
9. Backend: auto-save cron + streak bonus + rate limiting
