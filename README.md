# FINAPP — Project Documentation Entry Point

> **Governance Status:** `P00 — Foundation` (`IN PROGRESS`) · `P00-DOC-001` executed (`DOCUMENTATION ONLY`) · `P00-008` (`NOT STARTED`) · `P01` (`NOT STARTED`).

**FINAPP** is a single-owner, multi-Space financial management web application focused on **income, expenses, cash flow, accounts, same-Space transfers, and Space-scoped reports**, built on a strict four-layer UI-independent Clean Architecture backed by **Google Identity Services** and the user's private Google Drive `AppDataFolder`.

---

## Foundation Governance & Architecture Documents (`/PROJECT_STATE/`)

| Category | Documents |
|---|---|
| **Product & Scope** | [PROJECT_CHARTER.md](./PROJECT_STATE/PROJECT_CHARTER.md) · [PRODUCT_BLUEPRINT.md](./PROJECT_STATE/PRODUCT_BLUEPRINT.md) |
| **Architecture & Decisions** | [ARCHITECTURE.md](./PROJECT_STATE/ARCHITECTURE.md) · [ARCHITECTURE_DECISION_LOG.md](./PROJECT_STATE/ARCHITECTURE_DECISION_LOG.md) *(includes mandatory UI-independence `ADR-013`–`ADR-017`)* |
| **Financial & Storage Rules** | [FINANCIAL_RULES.md](./PROJECT_STATE/FINANCIAL_RULES.md) · [DATA_STORAGE_CONTRACT.md](./PROJECT_STATE/DATA_STORAGE_CONTRACT.md) · [DRIVE_SYNC_RULES.md](./PROJECT_STATE/DRIVE_SYNC_RULES.md) · [DRIVE_BACKUP_RESTORE.md](./PROJECT_STATE/DRIVE_BACKUP_RESTORE.md) |
| **Engineering & AI Governance** | [CODING_STANDARDS.md](./PROJECT_STATE/CODING_STANDARDS.md) · [AI_GOVERNANCE.md](./PROJECT_STATE/AI_GOVERNANCE.md) |
| **Planning & Execution State** | [MASTER_ROADMAP.md](./PROJECT_STATE/MASTER_ROADMAP.md) · [DETAILED_PLAN.md](./PROJECT_STATE/DETAILED_PLAN.md) · [TASK_REGISTRY.md](./PROJECT_STATE/TASK_REGISTRY.md) · [CURRENT_TASK.md](./PROJECT_STATE/CURRENT_TASK.md) · [MASTER_STATE.md](./PROJECT_STATE/MASTER_STATE.md) · [EVIDENCE_INDEX.md](./PROJECT_STATE/EVIDENCE_INDEX.md) · [CHANGELOG.md](./PROJECT_STATE/CHANGELOG.md) |

---

## Current Workspace Notice (Factual Audit State)

- FINAPP application implementation (`P01`–`P07`) has **not started**.
- The current workspace retains the untouched pre-existing prototype files (`GlyphChain` in `src/`, `package.json`, `metadata.json`, `index.html`, `tsconfig.json`), and no `.git` repository or `GitHub/main` remote is currently configured in this workspace.
- Next scheduled gate: **`P00-008 — FOUNDATION AUDIT & APPROVAL`** (see [CURRENT_TASK.md](./PROJECT_STATE/CURRENT_TASK.md)).
