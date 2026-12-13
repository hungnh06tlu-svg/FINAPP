# FINAPP — Backup, Restore, Export & Recovery Rules

**Document ID:** `DRIVE_BACKUP_RESTORE.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED BACKUP & RECOVERY CONTRACT`

---

## 1. Two-Pillar Backup Strategy

FINAPP protects owner data with two distinct, complementary backup mechanisms:

### Pillar A: Google Drive `AppDataFolder` Snapshots
- Stored inside the user's hidden `AppDataFolder` (`backup_<spaceId>_<timestamp>.json` or `backup_full_<timestamp>.json`).
- Created:
  - Manually on user request (*Create Backup Snapshot*).
  - Automatically in memory / Drive **before** executing any destructive restore or schema migration overwrite.
- Bounded retention policy (e.g., retain latest N snapshots per Space / full backup to respect Drive storage hygiene, never deleting the sole snapshot silently during failure).

### Pillar B: Portable Local Export (Independent of `AppDataFolder`)
- **Mandatory Requirement:** Export and import MUST work **completely independently of Google Drive `AppDataFolder`**.
- Produces a self-contained, human-readable, checksum-verified JSON file (`finapp-export-<scope>-<date>.json`) saved to the user's device.
- Contains:
  - `schemaVersion`
  - `exportType`: `'SINGLE_SPACE' | 'FULL_BACKUP'`
  - `exportedAt` (ISO-8601 UTC)
  - `spaces`: Space metadata, accounts, categories, transactions
  - `integritySummary`: record counts and deterministic checksum / hash of payload
- Zero dependency on Drive `fileId`s or Google internal metadata so an export created on Account A or before an `AppDataFolder` purge can cleanly restore into a fresh `AppDataFolder`.

---

## 2. Restore & Import Validation Pipeline

Every restore (from Drive snapshot) and import (from local JSON file) MUST pass through the exact same **Domain & Application validation pipeline** before touching live data:

1. **Parse & Structural Validation:** Confirm valid JSON, expected payload structure, and supported `schemaVersion`.
2. **Schema Migration (if older):** Apply pure deterministic migrations (`v1 -> ... -> CURRENT`) in memory without mutating persisted files yet.
3. **Domain & Financial Invariant Verification:**
   - Verify all monetary fields (`openingBalance`, `amount`) satisfy `Number.isSafeInteger` and sign constraints.
   - Verify every record's `spaceId` matches its containing Space (**Space Isolation check**).
   - Verify referential integrity (`accountId`, `fromAccountId`, `toAccountId`, `categoryId`) within the same Space.
   - Verify no cross-Space transfers and no invalid status values.
4. **Dry-Run Preview DTO:** Present exact counts (`spaces`, `accounts`, `categories`, `transactions`, target Space currency, date range) to Presentation before final confirmation.
5. **Pre-Restore Safety Snapshot:** Before overwriting an existing live Space (or full `AppDataFolder`), save a pre-restore backup snapshot if live data exists.
6. **Commit & Reconcile:** Write via Serialized Write Queue and recompute authoritative balances exclusively through Domain Core.

---

## 3. Recovery Scenarios

| Scenario | Recovery Procedure |
|---|---|
| **Accidental `AppDataFolder` deletion in Google Account settings** | User signs in, opens *Backup & Restore → Import Local Backup*, selects their portable JSON export file, validates preview, and restores Spaces into fresh `AppDataFolder` files. |
| **Partial write / stale `manifest.json`** | Infrastructure scans `AppDataFolder` for `space_*.json` files, repairs missing `manifest.json` index entries in memory, and lets Application confirm recovery. |
| **Corrupted backup / tampered JSON** | Validation pipeline rejects payload before any mutation and surfaces exact line/field diagnostic via Application error DTO; live ledger remains untouched. |
| **Drive quota or network outage during restore** | Safety snapshot remains intact; write queue aborts cleanly with retryable error state without leaving half-imported Spaces marked active. |
