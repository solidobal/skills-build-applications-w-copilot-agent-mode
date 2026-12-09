# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: React 19 with TypeScript, `useState` and `useEffect` for data fetching. Each page component follows the pattern: loading state → error state → empty state → success state. Accessible UI with `role="status"` for loading and `role="alert"` for errors. Bootstrap for styling.
- Logic tier decision: Express services with explicit TypeScript types validate input and references before database operations. `isValidObjectId()` checks activity IDs, and the API returns 400 for Mongoose validation errors. Services return plain objects mapped to DTOs for JSON serialization.
- Data tier decision: Mongoose schemas require nonblank strings, a well-formed email, finite positive activity and workout minutes, and finite nonnegative activity points when documents are validated. Update operations require `runValidators` to apply schema validators. Activity points and occurredAt are set server-side. Category values remain open and email uniqueness is not enforced. ObjectId references do not enforce cross-document membership consistency. Seed script uses idempotent upserts to preserve existing data and reconcile fixture changes.
- Activity tracking approach: POST accepts userId, teamId, type, minutes. Service validates ObjectId formats, checks referential integrity, computes points (1:1 ratio with minutes), sets occurredAt to current date. GET lists all activities. Both return serialized objects with ObjectIds converted to strings.
- Team management approach: POST accepts name, mascot, members array. Service validates name is required, rejects with 400 if missing. GET lists teams with populated members. Teams support adding members via members array in create request or manual updates.
- Leaderboard approach: MongoDB aggregation pipeline groups activities by team, sums points, sorts descending, looks up team names, adds rank index. Returns leaderboard as array of {teamName, totalPoints, rank}.
- Workout suggestions approach: GET by userEmail (URL-decoded). Looks up user by email, fetches last 5 activities to identify focus (run → endurance, strength → strength, cycle → endurance). Finds workouts matching focus. Returns suggestions with computed reason field explaining the recommendation.

## Test plan

Results last rerun on 2026-12-09 (UTC). Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - **Result (rerun 2026-12-09 10:02 UTC): 5 tests passed** ✅
  - Validates User (name, email, fitnessGoal required), Team (name, mascot required), Activity (user, team, type, minutes, points, occurredAt required), Workout (focus, minutes, difficulty required)
  - Verifies seed idempotency and fixture reconciliation

- API command: `npm run test:api --prefix octofit-tracker/backend`
  - **Result (rerun 2026-12-09 10:18 UTC): 4 tests passed** ✅
  - Activity creation with validation (rejects non-existent or malformed IDs with 4xx, never 5xx)
  - Activity listing with computed points
  - Team creation with member management
  - Leaderboard aggregation and ranking
  - Workout suggestions with pattern matching and reason generation

- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - **Result (2026-12-09): 15 tests passed** ✅
  - Activities page: Fetch, loading/empty/error states, table display
  - Teams page: Team cards with member lists
  - Leaderboard page: Ranked teams table
  - Workout suggestions page: User email input, suggestions display
  - All pages use accessible roles (status/alert) and Bootstrap styling

- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - **Result (2026-12-09): Success** ✅
  - TypeScript compiles with no errors (tsc --noEmit)

- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - **Result (2026-12-09): Success** ✅
  - Vite builds to dist/: 266.29 kB JS (83.92 kB gzipped), 230.06 kB CSS (30.68 kB gzipped), and 0.36 kB HTML (0.26 kB gzipped).
