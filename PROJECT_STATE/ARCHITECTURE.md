# FINAPP — System Architecture

**Document ID:** `ARCHITECTURE.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED ARCHITECTURE BASELINE`

---

## 1. Architectural Philosophy

FINAPP enforces a strict four-layer **Clean / Hexagonal Architecture** designed to protect **Financial Truth** and guarantee **complete UI replaceability**. Any presentation framework or visual redesign can replace the Presentation layer without touching Domain Core, financial invariants, JSON data schemas, or Google Drive storage code.

```
┌─────────────────────────────────────────────────────────────────────────┐
│ PRESENTATION LAYER                                                      │
│ Pages, Layouts, Navigation, Themes, Forms, Charts, Ephemeral UI State   │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Stable Application API / UI Contract
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ APPLICATION LAYER                                                       │
│ Use Cases, App Services, Input/Output DTOs, Validation & Orchestration  │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │                                         │ Interfaces (Ports)
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│ DOMAIN CORE                   │         │ INFRASTRUCTURE LAYER          │
│ Money Model, Transaction Model│         │ Google Identity Services (GIS)│
│ Space & Account Rules         │◄────────┤ Google Drive API (appdata)    │
│ Financial Truth & Invariants  │ implements Drive Repository & WriteQueue│
│ Balance Calculation           │ ports/  │ Backup/Restore & Optional IDB │
└───────────────────────────────┘ schemas └───────────────────────────────┘
```

---

## 2. Layer Responsibilities

### 2.1 PRESENTATION Layer
- **Owns:** Views, pages, layouts, routing/navigation, design system/themes, form inputs, chart rendering, loading/error display, ephemeral UI state.
- **Must NOT:**
  - Directly call Google Drive API or Google Identity Services low-level REST endpoints.
  - Independently compute authoritative account balances, cash flow totals, or Financial Truth.
  - Import or depend directly on `DriveRepository` or storage serialization formats.
- **Replaceability:** May be completely rebuilt or replaced independently as long as it consumes the Application API / UI Contract.

### 2.2 APPLICATION Layer
- **Owns:**
  - **Use Cases / Commands & Queries** (e.g., `CreateSpace`, `ConfirmTransaction`, `VoidTransaction`, `ExecuteTransfer`, `GetSpaceDashboard`, `ExportSpaceBackup`, `RestoreDriveSnapshot`).
  - **Application Services** orchestrating Domain validation, Space isolation checks, and Repository persistence.
  - **Input / Output DTOs** forming the immutable **Application API / UI Contract**.
  - Repository, Auth, Clock, and Backup Port interfaces consumed from Infrastructure via dependency inversion.

### 2.3 DOMAIN CORE Layer
- **Owns:**
  - **Money Model:** Safe integer arithmetic helpers (`addMoney`, `subtractMoney`, `assertSafeMoney`), currency constants (`VND`).
  - **Entities & Value Objects:** `Space`, `Account`, `Category`, `Transaction`.
  - **Financial Rules & Invariants:** Status transitions (`DRAFT -> CONFIRMED -> VOIDED`), same-Space transfer invariant, opening-balance non-income invariant, referential integrity within one `spaceId`.
  - **Financial Truth & Balance Calculation:** Authoritative pure calculation `Balance = Opening Balance + Confirmed Income - Confirmed Expense + Transfer In - Transfer Out`.
- **Zero Dependencies:** Pure language runtime only. Must NEVER import UI frameworks, DOM globals, Google APIs, Fetch/HTTP, or IndexedDB/storage drivers.

### 2.4 INFRASTRUCTURE Layer
- **Owns:**
  - **Google Identity Services (GIS):** Separate Sign-In and Drive OAuth token acquisition + signed-in vs Drive-authorized account verification.
  - **Google Drive API Adapter:** `https://www.googleapis.com/auth/drive.appdata` file CRUD inside `AppDataFolder`.
  - **Drive Repository:** Implements Application repository ports using `manifest.json` + per-Space `space_<id>.json` files, schema versioning, serialized write queue, optimistic conflict detection, and safe retry.
  - **Backup / Restore Engine:** AppDataFolder snapshot files + local JSON Export/Import independent of `AppDataFolder`.
  - **Optional IndexedDB Cache:** Non-authoritative local cache only for faster startup or temporary offline inspection; never source of truth.

---

## 3. Dependency Rules Matrix

| From \ To | Presentation | Application | Domain Core | Infrastructure |
|---|---|---|---|---|
| **Presentation** | Allowed | **Contract / DTOs only** | Forbidden (use App DTOs) | Forbidden (except composition root bootstrap) |
| **Application** | Forbidden | Allowed | Allowed | Forbidden directly (via Ports/DI only) |
| **Domain Core** | Forbidden | Forbidden | Allowed (pure) | Forbidden |
| **Infrastructure** | Forbidden | Implements Ports / DTO mapping | Reads Domain rules/types as needed | Allowed |

*(Note: A thin Composition Root wires Infrastructure implementations into Application Services and passes the Application API to Presentation without exposing Infrastructure internals to UI components.)*

---

## 4. Authentication & Storage Architecture Boundaries

1. **Separated Google Auth Flow:**
   - Step 1: Google Sign-In establishes owner identity (`sub`, `email`).
   - Step 2: Google Drive OAuth requests `https://www.googleapis.com/auth/drive.appdata` access token separately.
   - Step 3: Infrastructure verifies the token's Google account matches the signed-in Google account before allowing Drive reads or writes.
2. **Excluded Platforms:** No Cloud SQL, no Firestore, no Firebase Authentication, no Firebase Realtime Database, no permanent backend server, and no paid third-party services.
3. **File Storage Reality:** Google Drive `AppDataFolder` is object/file storage, not an ACID relational database. Multi-file atomic commits and SQL transactions do not exist and must never be assumed or claimed.

---

## 5. UI Independence Guarantee

A future replacement of the entire Presentation layer (for example, swapping frameworks, layouts, or visual design systems) MUST require:
- **0 changes** to `FINANCIAL_RULES.md` or Domain Core balance/invariant logic.
- **0 changes** to `DATA_STORAGE_CONTRACT.md` (`manifest.json`, `space_<id>.json`, `schemaVersion`).
- **0 changes** to Google Drive `AppDataFolder` repository or backup/export formats.
