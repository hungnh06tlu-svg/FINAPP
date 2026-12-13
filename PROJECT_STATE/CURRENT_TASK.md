# FINAPP — Current Task & Next Gate Specification

**Document ID:** `CURRENT_TASK.md`  
**Last Executed Task:** `P00-DOC-001 — Foundation Documentation Consolidation`  
**Next Pending Task:** `P00-008 — FOUNDATION AUDIT & APPROVAL` (`NOT STARTED`)  
**Phase:** `P00 — Foundation`

---

## 1. Latest Completed Governance Step (`P00-DOC-001`)

- Consolidated all 17 governance documents inside `/PROJECT_STATE/` plus `/README.md`.
- Left existing workspace source files (`src/*`, `package.json`, `metadata.json`, `index.html`, `tsconfig.json`) **100% untouched**.
- Recorded pre-existing workspace conflicts (`GlyphChain` source code present, `.git` and `GitHub/main` absent/unverified) transparently without fabricating synchronization.

---

## 2. Next Task Prepared: `P00-008 — FOUNDATION AUDIT & APPROVAL`

**Status:** `NOT STARTED` *(Prepared during `P00-DOC-001`; must NOT be marked complete until independently audited with verifiable evidence).*

### 2.1 Audit Scope (13 Mandatory Dimensions)
`P00-008` MUST audit and verify consistency across all documentation and workspace evidence for:
1. **Product Consistency:** `PROJECT_CHARTER.md` and `PRODUCT_BLUEPRINT.md` align on single-owner multi-Space model (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`), MVP inclusions, and strict MVP exclusions.
2. **Layered Architecture:** `ARCHITECTURE.md` cleanly defines Presentation, Application, Domain Core, and Infrastructure with exact dependency direction rules.
3. **UI / Core Independence:** `ARCHITECTURE_DECISION_LOG.md` includes `ADR-013` through `ADR-017` with Context, Decision, Rationale, Consequences, and Status, and all layers honor UI replaceability without changing Financial Rules or Storage Schema.
4. **Financial Rules:** `FINANCIAL_RULES.md` enforces safe integer math, default `VND`, 1 currency/Space, `INCOME`/`EXPENSE`/`TRANSFER`, `DRAFT`/`CONFIRMED`/`VOIDED`, `CONFIRMED`-only balance impact, non-income opening balance, exact balance formula, intra-Space non-income transfers, and void/reversal history preservation.
5. **Drive Storage Contract:** `DATA_STORAGE_CONTRACT.md` specifies `drive.appdata` (`AppDataFolder`), `manifest.json` + `space_<id>.json` + backups, schema versioning, non-authoritative IndexedDB cache, explicit exclusion of Cloud SQL/Firestore/Firebase/permanent backend, and explicit disclaimers against SQL transactions/CAS/atomic multi-file commits.
6. **Authentication & Authorization:** `DRIVE_SYNC_RULES.md` enforces separated GIS Sign-In and Drive OAuth flows plus mandatory signed-in vs Drive-authorized account matching, quota/backoff, serialized write queue, conflict detection, and idempotent retry.
7. **Space Isolation:** Space scoping (`spaceId`) is enforced identically across Product, Financial Rules, Storage Contract, Sync Rules, Coding Standards, and Roadmap.
8. **Cost Governance:** Zero unapproved paid infrastructure, backend servers, or Firebase/Cloud SQL services anywhere in Foundation docs or planned P01 tasks.
9. **Backup & Restore:** `DRIVE_BACKUP_RESTORE.md` ensures AppDataFolder snapshots AND portable local JSON export/import independent of `AppDataFolder`, with pre-restore validation and safety snapshots.
10. **AI Governance:** `AI_GOVERNANCE.md` enforces pre-task 6-step protocol, during-task locks, post-task 10-section report, and evidence-gated `COMPLETE` status.
11. **Roadmap & Detailed Tasks:** `MASTER_ROADMAP.md`, `DETAILED_PLAN.md`, and `TASK_REGISTRY.md` separate Core and UI workstreams, cover all P01 storage/auth/contract items, prioritize Core/tests in P02–P03, and route P04–P05 UI through Application API.
12. **Repository Documentation:** All 17 `/PROJECT_STATE/` documents and `/README.md` are present, non-duplicative, internally cross-consistent, and free of placeholder contradictions.
13. **GitHub/main Reconciliation:** Verify whether `.git` and `GitHub/main` have been initialized/connected, and reconcile workspace contents (addressing the pre-existing `GlyphChain` prototype code) before unlocking `P01`.

### 2.2 Acceptance Criteria for `P00-008`
- **AC-1:** All 13 audit checklist items evaluated against actual workspace files and documented with concrete pass/fail evidence in `EVIDENCE_INDEX.md`.
- **AC-2:** Explicit resolution decision recorded for the workspace code conflict (`GlyphChain` files vs clean FINAPP `P01` repository initialization) and `GitHub/main` repository setup.
- **AC-3:** Zero contradictions found across the 17 `/PROJECT_STATE/` docs (or any discovered discrepancy fixed and re-verified).
- **AC-4:** Owner/governance sign-off recorded in `MASTER_STATE.md` and `TASK_REGISTRY.md` before `P01-001` begins.

### 2.3 Audit Checklist
- [ ] Verify existence and cross-consistency of all 17 `/PROJECT_STATE/*.md` files + `/README.md`.
- [ ] Verify `ADR-013`..`ADR-017` completeness (Context, Decision, Rationale, Consequences, Status).
- [ ] Verify exact Financial Rules formulas and invariants match across `FINANCIAL_RULES.md`, `PRODUCT_BLUEPRINT.md`, and `CODING_STANDARDS.md`.
- [ ] Verify Drive `AppDataFolder` exclusions (no Cloud SQL, Firestore, Firebase Auth/RTDB, backend server) and file-storage limitations across `DATA_STORAGE_CONTRACT.md` and `DRIVE_SYNC_RULES.md`.
- [ ] Verify GIS Sign-In vs Drive OAuth separation & account-match gate.
- [ ] Verify independent local export/import design in `DRIVE_BACKUP_RESTORE.md`.
- [ ] Verify `P01`–`P07` workstream separation in `MASTER_ROADMAP.md` & `DETAILED_PLAN.md`.
- [ ] Inspect Git repository, branch, working tree, and `GitHub/main` remote state; log concrete reconciliation action required prior to `P01-001`.
- [ ] Confirm zero unauthorized application source code changes occurred during `P00`.

### 2.4 Dependencies & Evidence Requirements
- **Dependencies:** Completion of `P00-DOC-001` documentation baseline; owner decision on repository initialization / `GlyphChain` cleanup vs branch/repo separation; `GitHub/main` access if remote synchronization is desired.
- **Required Evidence to Mark `P00-008` COMPLETE:**
  - Command output listing `/PROJECT_STATE/` files and verifying zero unauthorized changes to application code.
  - Cross-document audit matrix with line/section verification notes.
  - `git status`, `git branch -a`, `git remote -v` (or documented blocker if Git remains uninitialized).
  - Updated `EVIDENCE_INDEX.md`, `MASTER_STATE.md`, `TASK_REGISTRY.md`, and `CHANGELOG.md`.
