# FINAPP — Data & Storage Contract

**Document ID:** `DATA_STORAGE_CONTRACT.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED STORAGE CONTRACT`

---

## 1. Authorized & Excluded Persistence Technologies

### Approved Primary Storage
- **Provider:** Google Drive REST API v3
- **Scope:** `https://www.googleapis.com/auth/drive.appdata`
- **Location:** User's hidden Google Drive `AppDataFolder` (`spaces: 'appDataFolder'`)

### Approved Secondary / Optional Storage
- **Portable User Exports:** Local JSON files downloaded/uploaded explicitly by the owner, independent of `AppDataFolder`.
- **Optional Local Cache:** Browser `IndexedDB` strictly as a **non-authoritative cache** for performance; Drive remains the sole remote source of truth.

### Strictly Excluded Infrastructure
- Cloud SQL (PostgreSQL / MySQL)
- Cloud Firestore
- Firebase Authentication
- Firebase Realtime Database
- Permanent backend server for MVP
- Any unapproved paid database or hosting service

---

## 2. File Storage Model (Not a Relational Database)

Google Drive `AppDataFolder` is **file/object storage**, NOT a relational database. Implementation and documentation MUST **never** claim or assume:
- SQL ACID transactions
- Strong Compare-And-Swap (CAS) across arbitrary JSON payloads
- Atomic multi-file updates across `manifest.json` and `space_<id>.json`

Instead, persistence uses isolated JSON documents per owner:

| File Name Pattern | Purpose | Location |
|---|---|---|
| `manifest.json` | Owner identity binding (`ownerSub`), global `schemaVersion`, list of active/archived Spaces, corresponding Drive `fileId` pointers, `lastSyncedAt`, backup index metadata. | `AppDataFolder` |
| `space_<spaceId>.json` | Primary authoritative ledger for one Space: `schemaVersion`, `revision` (monotonic integer), `space` metadata, `accounts[]`, `categories[]`, `transactions[]`, `updatedAt`, `lastMutationId`. | `AppDataFolder` |
| `backup_<spaceId>_<utcTimestamp>.json` | Immutable point-in-time backup snapshot of a Space. | `AppDataFolder` |
| `backup_full_<utcTimestamp>.json` | Full owner snapshot (manifest + all Spaces) for holistic Drive recovery. | `AppDataFolder` |
| `finapp-export-<date>.json` | Portable user-saved export independent of `AppDataFolder`. | User local filesystem |

---

## 3. Logical Schema Contracts

### 3.1 `manifest.json` (Schema v1)
- `schemaVersion: number` (current target: `1`)
- `ownerSub: string` (Google stable user ID)
- `ownerEmailHint: string`
- `revision: number`
- `spaces: Array<{ spaceId, type: 'PERSONAL' | 'FAMILY' | 'BUSINESS' | 'OTHER', name, currency: 'VND', fileName, driveFileId?: string, revision: number, archived: boolean }>`
- `updatedAt: string` (ISO-8601 UTC)

### 3.2 `space_<spaceId>.json` (Schema v1)
- `schemaVersion: number` (current target: `1`)
- `spaceId: string`
- `spaceType: 'PERSONAL' | 'FAMILY' | 'BUSINESS' | 'OTHER'`
- `name: string`
- `currency: 'VND'`
- `revision: number`
- `lastMutationId?: string`
- `accounts: AccountRecord[]` (`id`, `spaceId`, `name`, `openingBalance` integer, `archived`, `createdAt`, `updatedAt`)
- `categories: CategoryRecord[]` (`id`, `spaceId`, `name`, `kind: 'INCOME' | 'EXPENSE'`, `archived`)
- `transactions: TransactionRecord[]` (`id`, `spaceId`, `type`, `status`, `amount` positive integer, `accountId?`, `fromAccountId?`, `toAccountId?`, `categoryId?`, `occurredAt`, `note`, `reversalOfTransactionId?`, `createdAt`, `updatedAt`)
- `updatedAt: string`

---

## 4. Schema Versioning Contract

1. Every persisted file (`manifest.json`, `space_<id>.json`, backups, local exports) MUST include integer `schemaVersion`.
2. **Older Schema (`file.schemaVersion < CURRENT_SCHEMA_VERSION`):** Run deterministic pure migration functions step-by-step (`v1 -> v2 -> ...`) in memory, validate Domain invariants, and write back only upon user/session migration commit (creating a pre-migration backup snapshot first).
3. **Newer Unknown Schema (`file.schemaVersion > CURRENT_SCHEMA_VERSION`):** Reject write and display an explicit read-only / upgrade-required warning to prevent an older client version from stripping or corrupting newer fields.

---

## 5. AppDataFolder Visibility & Deletion Risks

- **Hidden from Normal Drive UI:** Files in `AppDataFolder` are invisible in the user's regular Google Drive folder tree.
- **Account-Level Purge Risk:** Users can delete all app data for FINAPP inside *Google Account → Security / Third-party apps → Remove access / Delete hidden app data*. If that occurs and no local export exists, Drive data is permanently gone.
- **Mitigation:** Always support **portable JSON Export/Import completely independent of `AppDataFolder`** and prominently encourage periodic local backups.

---

## 6. Optional IndexedDB Cache Boundary

- IndexedDB MAY store cached copies of `manifest` and `space_<id>` keyed by `ownerSub + spaceId` along with `cachedRevision` and `driveModifiedTime`.
- On every authenticated session start, Drive `AppDataFolder` metadata is checked; IndexedDB is strictly subordinate to Drive and MUST be purged on Sign-Out or Google account mismatch.
