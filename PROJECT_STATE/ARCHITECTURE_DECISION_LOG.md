# FINAPP — Architecture Decision Log

**Document ID:** `ARCHITECTURE_DECISION_LOG.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Governance Note:** Decisions below are approved in local governance documentation only. **Not verified committed or synchronized to `GitHub/main`** (no Git repository/remote exists in current workspace).

---

## Index of Architectural Decisions

- **ADR-001:** Pure Client-Side Web Architecture (No Permanent Backend Server)
- **ADR-002:** Google Identity Services (GIS) with Separated Sign-In and Drive Authorization
- **ADR-003:** Account Identity Cross-Check Between Sign-In and Drive OAuth
- **ADR-004:** Google Drive `AppDataFolder` (`drive.appdata`) as Primary Persistence
- **ADR-005:** Explicit Exclusion of Firebase and Cloud SQL Services
- **ADR-006:** File-Per-Space Data Model (`manifest.json` + `space_<id>.json` + Backups)
- **ADR-007:** Explicit Schema Versioning and Forward Migration Pipeline
- **ADR-008:** Serialized Write Queue and Optimistic Conflict Detection on Drive
- **ADR-009:** IndexedDB Permitted Only as Optional Non-Authoritative Cache
- **ADR-010:** Safe Integer Money Arithmetic with `VND` Default and One Currency per Space
- **ADR-011:** Immutable Financial History via `VOIDED` / Reversal Pattern
- **ADR-012:** Portable Local JSON Export/Import Independent of `AppDataFolder`
- **ADR-013:** Presentation Layer is Independent of Domain Core *(Mandatory UI Independence)*
- **ADR-014:** UI Communicates Through Application API / UI Contract *(Mandatory UI Independence)*
- **ADR-015:** UI Cannot Directly Access Google Drive API *(Mandatory UI Independence)*
- **ADR-016:** UI Can Be Replaced Without Changing Financial Rules or Data Schema *(Mandatory UI Independence)*
- **ADR-017:** Domain Cannot Depend on UI Frameworks or Storage Providers *(Mandatory UI Independence)*

---

### ADR-001: Pure Client-Side Web Architecture (No Permanent Backend Server)
- **Context:** FINAPP targets a single owner per deployment without unapproved recurring infrastructure costs.
- **Decision:** Build MVP as a client-side Single-Page Application running in the browser and communicating directly with Google APIs using user-granted OAuth tokens.
- **Rationale:** Eliminates server hosting costs, backend database ops, and third-party custody of sensitive financial records.
- **Consequences:** All concurrency control, validation, and backup logic must execute deterministically on the client; multi-device simultaneous edits require explicit conflict detection rather than server-side locking.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-002: Google Identity Services (GIS) with Separated Sign-In and Drive Authorization
- **Context:** Google separates authentication (ID token / user sign-in) from OAuth 2.0 authorization (`drive.appdata` access token).
- **Decision:** Implement Google Sign-In and Google Drive authorization as distinct GIS flows.
- **Rationale:** Aligns with GIS security design, allows explicit user consent before accessing Drive storage, and enables graceful handling when Drive permission is revoked or expired.
- **Consequences:** Application auth state tracks both identity state and Drive token state independently.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-003: Account Identity Cross-Check Between Sign-In and Drive OAuth
- **Context:** A user with multiple Google accounts in one browser could sign in with Account A while granting Drive `AppDataFolder` access to Account B.
- **Decision:** Before any Drive read or write, Infrastructure must verify that the Google account backing the Drive access token matches the signed-in owner account (`sub`/`email`).
- **Rationale:** Prevents silent cross-account data corruption or reading/writing another account's financial ledger.
- **Consequences:** Adds an explicit verification call during authorization/session bootstrap and requires clear UX recovery if accounts mismatch.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-004: Google Drive `AppDataFolder` (`drive.appdata`) as Primary Persistence
- **Context:** Users need cloud persistence across sessions without managed backend databases or broad Drive permissions.
- **Decision:** Store primary financial data exclusively inside the user's hidden Drive `AppDataFolder` using the narrowest scope `https://www.googleapis.com/auth/drive.appdata`.
- **Rationale:** Narrow least-privilege scope; data stays private to the user's own Google account at zero infrastructure cost to the project.
- **Consequences:** `AppDataFolder` can be purged by the user in Google Account settings, lacks SQL transactions, and is subject to Drive REST rate limits.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-005: Explicit Exclusion of Firebase and Cloud SQL Services
- **Context:** Standard web templates often default to Firestore, Firebase Auth, Firebase RTDB, or Cloud SQL.
- **Decision:** Strictly prohibit Cloud SQL, Firestore, Firebase Authentication, Firebase Realtime Database, and any paid backend infrastructure in MVP.
- **Rationale:** Violates zero-backend cost governance and user-owned Drive storage guarantees.
- **Consequences:** All repository abstractions target Drive file storage and local browser exports rather than Firebase/SQL SDKs.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-006: File-Per-Space Data Model (`manifest.json` + `space_<id>.json` + Backups)
- **Context:** One owner manages isolated Spaces (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`) on file-based Drive storage.
- **Decision:** Maintain one `manifest.json` index file, one primary JSON data file per Space (`space_<spaceId>.json`), and separate backup snapshot files (`backup_*.json`).
- **Rationale:** Enforces physical Space isolation at rest, keeps write payloads compact per active Space, and limits blast radius if a write fails.
- **Consequences:** Multi-file operations (`manifest.json` + `space_<id>.json`) are not atomic; manifest repair/reconciliation logic is required on load.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-007: Explicit Schema Versioning and Forward Migration Pipeline
- **Context:** Financial JSON files stored in a user's Drive persist across app updates over months or years.
- **Decision:** Stamp `manifest.json`, every `space_<id>.json`, and all backup/export files with an explicit integer `schemaVersion` and process loads through pure deterministic migrations.
- **Rationale:** Prevents silent data corruption on app upgrades and safely blocks older app builds from overwriting newer file schemas.
- **Consequences:** Every schema change requires a version bump, migration function, and fixture test coverage.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-008: Serialized Write Queue and Optimistic Conflict Detection on Drive
- **Context:** Rapid user edits or retries could cause parallel `PATCH`/`POST` requests to Drive, overwriting newer updates.
- **Decision:** Route all Drive mutations through a single serialized write queue per owner/Space, verifying remote revision/metadata (`modifiedTime`, `headRevisionId`, internal `revision`) before committing and attaching idempotency keys (`clientMutationId`) where needed.
- **Rationale:** Eliminates client-side race conditions and detects external updates from other tabs or devices without claiming atomic CAS semantics.
- **Consequences:** Sequential queue introduces modest write latency under bursts; users must be surfaced an explicit conflict resolution prompt if remote state diverges.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-009: IndexedDB Permitted Only as Optional Non-Authoritative Cache
- **Context:** Fetching Drive files on every cold render adds latency, yet browser storage can be evicted or become stale across devices.
- **Decision:** Permit IndexedDB strictly as an optional performance cache; Google Drive `AppDataFolder` remains the sole authoritative remote source of truth.
- **Rationale:** Speeds up perceived load without introducing split-brain authority between local browser storage and Drive.
- **Consequences:** Cache entries must record remote revision metadata and be invalidated/reconciled whenever Drive reports a newer state or identity changes.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-010: Safe Integer Money Arithmetic with `VND` Default and One Currency per Space
- **Context:** IEEE-754 floating-point numbers produce rounding errors (`0.1 + 0.2 !== 0.3`) unacceptable in financial ledgers.
- **Decision:** Represent all monetary quantities as verified safe integers (`Number.isSafeInteger`), default currency `VND`, and enforce exactly one currency per Space in MVP.
- **Rationale:** Guarantees exact deterministic balances, reports, and transfers without floating-point drift or FX conversion complexity.
- **Consequences:** Any non-integer or unsafe-integer input must be rejected at Domain and Application boundaries.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-011: Immutable Financial History via `VOIDED` / Reversal Pattern
- **Context:** Physical deletion of confirmed transactions destroys audit trails and breaks historical reconciliation.
- **Decision:** Preserve all recorded financial history; cancel erroneous confirmed entries via `VOIDED` status transitions or compensating reversal transactions rather than hard deletion.
- **Rationale:** Ensures every balance change remains auditable and prevents orphaned references in reports or backups.
- **Consequences:** UI and query filters must gracefully distinguish `DRAFT`, `CONFIRMED`, and `VOIDED` entries while ensuring only `CONFIRMED` affects balances.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-012: Portable Local JSON Export/Import Independent of `AppDataFolder`
- **Context:** Users can delete Google Drive hidden app data via Google Account privacy settings, permanently erasing `AppDataFolder` contents.
- **Decision:** Provide local JSON export and import workflows completely independent of `AppDataFolder`, validated by Domain/Application schema checks before restore.
- **Rationale:** Protects user financial data against accidental `AppDataFolder` revocation or account migration loss.
- **Consequences:** Export format must follow documented schema versioning and never depend on Drive internal file IDs for restore correctness.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

---

## Mandatory UI Independence Decisions (ADR-013 – ADR-017)

### ADR-013: Presentation Layer is Independent of Domain Core
- **Context:** Financial apps often leak balance math, transaction rules, and status checks directly into React/DOM components, causing bugs and locking the product to one UI framework.
- **Decision:** The Presentation layer must remain completely independent of Domain Core implementation internals. Domain entities, balance evaluators, and invariant validators must live in pure modules outside Presentation.
- **Rationale:** Ensures Domain logic can be verified by fast pure unit tests and prevents UI refactors from subtly breaking financial invariants.
- **Consequences:** Presentation components cannot directly mutate Domain objects or re-implement Domain rules; all mutations flow through Application commands.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-014: UI Communicates Through Application API / UI Contract
- **Context:** Tightly coupling UI components to repository instances or multi-step storage workflows makes UI changes fragile and difficult to test.
- **Decision:** All Presentation interactions with business logic and persistence must pass through a well-defined **Application API / UI Contract** composed of typed commands, queries, and immutable Input/Output DTOs.
- **Rationale:** Establishes a clean seam where UI views consume plain view-models/DTOs and dispatch intent-based use cases, enabling mockable UI tests and clean separation of concerns.
- **Consequences:** Any new UI requirement needing new data must first extend the typed Application DTO contract rather than reaching into internal services or repositories.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-015: UI Cannot Directly Access Google Drive API
- **Context:** Calling `fetch('https://www.googleapis.com/drive/...')` or GIS token internals directly from UI handlers bypasses write serialization, conflict detection, Space isolation, and schema validation.
- **Decision:** Presentation code is strictly forbidden from directly calling Google Drive APIs, constructing Drive REST payloads, or managing `AppDataFolder` file IDs.
- **Rationale:** Centralizes Drive quota protection, serialized write queuing, account matching verification, and retry safety inside Infrastructure.
- **Consequences:** UI triggers sync, backup, or restore strictly through Application Use Cases (e.g., `SyncActiveSpace`, `CreateDriveBackup`) and renders returned status DTOs.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-016: UI Can Be Replaced Without Changing Financial Rules or Data Schema
- **Context:** Product visual design, layout, or frontend framework choices may evolve substantially after MVP without wanting to migrate user ledgers or rewrite accounting logic.
- **Decision:** The entire Presentation layer must be replaceable—including pages, navigation, styling, charts, or UI framework—with zero modifications to `FINANCIAL_RULES.md`, Domain Core logic, or `DATA_STORAGE_CONTRACT.md` (`manifest.json` / `space_<id>.json`).
- **Rationale:** Protects long-term user data durability and separates visual iteration velocity from high-risk financial and persistence engineering.
- **Consequences:** Presentation-specific layout preferences (e.g., collapsed sidebar, theme mode) must never pollute core Space financial schemas; if persisted, they live strictly separate from ledger records.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`

### ADR-017: Domain Cannot Depend on UI Frameworks or Storage Providers
- **Context:** Importing browser DOM APIs, UI libraries, Google SDKs, or IndexedDB types inside Domain Core makes Domain impossible to test cleanly in isolation and breaks portability.
- **Decision:** Domain Core must have zero imports from UI frameworks, DOM/Browser APIs, Google Identity/Drive APIs, IndexedDB, or concrete storage providers.
- **Rationale:** Keeps Financial Truth 100% pure, deterministic, synchronous, and verifiable across any JS/TS test runner.
- **Consequences:** Infrastructure details (IDs generation adapters, timestamps passed explicitly via Application/Ports, storage errors) are abstracted behind Domain-friendly inputs or Application Ports.
- **Status:** `ACCEPTED (Local Baseline — Not Committed to GitHub)`
