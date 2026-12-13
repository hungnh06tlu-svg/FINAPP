# FINAPP — Detailed Workstream Plan

**Document ID:** `DETAILED_PLAN.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED DETAILED PLAN`

---

## Workstream Separation Rule

Execution across `P01`–`P07` strictly separates **Core / Infrastructure** from **UI / Presentation** so Domain truth and persistence contracts are tested and stabilized before or independently of Presentation screens.

- **Workstream A — Core, Application & Infrastructure (`Domain + Application + Infra`)**
- **Workstream B — Presentation (`UI / UX via Application API Contract`)**
- **Workstream C — Governance, QA & Verification**

---

## P00 — Foundation (`IN PROGRESS`)
- `P00-DOC-001` *(Governance)*: Consolidate all 17 `/PROJECT_STATE/` docs, align product/architecture/financial rules, record mandatory `ADR-013`..`ADR-017`, prepare `P00-008`.
- `P00-008` *(Governance — NOT STARTED)*: Audit all 13 foundation dimensions, verify workspace/GitHub/main reconciliation plan, approve entry to `P01`.

---

## P01 — Project and Storage Foundation (`NOT STARTED`)
*Prerequisite: `P00-008` COMPLETE and owner approval to initialize FINAPP codebase.*

### Workstream A (Core / Application / Infrastructure)
1. **P01-001 — Repository Foundation:** Clean TypeScript + strict layer directories (`domain/`, `application/`, `infrastructure/`, `presentation/`, `app/`), boundary lint rules, test runner setup, Git initialization & remote alignment.
2. **P01-002 — Domain & Application Contracts:** Base IDs (`SpaceId`, `AccountId`, `TransactionId`), `SafeMoneyInt`, `SpaceType`, `ApplicationAPI` interface & initial DTO contracts, `StoragePort` & `AuthPort` interfaces.
3. **P01-003 — Google Identity Services (GIS) Auth:** Separate Sign-In flow and Drive OAuth (`drive.appdata`) token client, explicit signed-in vs Drive-authorized account identity verification (`sub`/`email` cross-check).
4. **P01-004 — AppDataFolder & Drive Client:** Drive REST v3 adapter scoped to `appDataFolder`, `files.list`/`get`/`create`/`update`, quota-aware exponential backoff + jitter for `429`/`5xx`.
5. **P01-005 — Manifest & Per-Space Files:** Implementation of `manifest.json` + `space_<spaceId>.json` schemas, `schemaVersion: 1`, forward migration harness, Space isolation validation on load/save.
6. **P01-006 — Drive Repository, Write Queue & Conflict Detection:** Single serialized write queue, remote `headRevisionId`/`modifiedTime`/internal `revision` pre-write checks, `clientMutationId` duplicate prevention on ambiguous retries, optional non-authoritative IndexedDB cache port.
7. **P01-007 — Backup & Restore Foundation Design/Interfaces:** AppDataFolder snapshot file naming (`backup_*.json`) and portable local JSON export/import schema & validation contracts independent of `AppDataFolder`.

### Workstream B (Minimal Bootstrap Shell Only)
8. **P01-008 — Minimal Auth & Sync Status Shell:** Thin UI entry shell consuming Application auth/sync DTOs solely to verify real GIS sign-in, Drive consent, and account mismatch feedback end-to-end.

---

## P02 — Financial Core (`NOT STARTED` — Core Priority, UI-Independent)
1. **P02-001 — Safe Money & VND Model:** `SafeMoneyInt` assertions, overflow checks, currency guard (`VND`, single currency per Space).
2. **P02-002 — Transaction State Machine:** `INCOME`, `EXPENSE`, `TRANSFER`; `DRAFT -> CONFIRMED -> VOIDED`; immutable history & reversal link validation.
3. **P02-003 — Authoritative Balance Engine:** Pure calculation `Opening Balance + Confirmed Income - Confirmed Expense + Transfer In - Transfer Out`; opening balance excluded from income; draft/voided excluded from balances.
4. **P02-004 — Core Financial Unit Test Suite:** Comprehensive pure tests proving all invariants without any UI or Drive runtime.

---

## P03 — Accounts and Transfers (`NOT STARTED` — Core Priority, UI-Independent)
1. **P03-001 — Space & Account Use Cases:** Create/rename Spaces (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`), create/archive Accounts, set Opening Balance (non-income).
2. **P03-002 — Category & Transaction Use Cases:** Space-scoped categories, draft creation, confirmation, voiding/reversal, same-Space `TRANSFER` enforcement (`fromSpace === toSpace === txSpace`, non-income/non-expense).
3. **P03-003 — Space-Scoped History & Filter Queries:** Application query services supporting date, type, status, account, category, and note filters strictly scoped to active `spaceId`.
4. **P03-004 — Application Integration Tests:** Full use-case tests with mock `DriveRepository` verifying Space isolation, `clientMutationId` idempotency, and zero cross-Space leakage.

---

## P04 — UI Foundation and Transaction UX (`NOT STARTED` — Presentation via Application API)
1. **P04-001 — Presentation Shell & Design System:** App navigation, theme, Space Switcher (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`), GIS sign-in & Drive status banners strictly through Application DTOs.
2. **P04-002 — Accounts & Categories Views:** Account list, opening balance setup, archive toggles, category manager via Application commands.
3. **P04-003 — Transaction Forms & History UX:** Create/edit `DRAFT`, confirm to `CONFIRMED`, void/reverse transactions, same-Space transfer picker, Space-scoped filter bar.
4. **P04-004 — UI Contract Isolation Verification:** Mock-API tests proving Presentation contains zero Drive calls and zero balance math.

---

## P05 — Dashboard and Reports (`NOT STARTED` — Presentation via Application API)
1. **P05-001 — Application Report Use Cases:** Pure Application/Domain aggregations per Space (account balances, period income/expense/net cash flow, category breakdown — excluding transfers & opening balances from income/expense).
2. **P05-002 — Dashboard & Charts Presentation:** Responsive cards, period selector, cash-flow visuals rendering strictly pre-computed Application Report DTOs.

---

## P06 — Data Security, Backup and Recovery (`NOT STARTED`)
1. **P06-001 — Drive Backup Snapshot Flow:** Create/list/restore AppDataFolder backups with pre-restore safety snapshot.
2. **P06-002 — Portable Local JSON Export & Import:** Download/upload self-contained JSON backups independent of `AppDataFolder`, dry-run preview modal, strict Space & financial validation before commit.
3. **P06-003 — Conflict Resolution & Account Mismatch UX:** User-facing recovery flows when Drive remote revision diverges or Drive account differs from signed-in account.

---

## P07 — Regression, Audit and Release (`NOT STARTED`)
1. **P07-001 — End-to-End & UI-Replacement Audit:** Full regression suite across Domain, Application, Infra, and Presentation; verify zero Domain/Storage coupling to UI.
2. **P07-002 — Cost, Security & Quota Audit:** Verify zero forbidden backends (Firebase/Cloud SQL), strict `drive.appdata` scope, safe integer handling, and resilience under simulated 429/network drops.
3. **P07-003 — Release Readiness:** Production build verification, `GitHub/main` sync check, and release sign-off.
