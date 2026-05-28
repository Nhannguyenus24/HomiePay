# ShareCost Architecture & Implementation Plan

## Background & Motivation

ShareCost is an application designed to optimize group expenses and simplify the process of settling
debts among friends, roommates, and families. The current problem of tracking overlapping debts is
tedious and leads to unnecessary multiple transactions. The system aims to provide an intuitive
interface and automatically reduce the number of required transactions using a debt simplification
algorithm.

## Scope & Impact

The project encompasses:

- A modern frontend built with **React, TypeScript, Vite, and Material UI** using a "Modern
  Neo-Brutalism & Clean Minimalist" design language.
- A robust backend built in **Golang**.
- Data storage handled via **SQLite** (a lightweight, file-based database ideal for this scope).
- Core features: User/Group management, Expense tracking (Equal & Custom splits), Debt
  Simplification Engine, and Reminder configurations (via Email/Zalo).

## Proposed Solution

We agreed on a **Decoupled Architecture** and **On-the-fly Calculation**:

1. **Frontend:** A standalone React SPA built with Vite. Material UI will be heavily customized to
   meet the PRD's styling requirements. It will communicate with the backend via RESTful APIs.
2. **Backend:** A Golang API server using standard `database/sql` (potentially with `sqlc` or `GORM`
   depending on exact needs, but standard SQL ensures maximum performance) and `chi` or `Gin` for
   routing.
3. **Database:** SQLite. It is lightweight, requires no separate background service, and perfectly
   suits the "lite db" requirement.
4. **Algorithm Engine:** The Max-Flow Min-Cut (or Net Balance Matching) algorithm will be executed
   **on-the-fly**. Whenever the settlement page is queried, the Go backend will aggregate the balances
   and run the simplification logic in memory. Given the typical group size, this will take < 1ms and
   guarantees 100% data consistency.

## Alternatives Considered

- **Architecture:** A Monolithic Go app serving React static files was considered but rejected in
  favor of the Decoupled approach to ensure clean separation of concerns and a better frontend DX.
- **Algorithm Execution:** Pre-computing simplified debts asynchronously on every write was
  considered. It was rejected because it introduces unnecessary write-time complexity and potential
  state mismatch, whereas on-the-fly calculation is highly performant in Golang.

## Implementation Plan

### Phase 1: Project Setup & Foundation

1. Initialize the Golang backend module (`go mod init`).
2. Setup SQLite connection and database schema (Users, Groups, Expenses, Transactions).
3. Initialize the React + Vite frontend with Material UI and routing (`react-router-dom`).
4. Establish the REST API structure and CORS configuration.

### Phase 2: Core Data & Expenses API

1. Implement CRUD APIs for Users and Groups.
2. Implement the Expense creation API handling both `Default Split` (Equal) and `Custom Split` (Detailed).
3. Ensure absolute data precision using integer arithmetic (`BigInt`) for all monetary values to
   avoid floating-point errors.

### Phase 3: The Debt Simplification Engine

1. Develop the core Go module for processing transactions into a `Net Balance` map.
2. Implement the Net Balance Matching algorithm (Greedy approach or Max-Flow) to output the
   optimized settlement graph (minimum transactions).
3. Expose the `/api/settlement` endpoint to run this engine on-the-fly.

### Phase 4: UI/UX Implementation

1. Build the Dashboard, Expense creation forms (with dynamic lists), and Settlement screens in React
   using Material UI.
2. Implement the Friendly Gamification Ranking page.
3. Integrate real-time validation on the custom split forms (matching totals).

### Phase 5: Notification & Cron Services

1. Integrate Gmail API / SMTP for sending "Friendly Reminders".
2. Setup Golang cron jobs (`robfig/cron`) to scan for due debts based on user configuration.

## Verification

- Unit tests for the Debt Simplification algorithm with various complex overlap scenarios (e.g.,
  A->B, B->C, C->A loops).
- API integration tests using Go's `httptest` to ensure precise database writes and correct REST
  responses.
- E2E testing of the expense creation flow, ensuring the UI properly blocks submissions if split
  amounts do not match the total.

## Migration & Rollback

Since this is a greenfield application, there is no direct legacy data migration. However, database
schema versioning will be managed using tools like `golang-migrate` to ensure safe rollbacks of
future schema changes.