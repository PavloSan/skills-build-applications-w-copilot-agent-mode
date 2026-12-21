# OctoFit Tracker architecture
#para activar 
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

- Presentation tier decision:
- Logic tier decision:
- Data tier decision:
- Activity tracking approach:
- Team management approach:
- Leaderboard approach:
- Workout suggestions approach:

### Data tier (Mongoose schemas)

**User schema** (`octofit-tracker/backend/src/models/User.ts`):
- Required fields: `name` (string), `email` (string, unique, lowercase), `fitnessGoal` (enum: 'cardio' | 'strength' | 'flexibility' | 'endurance')
- Validates synchronously via `validateSync()` to fail missing required fields with meaningful errors
- Seed data includes at least 2 users with varied fitness goals for workout suggestion testing

**Team schema** (`octofit-tracker/backend/src/models/Team.ts`):
- Required fields: `name` (string, non-empty), `mascot` (string)
- Optional field: `members` (array of User ObjectIds, default empty array)
- POST rejects teams missing `name` with HTTP 400 error
- Seed data includes teams with and without members

**Activity schema** (`octofit-tracker/backend/src/models/Activity.ts`):
- Required fields: `type` (string: 'run' | 'swim' | 'lift' | 'yoga'), `user` (User ObjectId ref), `team` (Team ObjectId ref), `minutes` (number, positive)
- Computed fields: `points` (calculated as: minutes × 2 for cardio, minutes × 3 for strength, etc.), `occurredAt` (timestamp, defaults to now)
- POST validates that userId and teamId reference existing documents; returns 400 (not 500) if invalid
- Seed data includes activities for calculating leaderboard rankings and workout suggestions

**Workout schema** (`octofit-tracker/backend/src/models/Workout.ts`):
- Required fields: `title` (string), `focus` (enum: 'cardio' | 'strength' | 'flexibility' | 'endurance'), `minutes` (number), `difficulty` (enum: 'beginner' | 'intermediate' | 'advanced')
- Used for workout suggestions; must match the first suggestion's focus to user's goal or recent activity pattern
- Seed data includes diverse workouts across all focus areas and difficulties

### Logic tier (Express routes and services)

**Activity endpoints:**
- `GET /api/activities`: Return all activities populated with user and team details; supports optional filtering
- `POST /api/activities`: Accept `userId`, `teamId`, `type`, `minutes`; validate user/team existence (return 400 if invalid); compute points; store with `occurredAt` timestamp

**Team endpoints:**
- `GET /api/teams`: Return all teams with members populated as User objects
- `POST /api/teams`: Accept `name` and `mascot`; reject with 400 if `name` missing; allow optional `members` array

**Leaderboard service:**
- Aggregate activities by team: sum all activity points for each team
- Sort descending by total points (highest first)
- Compute 1-based rank assignments (tied scores receive same rank, next rank is skipped)
- Return array of `{ teamName, totalPoints, rank }`

**Workout suggestions service:**
- Query user by email from seed data
- Analyze user's recent activity types (last 2–3 activities or all if fewer)
- Match the first suggestion's focus to user's declared `fitnessGoal` or most recent activity type
- For each suggestion, include `title`, `focus`, `difficulty`, and `reason` explaining why it matches the user's pattern
- Return 404 if email not found in seeded users

### Presentation tier (React pages and components)

**Pages** (each in `octofit-tracker/frontend/src/pages/`):
- `/activities`: List activities by user; button/form to create activity with `userId`, `teamId`, `type`, `minutes`; validates required fields
- `/teams`: List teams with member count; button/form to create team with `name` and `mascot`
- `/leaderboard`: Display ranked teams with `rank`, `teamName`, `totalPoints` in sorted order
- `/workouts`: Input field for user email; display personalized workout suggestions with `title`, `focus`, `difficulty`, `reason`

