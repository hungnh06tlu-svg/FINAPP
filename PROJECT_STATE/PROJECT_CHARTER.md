# FINAPP — Project Charter

**Document ID:** `PROJECT_CHARTER.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED GOVERNANCE BASELINE (NOT COMMITTED TO GITHUB/MAIN)`

---

## 1. Mission & Product Summary

**FINAPP** is a single-owner personal and small-operation financial management web application focused on **income, expenses, cash flow, accounts, same-Space transfers, and financial reports**.

The application enables one owner to organize completely isolated financial ledgers across multiple independent **Spaces**:
- `PERSONAL`
- `FAMILY`
- `BUSINESS`
- `OTHER`

Every financial entity (account, category, transaction, report, backup payload) belongs to **strictly one Space**.

---

## 2. Core Objectives

1. **Authoritative Financial Integrity:** Guarantee deterministic integer money arithmetic (default currency `VND`), strict `CONFIRMED`-only balance calculation, immutable audit trails via void/reversal, and strict Space isolation.
2. **UI-Independent Architecture:** Isolate **Domain Core** and **Application** contracts from **Presentation** and **Infrastructure**, enabling a complete future UI redesign without altering financial rules, data schemas, or storage logic.
3. **Zero-Server / User-Owned Storage:** Authenticate users with **Google Identity Services (GIS)** and persist per-Space data inside the user's private Google Drive `AppDataFolder` (`https://www.googleapis.com/auth/drive.appdata`), supplemented by user-controlled local JSON export/import.
4. **Zero Unapproved Paid Infrastructure:** Operate strictly within free client-side browser + Google API tiers for MVP, with no backend servers or managed databases.

---

## 3. Approved MVP Scope

### In-Scope (MVP)
- Google Sign-In and separate Google Drive authorization with strict account matching.
- Multi-Space management (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`), one currency per Space (default `VND`).
- Accounts management (opening balance, active/archived state).
- Income and expense recording (`INCOME`, `EXPENSE`).
- Same-Space transfers (`TRANSFER`) between accounts in the same Space.
- Space-scoped Categories.
- Transaction history and filtering per Space.
- Dashboard and financial reports per Space.
- Backup, restore, portable JSON export, and import (including export independent of `AppDataFolder`).

### Strictly Out-of-Scope (MVP)
- Multi-user collaboration or shared Space access.
- Bank synchronization / Open Banking / Plaid-style connectors.
- Investment portfolios, stocks, crypto, or loan/debt amortization modules.
- Automatic multi-currency FX conversion.
- AI financial advisory, LLM chatbots, or automated coaching.
- **Forbidden Infrastructure:** Cloud SQL, Firestore, Firebase Authentication, Firebase Realtime Database, permanent backend servers, or any unapproved paid services.

---

## 4. Workspace Reconciliation Notice (Factual State as of P00-DOC-001)

Inspection of the current Google AI Studio workspace during `P00-DOC-001` revealed:
- The workspace currently holds pre-existing prototype application files for **GlyphChain** (`metadata.json`, `index.html`, `package.json`, `src/*`), not FINAPP source code.
- There is no `.git` repository and no `GitHub/main` remote configured in the workspace.
- Under `P00-DOC-001` (**Strict Governance / Documentation Only**), no application code, dependencies, or configuration files were modified. Reconciling or replacing the existing prototype workspace with the FINAPP P01 repository structure is explicitly deferred until `P00-008` passes and `P01` is formally authorized.
