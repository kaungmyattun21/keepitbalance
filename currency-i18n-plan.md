# Currency internationalization

Use one currency per user across transactions, budgets, recurring bills and reports.
Use the browser locale for separators, grouping and symbol placement. A user in
Thailand can keep a USD ledger and see it formatted in their preferred locale.
Exchange rates and mixed-currency balances are outside this release.

## Implementation status

Implemented on `feature/currency-i18n`. The authenticated Settings page is the
entry point. The migration adds a nullable column and leaves existing data
unassigned. Apply the migration with `pnpm --filter backend db:deploy` and
regenerate Prisma with `pnpm --filter backend db:generate` before starting
the updated backend and worker.

Verified with 201 backend, 186 frontend and 85 shared tests, type checking,
lint and a production build. An isolated PostgreSQL upgrade preserved a legacy
transaction of 85.25 and a budget of 3500.00 and left the currency unset.
Unconfirmed receipt drafts with fractional totals trigger a JPY preview warning.
The app checks them again before applying suggestions to a transaction.

## Settings page

Open **Account menu → Settings → Currency** to choose the currency for the
whole account. When the currency is unset, show a **Choose currency** link on
the overview that opens the same page.

- Show the saved selection or a “Choose a currency” placeholder. List each code
  with its localized name, such as “THB — Thai Baht” in English.
- Preview a sample amount in the browser locale as the selection changes.
  Explain that existing amounts keep their numeric values. For a first choice
  with existing records, ask the user to confirm the code before saving.
- Enable **Save changes** when the selection changes. Keep the previous choice
  active until the server confirms the save. Show errors beside the selector.
- For a locked account, show the saved currency and explain why it is locked.

## Technical implementation

