# FINAPP — Financial Rules & Invariants

**Document ID:** `FINANCIAL_RULES.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `MANDATORY DOMAIN SPECIFICATION`

---

## 1. Money & Currency Rules

1. **Safe Integer Arithmetic Only:**
   - Every monetary amount MUST be a JavaScript safe integer (`Number.isInteger(amount) && Number.isSafeInteger(amount)`).
   - Floating-point monetary arithmetic (`float`, decimal division/multiplication without integer rounding rules) is **strictly forbidden**.
   - Overflow/underflow outside `[Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]` MUST fail fast with an explicit Domain error.
2. **Default Currency & Single Currency per Space:**
   - Default Space currency is **`VND`** (zero decimal places; 1 unit = 1 VND).
   - In MVP, each Space has **exactly one currency** (`space.currency`). All accounts and transactions within that Space MUST use that exact currency.
   - Automatic FX conversion is explicitly excluded from MVP.
3. **Amount Sign Rules:**
   - Transaction `amount` is stored as a **strictly positive integer** (`amount > 0`) for `INCOME`, `EXPENSE`, and `TRANSFER`. Direction is governed by `type` and account roles.
   - Account `openingBalance` is a safe integer (`>= 0` in standard MVP creation, or validated non-negative unless explicitly permitted by Domain rule).

---

## 2. Transaction Classification & Lifecycle

### 2.1 Transaction Types
- `INCOME`: Funds entering `accountId` from outside the Space.
- `EXPENSE`: Funds leaving `accountId` to outside the Space.
- `TRANSFER`: Funds moving from `fromAccountId` to `toAccountId` within the **same Space**.

### 2.2 Transaction Statuses
- `DRAFT`: Unfinalized entry. Editable, does **NOT** affect any account balance or financial report.
- `CONFIRMED`: Authoritative committed entry. Affects account balances and reports.
- `VOIDED`: Cancelled entry retained permanently for auditability. Does **NOT** affect balances or confirmed totals.

### 2.3 Allowed Status Transitions
- `DRAFT` → `CONFIRMED`
- `DRAFT` → `VOIDED`
- `CONFIRMED` → `VOIDED` (or compensating reversal transaction linked via `reversalOfTransactionId`)
- `VOIDED` → *(terminal; no transition back to `CONFIRMED`)*

---

## 3. Authoritative Balance Formula & Invariants

1. **Confirmed-Only Impact:**
   - **ONLY `CONFIRMED` transactions affect account balances and financial reports.**
   - `DRAFT` and `VOIDED` transactions MUST contribute `0` to all balances, income totals, expense totals, and net cash flow.
2. **Opening Balance Rule:**
   - An account's `openingBalance` establishes initial capital at account setup.
   - **Opening balance is NOT income** and MUST be excluded from `Confirmed Income` and cash-flow income reports.
3. **Exact Account Balance Formula:**
   ```text
   Account Balance =
       Opening Balance
     + Confirmed Income (where accountId === account.id)
     - Confirmed Expense (where accountId === account.id)
     + Confirmed Transfer In (where toAccountId === account.id)
     - Confirmed Transfer Out (where fromAccountId === account.id)
   ```
4. **Space Total Balance Formula:**
   - Sum of `Account Balance` across all accounts in that Space. Because `Transfer In` and `Transfer Out` within the same Space cancel out (`+X - X = 0`), intra-Space transfers never inflate or deflate total Space net worth.

---

## 4. Transfer Invariants

- Transfers MUST move money between two **distinct** accounts (`fromAccountId !== toAccountId`).
- Both `fromAccountId` and `toAccountId` MUST belong to the **same `spaceId`** as the `TRANSFER` transaction (`fromAccount.spaceId === toAccount.spaceId === tx.spaceId`).
- Cross-Space transfers are **strictly forbidden** in MVP.
- **Transfers are NOT income and NOT expense.** Reports calculating Income, Expense, and Net Cash Flow MUST exclude `TRANSFER` transactions from income/expense totals (and display transfers separately if shown).

---

## 5. History Preservation (No Physical Deletion)

- Financial history MUST be preserved; physical deletion of `CONFIRMED` transactions (or accounts with historical transactions) is **prohibited**.
- Errors on confirmed records are corrected by transitioning to `VOIDED` (and optionally recording a new `CONFIRMED` replacement or reversal entry with reason metadata).

---

## 6. Space Isolation & Referential Integrity

- Every financial entity (`Account`, `Category`, `Transaction`) MUST carry an immutable `spaceId`.
- On every write and restore/import validation:
  - `tx.accountId` (for `INCOME` / `EXPENSE`) MUST exist in `tx.spaceId`.
  - `tx.fromAccountId` and `tx.toAccountId` (for `TRANSFER`) MUST exist in `tx.spaceId`.
  - `tx.categoryId` (when present for `INCOME` / `EXPENSE`) MUST exist in `tx.spaceId` and match the transaction direction (`INCOME` category for `INCOME`, `EXPENSE` category for `EXPENSE`).
- Every dashboard summary, filter query, and financial report MUST filter strictly by the active `spaceId`.
