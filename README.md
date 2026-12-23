# KeepItBalance

[![CI](https://github.com/kaungmyattun21/keepitbalance/actions/workflows/ci.yml/badge.svg)](https://github.com/kaungmyattun21/keepitbalance/actions/workflows/ci.yml)

> A personal finance app for keeping your money in balance: log income and spending in seconds,
> see where it went each month, stay within your budgets and never miss a recurring bill.

<!-- Screenshots: login and finance overview, light and dark, at desktop and phone width. -->

**Live demo:** _not deployed yet_

## Status

**Finance is available locally.** Deployment is still planned. Groceries & Meals and the planned
Health module were removed to focus on finance.

| Milestone | Scope | Status |
|---|---|---|
| 1. Setup + Auth | Project structure, CI, accounts | ✅ Done (real email delivery and Google sign-in still to be configured) |
| 2. Finance | Transactions, grouped budgets, recurring bills, quick logging, receipts, voice entry and monthly summary | Built |

## Features

**Working now**
- Sign up, log in and out with email and password; sessions last 7 days and extend while you use the app
- Password reset and email verification by link (emails print to the API's terminal in development)
- "Continue with Google", enabled when OAuth credentials are configured; the same email links to one account once it's verified
- App shell: sidebar on desktop, bottom navigation on mobile, light/dark/system theme without a flash on load
- Every page you open while logged out sends you to login and back again afterwards

- Income and expense tracking, category groups, budgets, recurring bills and a quick-log keypad
- Receipt uploads run English/Thai extraction in a durable background job, with optional Gemini vision and editable review before creating an expense
- Voice entry in the transaction forms: say "coffee 85 yesterday" to fill amount, date, note and type. With a Gemini
  API key, the app records a short audio clip and extracts multilingual transaction details with Gemini Flash-Lite.
  Browser speech recognition and the local text parser remain available as a fallback. The form prefers a previously
  used category for the note and preserves manually edited fields.

## Tech Stack

| Layer    | Choice | Why (one line) |
|----------|--------|----------------|
| Frontend | Vite, React 19, React Router, TanStack Query, Zustand, React Hook Form + Zod, shadcn/ui + Tailwind | Login-gated app: an SPA is the simplest fit |
| Backend  | Express 5, TypeScript, Zod, Better Auth | Separate API with a clear routes → controller → service → repository split |
| Database | PostgreSQL + Prisma | Relational data and all-or-nothing transactions |
| Background jobs | pg-boss + separate Node worker | Durable receipt processing using the existing PostgreSQL database |
| Receipt OCR | Gemini Flash-Lite (optional), Tesseract.js + Sharp | AI receipt extraction, with bundled English/Thai local OCR fallback |
| Auth     | Better Auth (database sessions, argon2id) | Email/password and Google with safe account linking, without hand-rolled security code |
| Shared   | `@keepitbalance/shared` workspace package | One source of truth for validation rules and API types used by both apps |
| Quality  | Vitest, Testing Library, supertest, ESLint, Prettier, GitHub Actions | Tests against a real database; architecture rules enforced by lint; CI on every push |
| Hosting  | _not chosen yet_ | |

## Architecture

A modular monolith: one web app, one API, one database, with module boundaries enforced in code.

```mermaid
flowchart LR
    browser([Browser]) --> web["Web app<br/>Vite + React SPA"]
    web -->|"/api, same site<br/>session cookie"| api["API<br/>Express 5 + Better Auth"]
    api -->|Prisma| db[(PostgreSQL)]
    shared[["@keepitbalance/shared<br/>schemas · API types"]] -.-> web
    shared -.-> api
```

```
frontend/src/                       backend/src/
├── app/       wiring only          ├── app.ts, server.ts   wiring, startup
├── modules/                        ├── modules/
│   ├── shell      layout, theme    │   ├── auth        Better Auth, /me
│   ├── auth       pages, guards    │   └── finance     transactions, budgets, bills, receipts
│   └── finance                     └── shared/         config, db, errors, middleware
└── shared/    ui, api client       packages/shared/    rules and types used by both apps
```

- **Feature folders:** code lives in `modules/<module>/features/<feature>/` in both apps.
- **One-way module dependencies** (Finance → Auth, never the reverse), checked by ESLint
  (`import-x/no-restricted-paths`); other modules import a module only through its `index.ts`.
- **Backend layers:** routes → controller → service → repository; every query is scoped to the logged-in user.
- **Data before render:** React Router loaders fill the TanStack Query cache, so a page's code and data
  load in parallel; route middleware handles authentication before anything renders.
- **Money and dates:** amounts are decimal strings end to end (never floats); calendar days are
  `YYYY-MM-DD` in the user's timezone.

## Getting Started

Requires Node.js 24+, pnpm 9+ and Docker.

```bash
# clone
git clone https://github.com/kaungmyattun21/keepitbalance.git
cd keepitbalance

# install (both apps; pnpm workspace)
pnpm install

# configure
cp .env.example .env                    # Docker: Postgres + pgAdmin logins (used when volumes are first created)
cp backend/.env.example backend/.env    # API: fill in DATABASE_URL and BETTER_AUTH_SECRET

# database
docker compose up -d                    # PostgreSQL on :5432, pgAdmin on :5050
pnpm --filter backend db:migrate        # apply migrations + generate the Prisma client

# run both apps
pnpm dev                                # web: http://localhost:5173 · API: http://localhost:3000/api/v1
```

In development the web app forwards `/api/*` to the API (Vite proxy), so open only <http://localhost:5173>.
Verification and password-reset emails are printed in the API's terminal.

| Command | What it does |
|---|---|
| `pnpm dev` | Start API and web app together |
| `pnpm --filter backend worker:dev` | Start the receipt worker in another terminal |
| `pnpm typecheck` | Type-check both apps |
| `pnpm test` | Run all tests (shared package, frontend, backend) |
| `pnpm lint` | Lint (includes module-boundary rules) |
| `pnpm build` | Build both apps |
| `pnpm format` / `pnpm format:check` | Prettier |

## How receipt background jobs work

Open **Finance → Transactions → Add transaction → Add receipt** to upload an optional image
inside the form. The mobile quick-log form supports the same attachment. Start the API/web app with
`pnpm dev` and run `pnpm --filter backend worker:dev` in another terminal. Both processes
use the backend's `DATABASE_URL`; local OCR requires no Redis or cloud OCR credentials.
After building, use `pnpm --filter backend start` and `pnpm --filter backend worker:start`.

### Optional Gemini extraction

Create an API key in [Google AI Studio](https://aistudio.google.com/apikey) and set these values in `backend/.env`.

```env
RECEIPT_OCR_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Restart the backend and receipt worker after changing these settings. Gemini receives the prepared
receipt image and returns a structured draft with the merchant, date, total and transcribed text.
The worker validates the result, flags conflicting values for review, and falls back to local OCR
if the Gemini request fails, times out or returns an unusable response. Set `RECEIPT_OCR_PROVIDER=tesseract`
to use local recognition exclusively (the default). The API key lives in the backend environment.

Gemini is a third-party cloud service. Use anonymized receipt images when evaluating the free tier
and review [Google's data terms](https://ai.google.dev/gemini-api/terms) before processing personal financial documents.

### AI voice entry

When `GEMINI_API_KEY` is set, the same model is available in the quick-entry and add-transaction forms.
Tap the microphone, speak a transaction, and tap again to stop. The browser records up to 30 seconds
and 1 MiB of audio. The backend requests a transcript and structured transaction draft from Gemini
using the user's time zone for relative dates. Review the populated details before saving.
`VOICE_ENTRY_LANGUAGE=my-MM` selects Burmese as the preferred dictation language for Gemini and
browser recognition. Use `en-US` or `th-TH` for English or Thai. Gemini can still interpret
mixed-language speech. Browser recognition depends on the browser's supported languages.

Compatible browsers use MediaRecorder. If recording is unsupported or Gemini is unavailable,
browser speech recognition is available where supported. If an AI attempt fails, tap the microphone
again to dictate using the browser. Set `VOICE_ENTRY_PROVIDER=browser` to use browser recognition
exclusively. Voice recordings share the receipt feature's Gemini quota and are sent to Google for
processing, so use synthetic or anonymized examples when evaluating the free tier.

```text
Browser uploads an image
  → Express validates it with Zod and Sharp
  → Prisma saves the private image and receipt
  → pg-boss saves an extraction job in the SAME database transaction
  → API returns 202 Accepted with the receipt ID

Separate Node worker
  → pg-boss assigns a waiting job
  → Gemini extracts a structured draft when configured
  → Tesseract.js and the local parser extract English/Thai details by default or on Gemini failure
  → Prisma saves the draft; the job finishes

Browser polls receipt status
  → user chooses Use scanned details, then reviews or corrects the transaction form
  → saving the transaction atomically links its receipt
  → existing transaction summaries calculate budget spending
  → transaction details show the attached receipt image
```

Users can save manually entered details while OCR is pending, or attach a receipt when editing
a transaction that has none. Receipt evidence is supported for income and expenses; the user
chooses the transaction type. A late OCR result never overwrites a saved transaction. Scanned
suggestions never automatically replace form edits. **Continue an earlier receipt** resumes an
unfinished upload within the form. Already-linked receipts cannot be reused for another transaction.

The API accepts work; the queue remembers work; the worker performs work. Stopping the worker
leaves uploads queued. Restarting it resumes processing. pg-boss creates and maintains its own
`pgboss` schema on first use, while Prisma migrations own the application tables in `public`.
The database role needs permission to create this schema and its objects.

Read the implementation in this order:

1. `backend/src/shared/jobs.ts`: creates the pg-boss client and manages startup/shutdown.
2. `backend/src/modules/finance/features/receipts/queue.ts`: defines retry settings and schedules
   jobs through pg-boss's Prisma transaction adapter. A job contains a receipt ID and version,
   never image bytes.
3. `.../receipts/service.ts`: accepts uploads, reuses identical file hashes for the same user,
   and exposes private images and unfinished scans. `.../transactions/service.ts` saves the
   transaction and receipt link together under database row locks.
4. `backend/src/worker.ts` and `.../receipts/processor.ts`: start one worker consumer, process
   jobs, save results, and throw on errors so pg-boss can retry.
5. `.../receipts/receipt-extraction.ts`: selects Gemini when configured and handles local fallback.
6. `.../receipts/gemini-provider.ts`: sends a bounded image and validates the structured draft.
7. `.../receipts/ocr-provider.ts` and `.../receipts/receipt-parser.ts`: perform local OCR and turn
   recognized text into conservative suggestions.

There are at most three attempts per job, with exponential retry delay. Gemini has a 30-second
timeout and local OCR has a two-minute timeout. Interrupted jobs are recovered by pg-boss; terminal
failures allow retry or manual entry. Repeated jobs reuse completed results; version checks prevent older jobs overwriting
newer attempts. Concurrent confirmation creates only one transaction. Confirmed receipt expenses
can be edited but cannot be deleted independently of their receipt.

The parser supports English/Thai total labels, nearby amount columns, decimal points/commas,
Thai digits, named months, unambiguous numeric dates and Buddhist calendar years. Ambiguous
dates or conflicting totals stay blank. Thai text supplies a day/month hint with a review warning.
Costco/Makro header aliases improve merchant suggestions; generic headings such as Wholesale
are not treated as merchants. Bank transfer slips suggest a recipient rather than the bank,
and warn that an internal transfer must not be saved as an expense. Low OCR confidence also
triggers a warning. These are heuristics requiring human review, not verified document understanding.
Use **Scan again** on an unconfirmed draft to apply recognition improvements to an existing
upload; this preserves duplicate-file identity and rejects stale worker results. Confirmed receipts
cannot be reprocessed. Apply new suggestions explicitly with **Use scanned details**.
Line items and matching different photographs of the same receipt are future work. Exact-file deduplication
uses SHA-256 and only reuses the current user's receipt. Images are stored privately in PostgreSQL
for this first version; moving them to object storage can be a separate change.

## Security notes

- Sessions in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production); revoked on sign-out and password reset
- Passwords hashed with argon2id; rate-limited sign-in, sign-up and reset requests
- Origin checks against cross-site requests, and redirects only to the app's own origin
- Google accounts link to an existing account only when its email is verified
- Every request validated with Zod; errors never expose internals

### API request limits and reverse proxies

JSON API bodies and all authentication bodies are limited to 100 KiB, including streamed/chunked
requests. Receipt endpoints allow 7 MiB JSON bodies for images limited to 5 MiB
and 20 megapixels. The voice-entry endpoint allows 1,400 KiB JSON bodies for audio limited to 1 MiB.
Larger bodies return `413`; compressed request bodies are unsupported
and return `415`.

`TRUSTED_PROXIES` defaults to empty: client addresses come from the TCP connection, and client-supplied
forwarded IP/protocol headers are ignored. When deploying behind a proxy, set it to a comma-separated
list of that proxy's IP addresses or CIDRs. For a proxy on the same host, for example:

```dotenv
TRUSTED_PROXIES=127.0.0.1/32,::1/128
```

Configure the proxy to overwrite `X-Forwarded-Proto` and overwrite or safely append to
`X-Forwarded-For`. Restrict access to the API to the intended proxy network. Express resolves the
client from the socket through the trusted chain; Better Auth uses a server-written client-IP header
for sessions and rate limiting. Client-supplied copies of that internal header are overwritten.
Better Auth's production rate-limit counters remain per process; use shared storage before scaling
to multiple API instances. Configure a matching body limit at the proxy as well.

The workspace pins patched transitive versions of `body-parser`, `mysql2`, and Prisma's `deepmerge-ts`
through pnpm overrides. Revisit these overrides when upstream dependencies adopt the patched versions.

## Testing

```bash
pnpm test                              # everything
pnpm --filter frontend test:watch      # frontend, rerun on save
```

- **Frontend:** Vitest + Testing Library (jsdom); the API is mocked at `fetch`.
- **Backend:** Vitest + supertest against a real PostgreSQL database. Tests use `<your database>_test`
  (e.g. `keepitbalance_test`), which is created and migrated automatically on the first run; set
  `TEST_DATABASE_URL` to use a different one. The name must end in `_test`, so your dev data is never touched.
- **CI:** GitHub Actions runs format, lint, typecheck, tests and build on every push to `main` and every pull request.
