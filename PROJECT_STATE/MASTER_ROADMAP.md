# FINAPP — Master Roadmap

**Document ID:** `MASTER_ROADMAP.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED ROADMAP BASELINE`

---

## Phase Overview

| Phase | Title | Core Focus | Current Status |
|---|---|---|---|
| **P00** | **Foundation** | Product baseline, clean architecture, ADRs, financial rules, Drive storage/sync/backup contracts, AI governance, `P00-008` audit & approval. | `IN PROGRESS` (`P00-DOC-001` executed; `P00-008` `NOT STARTED`) |
| **P01** | **Project and Storage Foundation** | Repo foundation, GIS sign-in, Drive OAuth (`drive.appdata`), AppDataFolder, manifest & per-Space files, schema versioning, Domain & Application contracts, DriveRepository, write queue & conflict detection, Space isolation, backup/restore design. | `NOT STARTED` |
| **P02** | **Financial Core** | Pure Domain Core: Money safe-int model, `Space`, `Account`, `Category`, `Transaction`, balance calculation, draft/confirmed/voided lifecycle, reversal, full pure unit-test suite (zero UI dependency). | `NOT STARTED` |
| **P03** | **Accounts and Transfers** | Account management use cases, opening balance rules, same-Space `TRANSFER` engine, Space referential integrity, filtering & history queries, full Application/Core integration tests (independent of UI). | `NOT STARTED` |
| **P04** | **UI Foundation and Transaction UX** | Replaceable Presentation layer consuming stable Application API: Google Sign-In/Drive consent UX, Space switcher, Accounts views, Income/Expense/Transfer forms, Transaction history & filters. | `NOT STARTED` |
| **P05** | **Dashboard and Reports** | Space-scoped Dashboard & Reports consuming Application report DTOs: account balance cards, confirmed cash flow, category breakdowns, period filters, zero UI financial math. | `NOT STARTED` |
| **P06** | **Data Security, Backup and Recovery** | AppDataFolder backup snapshots, portable local JSON export/import independent of AppDataFolder, dry-run validation preview, conflict resolution UX, account mismatch hardening, optional IndexedDB cache polish. | `NOT STARTED` |
| **P07** | **Regression, Audit and Release** | End-to-end regression suite, UI-swap / UI-independence audit, Drive quota & failure resilience tests, security & cost audit, production build & release checklist. | `NOT STARTED` |

---

## Phase Gate Dependencies

1. **Gate P00 → P01:** Requires `P00-008` (`FOUNDATION AUDIT & APPROVAL`) to reach `COMPLETE`, workspace reconciliation decision (initializing FINAPP cleanly over/apart from existing `GlyphChain` files), and verified Git repository setup.
2. **Gate P01 → P02/P03:** Requires verified GIS + Drive `AppDataFolder` repository contracts and manifest/per-Space serialization working under contract tests.
3. **Gate P02/P03 → P04/P05:** Requires Core financial rules, balance engine, transfer rules, and Space isolation verified via automated Core/Application tests **before** Presentation implementation relies on them.
4. **Gate P06 → P07:** Requires verified offline/portable export-restore recovery independent of `AppDataFolder`.
