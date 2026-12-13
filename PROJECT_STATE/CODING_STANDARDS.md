# FINAPP — Coding Standards & Architectural Guardrails

**Document ID:** `CODING_STANDARDS.md`  
**Task Reference:** `P00-DOC-001`  
**Phase:** `P00 — Foundation`  
**Status:** `APPROVED ENGINEERING STANDARDS`

---

## 1. Language & Type Safety Standards

- **Strict TypeScript:** `strict: true`, `noImplicitAny: true`, `strictNullChecks: true`, `noUncheckedIndexedAccess` recommended for Domain/Application modules.
- **No `any` in Domain or Application:** Financial models, DTO contracts, and use-case boundaries MUST use explicit discriminated unions and branded/validated types (e.g., `SafeMoneyInt`, `SpaceId`, `TransactionStatus`).
- **Explicit Exhaustiveness:** `switch` statements over `TransactionType`, `TransactionStatus`, or `SpaceType` MUST enforce exhaustive checking (`never` guard).

---

## 2. Canonical Directory & Dependency Layout (Target for P01+)

```text
src/
├── domain/           # Pure Financial Core (zero UI, DOM, Drive, or storage imports)
├── application/      # Use Cases, App Services, DTO Contracts, Repository/Auth Ports
├── infrastructure/   # GIS Auth, Drive AppDataFolder API, DriveRepo, WriteQueue, Backup, IDB Cache
├── presentation/     # Replaceable UI (pages, components, charts, themes, UI state)
└── app/              # Thin Composition Root wiring Infrastructure -> Application -> Presentation
```

### Forbidden Import Rules (Automated Lint/Boundary Check Target)
1. `src/domain/**` MUST NEVER import from `application/`, `infrastructure/`, `presentation/`, `react`, `dom`, or Google SDKs.
2. `src/application/**` MUST NEVER import from `infrastructure/` or `presentation/`.
3. `src/presentation/**` MUST NEVER import from `domain/` internals (or re-implement Domain math) and MUST NEVER import from `infrastructure/` (except via `src/app/` composition root injecting the Application API).
4. `src/presentation/**` MUST NEVER directly invoke `fetch` against `googleapis.com` or access `AppDataFolder` / IndexedDB directly.

---

## 3. Financial Coding Rules

- Always validate monetary amounts at entry via `assertSafeMoney(amount)` (`Number.isInteger` + `Number.isSafeInteger`).
- Never use `parseFloat`, `Number(x) * 100` without explicit integer validation, or floating-point accumulation for balances or reports.
- Every query/use-case taking entity IDs MUST verify `entity.spaceId === activeSpaceId`.
- Never physically delete `CONFIRMED` transactions; expose explicit void/reversal use cases.

---

## 4. Testing Standards

| Layer | Required Test Strategy |
|---|---|
| **Domain Core** | 100% pure unit tests (`node:test` / Vitest): money math, balance formula, opening balance exclusion, transfer same-Space guard, draft/void exclusion, invariants. Runs with zero DOM and zero network. |
| **Application** | Use-case tests using in-memory Repository & Auth port fakes: DTO contracts, Space isolation enforcement, validation errors, idempotency keys, backup/import orchestration. |
| **Infrastructure** | Contract tests with mocked Drive REST responses: GIS identity mismatch rejection, write queue serialization, 429/5xx backoff, revision conflict detection, schema migration, optional IDB cache invalidation. |
| **Presentation** | UI interaction tests against mocked Application API (`ApplicationContract`), verifying UI works identically when backed by a fake Application API (proving UI independence). |

---

## 5. Documentation & Hygiene Rules

- Every architectural change touching boundaries or storage requires an ADR entry in `ARCHITECTURE_DECISION_LOG.md`.
- Keep changes scoped to the active `CURRENT_TASK.md`; log out-of-scope observations in `MASTER_STATE.md` or `TASK_REGISTRY.md` instead of silently modifying unrelated code.
