# FINAPP — Product Blueprint

**Document ID:** `PRODUCT_BLUEPRINT.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED PRODUCT BASELINE`

---

## 1. Product Positioning

FINAPP provides a clean, trustworthy financial ledger for one owner who needs separate books for different parts of life (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`) without mixing balances, categories, or reports—and without handing financial records to a third-party database server.

---

## 2. Structural Model: Spaces & Ownership

- **Owner:** Single authenticated Google account (`sub` / `email`).
- **Spaces:** Fixed MVP classifications:
  - `PERSONAL`
  - `FAMILY`
  - `BUSINESS`
  - `OTHER`
- **Isolation Rule:** Every account, category, transaction, dashboard metric, report, and per-Space data file is bound to exactly one `spaceId`. Cross-Space queries, cross-Space transfers, and combined cross-Space balances are disallowed in MVP.
- **Currency Model:** Default currency is `VND`. Each Space uses **one currency** in MVP (no automatic FX conversion).

---

## 3. MVP Feature Modules

### 3.1 Authentication & Drive Authorization
- **Google Sign-In (GIS):** Establishes user identity (`sub`, `email`, profile display).
- **Google Drive Authorization (GIS Token Client):** Requests `https://www.googleapis.com/auth/drive.appdata` separately when storage access is required.
- **Account Consistency Gate:** Verifies that the Drive-authorized Google account matches the signed-in Google account before loading or writing financial data.

### 3.2 Space Switcher & Lifecycle
- View, create, rename, and switch between active Spaces (`PERSONAL`, `FAMILY`, `BUSINESS`, `OTHER`).
- Switching Spaces refreshes all Application views and queries strictly for the selected `spaceId`.

### 3.3 Accounts
- Create and manage accounts within a Space (e.g., Cash, Bank Account, E-Wallet).
- Each account carries an **Opening Balance** (integer minor units). Opening balance initializes account capital and is **never counted as income**.
- Archive/deactivate accounts without destroying historical transaction references.

### 3.4 Transactions (Income, Expense, Transfer)
- **Types:**
  - `INCOME`: Increases target account balance and counts toward Space income.
  - `EXPENSE`: Decreases source account balance and counts toward Space expense.
  - `TRANSFER`: Moves funds from `fromAccountId` to `toAccountId` within the **same Space**. Transfers are **neither income nor expense**.
- **Statuses:**
  - `DRAFT`: Saved work-in-progress; **does not affect balances or reports**.
  - `CONFIRMED`: Finalized ledger record; **only CONFIRMED transactions affect balances and reports**.
  - `VOIDED`: Cancelled historical record; **does not affect balances**, preserved permanently for audit history.
- **Deletion Policy:** Physical deletion of confirmed financial history is prohibited; users void or reverse transactions instead.

### 3.5 Categories
- Space-scoped categories tagged for `INCOME` or `EXPENSE`.
- Transactions reference categories belonging to the same Space.

### 3.6 Transaction History & Filters
- Filter transactions within the active Space by:
  - Date range
  - Transaction type (`INCOME`, `EXPENSE`, `TRANSFER`)
  - Status (`DRAFT`, `CONFIRMED`, `VOIDED`)
  - Account
  - Category
  - Keyword / note search

### 3.7 Dashboard & Reports (Per Space)
- Account balances card list (`Opening Balance + Confirmed Income - Confirmed Expense + Transfer In - Transfer Out`).
- Period Cash Flow summary (Confirmed Income vs Confirmed Expense vs Net Cash Flow — excluding Transfers and Opening Balances).
- Category breakdown for Income and Expense.
- All metrics calculated by **Domain Core / Application**, never independently calculated in UI components.

### 3.8 Backup, Restore, Export & Import
- **Drive Backup & Restore:** Create timestamped snapshots in `AppDataFolder` and restore validated snapshots safely.
- **Portable Export & Import:** Export Space or full-owner JSON files directly to the user's device—completely independent of Google Drive `AppDataFolder`—and import with strict schema, Space isolation, and financial invariant validation.

---

## 4. Non-Goals / MVP Exclusions

| Excluded Capability | Rationale |
|---|---|
| Multi-user sharing / permissions | Single-owner model simplifies Space isolation and Drive AppDataFolder ownership. |
| Bank API synchronization | Requires paid aggregators, backend webhooks, and regulatory overhead. |
| Investment & debt modules | Out of scope for MVP cash-flow ledger; defer to post-MVP phases. |
| Automatic FX conversion | Violates single-currency-per-Space simplicity and deterministic integer arithmetic. |
| AI financial advisory | Out of scope; no LLM calls or advisory logic permitted in MVP. |
| Backend DB (Cloud SQL / Firebase) | Violates zero-server, user-owned AppDataFolder storage baseline. |
