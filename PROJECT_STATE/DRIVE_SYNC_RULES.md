# FINAPP — Google Drive Sync, Concurrency & Auth Rules

**Document ID:** `DRIVE_SYNC_RULES.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED SYNC & AUTH SPECIFICATION`

---

## 1. Google Identity Services (GIS) & Drive Authorization Rules

1. **Separated Flows:**
   - **Authentication (Sign-In):** Uses GIS Sign-In to establish verified user identity (`sub`, `email`, name).
   - **Authorization (Drive OAuth):** Uses GIS OAuth2 Token Client requesting strictly `https://www.googleapis.com/auth/drive.appdata`.
   - Obtaining identity MUST NOT implicitly assume Drive authorization already succeeded, and vice versa.
2. **Account Identity Match Gate (Mandatory):**
   - Before performing any `AppDataFolder` read or write, Infrastructure MUST verify that the Google account owning the active Drive access token matches the signed-in Google user (`tokenSub === signedInSub` or verified email match when `sub` is resolved via OAuth userinfo/tokeninfo).
   - If the Drive-authorized account differs from the signed-in account:
     - **Abort** Drive read/write immediately.
     - Clear any pending cache operations for the mismatched session.
     - Surface a clear re-authorization prompt via the Application API.

---

## 2. Google Drive Quota & Rate Limits

- Google Drive REST API enforces per-user and per-GCP-project request-per-second (QPS) and daily quota limits.
- **Rules to respect quota:**
  1. Never run high-frequency polling loops against `AppDataFolder`.
  2. Bundle all changes within a single command/commit into a single `space_<spaceId>.json` upload rather than one Drive write per transaction field change.
  3. On HTTP `429 Too Many Requests`, `403 userRateLimitExceeded` / `rateLimitExceeded`, or transient `5xx` (`500`, `502`, `503`, `504`), apply **exponential backoff with random jitter** (`baseDelay * 2^attempt + jitter`, capped retry budget, e.g., max 3 retries).
  4. Never retry non-transient `400`, `401` (unless explicit single token refresh succeeds and identity re-matches), `403` permission revoked, or `404` missing file without re-resolving state.

---

## 3. Serialized Write Queue

- All Drive mutations (`manifest.json`, `space_<spaceId>.json`, `backup_*.json`) MUST pass through an **in-memory Serialized Write Queue**.
- Only **one** write per Space (and sequential manifest updates when manifest metadata changes) may be in flight at any time in a browser tab.
- Rapid successive user actions coalesce cleanly or execute strictly in FIFO order, preventing intra-tab race conditions.

---

## 4. Conflict Detection (Without Claiming Strong CAS)

Because Google Drive is file storage without strong atomic multi-file transactions or guaranteed compare-and-swap across concurrent clients:

1. **Revision & Metadata Tracking:**
   - Every `space_<spaceId>.json` carries a monotonic integer `revision`.
   - Repository records the last-known remote Drive `fileId`, `headRevisionId` / `md5Checksum`, and `modifiedTime`.
2. **Pre-Write Remote Metadata Check:**
   - Prior to uploading an updated `space_<spaceId>.json` (or when `If-Match` / metadata revision differs), check the remote file's `headRevisionId` / `modifiedTime` via `files.get(fields=id,modifiedTime,headRevisionId,md5Checksum)`.
   - If the remote file changed externally since the client's last clean sync:
     - **Halt the write** (`CONFLICT_DETECTED`).
     - Fetch the latest remote snapshot into memory (preserving local unsaved changes separately).
     - Return a structured conflict DTO through the Application API so the user can choose: *Reload Remote*, *Create Pre-Overwrite Backup & Keep Local*, or *Export Local JSON*.
3. **Multi-File Manifest Consistency:**
   - Because `space_<spaceId>.json` and `manifest.json` cannot update atomically together, always write `space_<spaceId>.json` (or create it) **before** updating `manifest.json` pointers, and treat `AppDataFolder` file discovery (`files.list` in `appDataFolder`) as recovery truth if `manifest.json` lags behind.

---

## 5. Safe Retry & Duplicate Prevention

- Each mutating Application command generates a unique `clientMutationId` (UUID).
- `space_<spaceId>.json` stores `lastMutationId` (and optional bounded recent mutation ID window).
- **Ambiguous Network Failure Recovery:**
  - If an upload fails with a timeout or network disconnect and the client cannot confirm whether Drive persisted the write:
    1. Re-fetch `space_<spaceId>.json` metadata/content from Drive.
    2. If `remote.lastMutationId === pending.clientMutationId`, treat the previous attempt as **succeeded** and reconcile local state without re-applying the financial mutation.
    3. Only re-upload if `lastMutationId` is absent and remote `revision` matches expected `baseRevision`.
- Combined with Domain `clientMutationId` deduplication, retries never double-count an `INCOME`, `EXPENSE`, or `TRANSFER`.