[Database and types](#shared-types-and-storage) · [API](#authenticated-api) ·
[Frontend](#frontend-data-flow) · [Receipts and voice](#receipt-and-voice-integration) ·
[Tests](#implementation-order-and-checks) · [Feature scope](#feature-scope)


### Shared types and storage

Create `packages/shared/src/currency.ts` with a Zod enum, its inferred
`CurrencyCode` type, and a fraction-digit map shared by Node and React.
Use 0 for JPY and 2 for USD, THB, EUR and MMK. Keep `moneySchema` in
`packages/shared/src/schemas.ts` as the wire-format validator. Apply a second
check to the normalized string against the user's currency. For JPY, require
the fractional part to equal "00". Keep the existing positive-amount rule.

Add `currency String? @db.VarChar(3)` to `User` in `backend/prisma/schema.prisma`.
Create and review a Prisma migration equivalent to

```sql
ALTER TABLE "users" ADD COLUMN "currency" VARCHAR(3);
```

Run `pnpm --filter backend db:generate` after the schema change. Deploy the
additive migration before the API. Keep currency on the user because every
aggregate already belongs to one user. Preserve the original numeric values.

### Authenticated API

Extend `backend/src/modules/auth/features/me/` and the shared `Profile` type.
Expose currency through `userAdditionalFields` in `packages/shared/src/auth.ts`
with `required: false` and `input: false`. Test that Better Auth's generic
profile update cannot bypass the finance checks. Use the authenticated user ID
from `getUserId(req)` for every operation.

| Request | Behavior |
| --- | --- |
| GET /api/v1/me | Include `currency` as a supported code or null and `hasFinancialRecords` as a boolean. |
| PATCH /api/v1/me/currency | Accept `{"currency":"THB","expectedCurrency":null}` on first assignment. Require the previous code for edits. Return the updated profile. |
| 400 | Reject unsupported codes or malformed requests. |
| 409 | Return `CURRENCY_STALE`, `CURRENCY_LOCKED` or `CURRENCY_PRECISION_CONFLICT` so the UI can reload, explain a lock or show affected records. |

Treat a repeated request for the current currency as successful. For a new
selection, use a Prisma interactive transaction and a parameterized
`SELECT currency FROM "users" WHERE id = … FOR UPDATE`. Compare the expected
value inside the lock. Check for transactions, budgets and bills before changing
an assigned code. For a first assignment to JPY, query each table for fractional
amounts using exact decimal comparisons. Return affected record counts by type.

Use the same user-row lock before validating and writing amounts in the finance
repositories. Pass the Prisma transaction client through the checks and writes.
Extend the existing transaction helper and bill payment transaction, and move
budget batch writes into a callback transaction. Acquire the user lock first
everywhere. Include the currency the form displayed with writes so a stale
tab cannot save a USD draft after a switch to THB. Reject mismatches with 409
and preserve the draft for review. While currency is unset, keep the existing
two-decimal rules. During deployment, refresh older clients before requiring
the new request field.

### Frontend data flow

1. Register `/settings` alongside `financeRoute` under the authenticated
   `AppShell` in `frontend/src/app/routes.ts`. Link to it from
   `frontend/src/modules/auth/features/account-menu/UserMenu.tsx`. Add
   `SettingsPage.tsx` under `frontend/src/modules/auth/features/settings/`.
   Load GET /api/v1/me when Settings opens. Show the locked state when a
   currency is assigned and `hasFinancialRecords` is true. Submit a TanStack Query
   mutation to PATCH /api/v1/me/currency with the last saved code.
2. After PATCH succeeds, await `refetchSession()` from
   `frontend/src/modules/auth/shared/session.ts` and invalidate any cached
   profile. The session query has infinite stale time. Test a second open tab
   by refetching on a stale-currency response.
3. Build `useMoneyFormatter()` around `useCurrentUser()` and the pure formatter
   in `frontend/src/shared/lib/format.ts`. Resolve locale independently from
   currency. Pass currency and locale explicitly to pure functions outside React.
   Reuse the formatter for lists and charts, and format signed amounts once.
4. Derive decimal and grouping tokens using `Intl.NumberFormat.formatToParts`.
   Map localized digits to ASCII, validate grouping before stripping it and
   preserve incomplete input while typing. Normalize on commit. Pass locale
   into `packages/shared/src/quick-entry.ts` for amount tokens only. Keep
   canonical API values separate from editable text to avoid parsing twice.

### Receipt and voice integration

Extend the shared draft types and Gemini extraction schemas with an optional
nullable `detectedCurrency` code. Preserve explicit foreign codes even when
the ledger picker does not support them. Leave ambiguous symbols such as $
unresolved. Update local receipt parsing and browser speech handling to retain
explicit codes. Read old receipt JSON without the new field. Check precision
and mismatches when applying a draft and again when saving the amount. A worker
can finish after a user changes preferences, so review pending drafts against
the current choice when opened.

### Implementation order and checks

1. Land shared types, migration and read paths. Test a migrated account with
   transactions, budgets and bills and compare totals before and after.
2. Add the guarded mutation and finance write checks. Use real PostgreSQL
   integration tests for simultaneous assignment and bill payment, stale forms,
   idempotent retries, and rollback of a batch with one invalid budget.
3. Add the Settings page, formatter and input parsing. Test navigation from
   the account menu, first selection, preview, failed save, locked state and
   persistence after reload. Verify a signed-out visitor must sign in to open
   /settings. Extend formatter, quick-entry and finance form tests with
   explicit locales and round-trip cases.
4. Update extraction providers, fixtures and review screens. Test old drafts,
   ambiguous symbols, foreign codes and local fallback. Run `pnpm typecheck`,
   `pnpm lint`, `pnpm test` and `pnpm build` before merging.

## Feature scope

### 1. Persist the currency choice

- Add a nullable currency code to the Prisma user model. Existing amounts have
  no currency metadata. Leave existing users unset and show neutral amounts
  with a link to Settings. Preview a sample and explain
  that the choice applies to all historical amounts at their existing values.
- Add a shared allowlist of ISO currency codes and validate it on the server.
  Start with USD, THB, EUR, MMK and JPY. Defer currencies requiring more than
  two fractional digits until storage and arithmetic support them.
- Expose the choice through the existing user profile and session flow. Use
  Settings for first selection and later edits. Refresh cached user data on save.
  Allow correcting an initial selection while the ledger is empty. Once
  financial records exist, guard against changing an assigned currency on the
  server, including concurrent requests.

### 2. Make precision explicit

- Keep the existing Decimal(12,2) columns and normalized decimal strings in
  the API. Use currency-specific fraction digits for display and validation.
  For example, JPY 500.00 displays as ¥500 in en-US.
- Before assigning a zero-decimal currency, check existing transactions,
  budgets, bills and pending drafts for nonzero fractions. Surface conflicts
  for review and prevent silent rounding. Enforce precision on new writes,
  edits and recurring bill generation.
- Review sumMoney and overview calculations for exact totals. Keep arithmetic
  independent of localized display strings.

### 3. Localize display and entry

- Extend frontend/src/shared/lib/format.ts and provide a session-aware money
  formatter. Let Intl.NumberFormat place signs, symbols and spacing. Replace
  CURRENCY_SYMBOL and manual prefixes across quick entry, transaction lists,
  dialogs, budgets, bills, receipts and overview charts.
- Show the currency code beside amount inputs. Accept local decimal separators,
  normalize to canonical decimal strings before validation, and reject ambiguous
  grouping. Check manual forms, pasted values and quick-entry text.
- Keep receipt and voice results editable. When a source explicitly identifies
  another currency, flag the mismatch for review before applying its amount.
  Preserve manual edits and cover both Gemini and fallback paths.

### 4. Verify the rollout

- Test an existing account with no currency, a new account, switching accounts,
  a rejected currency change and an attempted fractional JPY entry.
- Test USD in en-US, THB in th-TH, MMK in my-MM, EUR in de-DE and JPY in ja-JP.
  Include negative balances, zero, large amounts and narrow mobile screens.
- Verify that entering 12,50 in de-DE stores 12.50 and that changing the browser
  locale preserves transaction values, monthly totals and budget balances.
- Run the repository's type checks and tests. Exercise signup, settings, quick
  entry, receipt review, bills and overview together against a migrated database.
