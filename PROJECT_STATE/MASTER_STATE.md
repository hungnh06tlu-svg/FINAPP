# FINAPP — Master Project State

**Document ID:** `MASTER_STATE.md`  
**Updated By:** `P00-DOC-001`  
**Phase:** `P00 — Foundation` (`IN PROGRESS`)  
**P00-008 Status:** `NOT STARTED`  
**P01 Status:** `NOT STARTED`

---

## 1. Current Phase & Milestone Snapshot

| Area | Status | Details |
|---|---|---|
| `P00` — Foundation | `IN PROGRESS` | `P00-DOC-001` executed locally; `P00-008` prepared and awaiting audit & approval. |
| `P01` — Project & Storage Foundation | `NOT STARTED` | Blocked until `P00-008` passes and workspace/Git reconciliation is approved. |
| `P02` – `P07` | `NOT STARTED` | Sequenced behind `P01`. |
| `GitHub/main` Sync | `UNVERIFIED / NOT CONFIGURED` | Workspace is not a Git repository (`fatal: not a git repository`); no remote configured. |

---

## 2. Actual Workspace Findings (Inspected During P00-DOC-001)

- **Workspace Application Files:** Existing root and `src/` files currently implement **GlyphChain** (`metadata.json`, `index.html`, `package.json` with `xrblocks`/`three`/`@pmndrs/uikit`, `src/game/*`, `src/scene/*`, `src/ui/GameShell.ts`, `src/audio/SoundFX.ts`).
- **Untouched Guarantee:** Per `P00-DOC-001` strict documentation-only authorization, zero application code, dependency, or configuration files were modified.
- **Pre-existing `/PROJECT_STATE/` & `README`:** Neither existed prior to `P00-DOC-001`; all 17 `/PROJECT_STATE/` documents plus `/README.md` were created fresh from the approved specification.

---

## 3. Approved Baseline Summary

- **Product:** Single-owner multi-Space (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`) financial ledger, default `VND`, 1 currency/Space, safe integer arithmetic, `CONFIRMED`-only balance calculation, same-Space transfers, void/reversal history.
- **Architecture:** Strict 4-layer Clean Architecture (`Presentation` -> `Application` -> `Domain Core` <- `Infrastructure`), enforced by `ADR-013`–`ADR-017` for total UI independence.
- **Auth & Storage:** GIS Sign-In + separate Drive OAuth (`drive.appdata`) with account matching check; per-Space JSON files (`manifest.json` + `space_<id>.json` + backups) in `AppDataFolder`; serialized write queue, optimistic conflict detection, safe retry, and portable local JSON export independent of `AppDataFolder`; optional IndexedDB cache only.
- **Forbidden Technologies:** Cloud SQL, Firestore, Firebase Auth, Firebase RTDB, permanent backend server, and unapproved paid services.

---

## 4. Open Conflicts, Risks & Blockers

1. **Workspace Code Conflict (`HIGH`):** Current `src/` and `package.json` belong to `GlyphChain` rather than FINAPP. Must be explicitly resolved/archived or replaced during `P01-001` after `P00-008` approval.
2. **No Git / GitHub Remote (`HIGH`):** `.git` does not exist locally and `GitHub/main` cannot be inspected or synchronized until initialized/linked.
3. **Google Cloud OAuth Client ID (`MEDIUM`):** P01 GIS Sign-In and Drive `drive.appdata` integration will require configuring an OAuth 2.0 Web Client ID for the preview/production origins (no server client secret needed for client-side GIS).
4. **AppDataFolder Deletion Risk (`MEDIUM`):** Mitigated architecturally via mandatory local JSON export/import independent of `AppDataFolder` (`DRIVE_BACKUP_RESTORE.md`).