**Common UI patterns:**
- Loading state: role="status" announcement while API request is pending (shown during data fetch)
- Empty state: Meaningful message when no data exists (e.g., "No activities yet")
- Error handling: Alert component with accessible role and message when API fails (non-200 response)
- Responsive design: Bootstrap classes for mobile/tablet/desktop layouts

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`

### Phase 1: Data tier (unit tests for schemas)
**Command:** `npm run test:data --prefix octofit-tracker/backend`

Runs `tests/data.contract.test.ts`. Each test validates schema structure via `validateSync()`:

1. **User schema validation** (MUST PASS FIRST):
   - Reject empty User with errors on `name`, `email`, `fitnessGoal`
   - Accept User with all three fields populated

2. **Team schema validation**:
   - Reject empty Team with errors on `name`, `mascot`
   - Accept Team with both fields; members array defaults to empty

3. **Activity schema validation**:
   - Reject empty Activity with errors on `type`, `user`, `team`
   - Accept Activity with all required fields; `points` and `occurredAt` are computed/defaulted

4. **Workout schema validation**:
   - Reject empty Workout with errors on `focus`, `minutes`, `difficulty`
   - Accept Workout with all required fields including `title`

**Success criteria:** All 5 tests pass; no schema validation errors leak outside validateSync().

---

### Phase 2: API integration tests (endpoint contracts and validation)
**Command:** `npm run test:api --prefix octofit-tracker/backend`

Runs `tests/api.contract.test.ts`. Uses seeded data and HTTP assertions:

1. **Activity endpoints**:
   - `POST /api/activities` with invalid userId/teamId returns **400** (not 500 or 501)
   - `POST /api/activities` with valid data returns **201**; response includes computed `points` and `occurredAt`
   - `GET /api/activities` returns **200** with array of activities populated with user and team details

2. **Team endpoints**:
   - `POST /api/teams` without `name` returns **400** (not 501)
   - `POST /api/teams` with `name` and `mascot` returns **201**; response includes members array (empty or populated)
   - `GET /api/teams` returns **200** with array of teams; members are populated as User objects (not just IDs)

3. **Leaderboard endpoint**:
   - `GET /api/leaderboard` returns **200** with object: `{ leaderboard: [...] }`
   - Leaderboard entries are sorted by `totalPoints` descending (highest first)
   - Each entry has `rank` (1-based, sequential), `teamName`, `totalPoints` matching sum of seeded activities

4. **Workout suggestions endpoint**:
   - `GET /api/workouts/suggestions/:userEmail` for seeded user returns **200**
   - First suggestion's `focus` matches user's `fitnessGoal` or recent activity type
   - Each suggestion includes `title`, `focus`, `difficulty`, **and `reason`** (string matching pattern like /run|endurance|activity/i)
   - `GET /api/workouts/suggestions/:unknownEmail` returns **404** (not 500)

**Success criteria:** All 4 tests pass; all endpoint responses match contract exactly (status, schema, field values).

---

### Phase 3: Frontend component tests (pages and UI patterns)
**Command:** `npm test --prefix octofit-tracker/frontend`

Runs `tests/app.contract.test.tsx`. Uses React Testing Library with DOM queries:

1. **Data rendering** (integration with mocked API):
   - Activities page renders data from `/api/activities` (text: /run/i or similar activity type)
   - Teams page renders data from `/api/teams` (team names visible)
   - Leaderboard page renders data from `/api/leaderboard` (rank, team names, points)
   - Workouts page renders data from `/api/workouts/suggestions/:userEmail` (workout titles, reasons)

2. **Loading states** (async data fetch):
   - Each page announces `role="status"` message while API request is pending
   - Announcement disappears when data loads or error occurs

3. **Empty states** (no data returned):
   - Activities page shows meaningful empty message (e.g., "No activities yet")
   - Teams page shows meaningful empty message
   - Leaderboard page shows meaningful empty message
   - Workouts page shows empty state before user enters email or if no suggestions available

4. **Error handling** (failed API requests):
   - Activities page shows accessible alert (`role="alert"`) with error message when API fails
   - Teams page shows accessible alert with error message
   - Leaderboard page shows accessible alert with error message
   - Workouts page shows accessible alert with error message

**Success criteria:** All 15 tests pass; UI correctly displays mocked API data, handles async states, and announces errors accessibly.

---

### Execution order and integration criteria

**Run tests in this exact order:**
1. `npm run test:data --prefix octofit-tracker/backend` — Must pass before proceeding to Phase 2
   - Schemas are the foundation; without valid schemas, API tests cannot run
2. `npm run test:api --prefix octofit-tracker/backend` — Must pass before proceeding to Phase 3
   - Endpoints implement the contract; without working endpoints, frontend tests cannot mock real behavior
3. `npm test --prefix octofit-tracker/frontend` — Validates presentation layer consumes API contract correctly

**Build verification** (after all tests pass):
- `npm run build --prefix octofit-tracker/backend` — TypeScript compilation succeeds
- `npm run build --prefix octofit-tracker/frontend` — React build succeeds, no dead code warnings

**Success criteria for entire implementation:**
- All 5 data-tier tests pass ✅
- All 4 API-tier tests pass ✅
- All 15 frontend-tier tests pass ✅
- Both builds complete without errors ✅
- No console errors or warnings from missing validation/error handling ✅
