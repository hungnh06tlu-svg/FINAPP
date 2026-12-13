# FINAPP — Master Task Registry

**Document ID:** `TASK_REGISTRY.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `ACTIVE TRACKER`

---

## P00 — Foundation Tasks

| Task ID | Title | Workstream | Dependencies | Status | Notes |
|---|---|---|---|---|---|
| `P00-DOC-001` | Foundation Documentation Consolidation | Governance | None | `COMPLETE (Local Docs Created; GitHub/main Unverified)` | Created all 17 `/PROJECT_STATE/` docs + `README.md`; zero app code modified; prepared `P00-008`. |
| `P00-008` | Foundation Audit & Approval | Governance | `P00-DOC-001` | `NOT STARTED` | Prepared with 13-point audit checklist, acceptance criteria, and evidence requirements. Do NOT mark complete until audited. |

---

## P01 — Project and Storage Foundation Tasks (`NOT STARTED`)

| Task ID | Title | Workstream | Dependencies | Status |
|---|---|---|---|---|
| `P01-001` | Repository Foundation & Boundary Lint Rules | Core/Infra | `P00-008` | `NOT STARTED` |
| `P01-002` | Domain & Application Contracts / Ports | Core/App | `P01-001` | `NOT STARTED` |
| `P01-003` | Google Identity Services (GIS) Auth & Identity Match | Infra | `P01-002` | `NOT STARTED` |
| `P01-004` | Google Drive `AppDataFolder` REST Client & Quota Backoff | Infra | `P01-003` | `NOT STARTED` |
| `P01-005` | Manifest & Per-Space File Persistence + Schema Versioning | Infra | `P01-002`, `P01-004` | `NOT STARTED` |
| `P01-006` | Serialized Write Queue, Conflict Detection & Optional IDB Cache | Infra | `P01-005` | `NOT STARTED` |
| `P01-007` | Backup Snapshot & Independent Portable Export Design | Infra/App | `P01-005` | `NOT STARTED` |
| `P01-008` | Minimal Auth & Sync Status Shell | UI | `P01-003`, `P01-006` | `NOT STARTED` |

---

## P02 — Financial Core Tasks (`NOT STARTED`)

| Task ID | Title | Workstream | Dependencies | Status |
|---|---|---|---|---|
| `P02-001` | Safe Integer Money & Single-Currency VND Model | Core | `P01-002` | `NOT STARTED` |
| `P02-002` | Transaction Lifecycle (`DRAFT`, `CONFIRMED`, `VOIDED`) & Reversal | Core | `P02-001` | `NOT STARTED` |
| `P02-003` | Authoritative Balance & Non-Income Opening Balance Engine | Core | `P02-002` | `NOT STARTED` |
| `P02-004` | Pure Financial Core Unit Test Suite | Core/QA | `P02-003` | `NOT STARTED` |

---

## P03 — Accounts and Transfers Tasks (`NOT STARTED`)

| Task ID | Title | Workstream | Dependencies | Status |
|---|---|---|---|---|
| `P03-001` | Space & Account Use Cases (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`) | App/Core | `P01-006`, `P02-003` | `NOT STARTED` |
| `P03-002` | Categories, Same-Space Transfers & Referential Integrity | App/Core | `P03-001` | `NOT STARTED` |
| `P03-003` | Space-Scoped Transaction History & Filter Queries | App/Core | `P03-002` | `NOT STARTED` |
| `P03-004` | Application Integration & Space Isolation Test Suite | App/QA | `P03-003` | `NOT STARTED` |

---

## P04 — UI Foundation and Transaction UX Tasks (`NOT STARTED`)

| Task ID | Title | Workstream | Dependencies | Status |
|---|---|---|---|---|
| `P04-001` | Presentation App Shell, Navigation & Space Switcher | UI | `P01-008`, `P03-001` | `NOT STARTED` |
| `P04-002` | Accounts & Categories Management Views | UI | `P04-001`, `P03-002` | `NOT STARTED` |
| `P04-003` | Income, Expense, Same-Space Transfer Forms & History Filters | UI | `P04-002`, `P03-003` | `NOT STARTED` |
| `P04-004` | UI-Core Independence & Mock-Contract Test Verification | UI/QA | `P04-003` | `NOT STARTED` |

---

## P05 — Dashboard and Reports Tasks (`NOT STARTED`)

| Task ID | Title | Workstream | Dependencies | Status |
|---|---|---|---|---|
| `P05-001` | Space-Scoped Dashboard & Cash-Flow Report DTO Use Cases | App/Core | `P03-004` | `NOT STARTED` |
| `P05-002` | Dashboard & Financial Report Presentation Views | UI | `P04-001`, `P05-001` | `NOT STARTED` |

---

## P06 — Data Security, Backup and Recovery Tasks (`NOT STARTED`)

| Task ID | Title | Workstream | Dependencies | Status |
|---|---|---|---|---|
| `P06-001` | AppDataFolder Snapshot Backup & Restore Flow | Infra/App/UI | `P01-007`, `P04-003` | `NOT STARTED` |
| `P06-002` | Portable Local JSON Export & Import (Independent of AppDataFolder) | App/UI | `P06-001` | `NOT STARTED` |
| `P06-003` | Sync Conflict Resolution & Account Mismatch Recovery UX | Infra/UI | `P01-006`, `P06-001` | `NOT STARTED` |

---

## P07 — Regression, Audit and Release Tasks (`NOT STARTED`)

| Task ID | Title | Workstream | Dependencies | Status |
|---|---|---|---|---|
| `P07-001` | Full Cross-Layer Regression & UI-Replaceability Verification | QA | `P05-002`, `P06-003` | `NOT STARTED` |
| `P07-002` | Security, Cost Governance & Drive Resilience Audit | QA/Governance | `P07-001` | `NOT STARTED` |
| `P07-003` | Production Build Verification & Release Sign-Off | Governance | `P07-002` | `NOT STARTED` |
