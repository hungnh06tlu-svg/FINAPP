# FINAPP — AI Governance & Execution Protocol

**Document ID:** `AI_GOVERNANCE.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `MANDATORY GOVERNANCE PROTOCOL`

---

## 1. Mandatory Pre-Task Protocol

Before starting ANY task (`P00-008`, `P01-*` through `P07-*`), the executing engineer or AI agent MUST perform all 6 steps in order:

1. Read `/PROJECT_STATE/MASTER_STATE.md`.
2. Read `/PROJECT_STATE/CURRENT_TASK.md`.
3. Read relevant architecture (`ARCHITECTURE.md`, `ARCHITECTURE_DECISION_LOG.md`) and financial/storage rules (`FINANCIAL_RULES.md`, `DATA_STORAGE_CONTRACT.md`, `DRIVE_SYNC_RULES.md`).
4. Inspect the actual workspace repository (`git status`, directory tree, existing files) and `GitHub/main` when accessible.
5. Compare documentation, current implementation, and executable evidence (`EVIDENCE_INDEX.md`).
6. Confirm exact task scope, out-of-scope boundaries, and verifiable acceptance criteria before modifying files.

---

## 2. Mandatory During-Task Rules

- **Strict Scope Adherence:** Implement ONLY what is authorized in `CURRENT_TASK.md`.
- **No Silent Architecture Drift:** Never introduce cross-layer shortcuts (e.g., UI calling Drive API or computing authoritative balances) without an approved ADR update.
- **Financial Rule Lock:** Never alter `FINANCIAL_RULES.md` (safe integers, VND default, `CONFIRMED`-only balance impact, void/reversal) without explicit owner approval.
- **Space Isolation Lock:** Never bypass `spaceId` scoping in queries, transfers, reports, or imports.
- **Cost Governance Lock:** Never add paid services, Cloud SQL, Firestore, Firebase Auth, Firebase RTDB, or permanent backend servers without explicit approval.
- **Out-of-Scope Recording:** When bugs, technical debt, or discrepancies outside the active task are discovered, record them in `MASTER_STATE.md` / `TASK_REGISTRY.md` without silently implementing unrequested changes.

---

## 3. Mandatory Post-Task Reporting Format

After every task, deliver a structured report containing all **10 required sections**:

1. **Scope:** Task ID, goal, and explicit exclusions.
2. **Audit:** What was inspected (workspace, docs, git/GitHub state) and discrepancies found.
3. **Implementation:** Concrete deliverables produced (or why code was untouched).
4. **Tests:** Exact test commands run and pass/fail outputs (or N/A if documentation-only).
5. **Regression:** Verification that prior invariants, builds, or unaffected files remain intact.
6. **Final Status:** Strictly one of `COMPLETE`, `PARTIAL`, `BLOCKED`, or `NOT STARTED`.
7. **Changed Files:** Exhaustive list of created/modified/deleted files.
8. **Evidence:** Verifiable command outputs, file checks, or test logs mapped into `EVIDENCE_INDEX.md`.
9. **Unresolved Findings:** Open risks, missing remotes, blockers, or deferred items.
10. **Next Task:** Exact next task ID and prerequisites.

---

## 4. Truth & Evidence Standard

- **No task may be marked `COMPLETE` without verifiable evidence.**
- Never claim `GitHub/main` synchronization, clean working tree, or passing test suites without directly executing and reporting the verification command in the current session.
- Never alter `P00-008` or `P00` to `COMPLETE` until all `P00-008` audit items pass with concrete evidence.
