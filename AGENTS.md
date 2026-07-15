# AGENTS.md

## Purpose

This file is a practical guide for coding agents working in this repository. It is based on observed code/config in the repo (not design intent).

## Repository Snapshot

- Monorepo with:
  - `backend/`: FastAPI + SQLAlchemy + agent system
  - `frontend/`: React + TypeScript + Vite + Zustand
  - `docs/`: architecture and source-of-truth docs
  - `.github/workflows/`: CI/CD and deploy workflows
- Primary runtime stack (observed): PostgreSQL + Redis + FastAPI + WebSocket + React frontend.

## Rule / Instruction Files Found

- `CLAUDE.md` (project-specific development guidance and commands)
- `docs/SOURCE_OF_TRUTH.md` (explicitly says code-verified behavior)
- `docs/AGENTS.md` exists but documents in-product AI personalities/capabilities, not contributor workflow.

No `.cursor/rules/*.md`, `.cursorrules`, or `.github/copilot-instructions.md` were found.

## Authoritative References

When docs conflict, prefer:

1. `backend/main.py`
2. `backend/api/routes.py` and `backend/api/auth_routes.py`
3. `backend/database/models.py` + CRUD code
4. `docker-compose.local.yml` + startup scripts
5. `frontend/src/utils/api.ts` + `frontend/src/stores/webSocketStore.ts`
6. `docs/SOURCE_OF_TRUTH.md`

## Essential Commands

### Top-level local/dev

```bash
./start-local.sh
./start-native.sh
./reset-local.sh
./setup-venv.sh
```

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
python database/run_migrations.py
pytest
python run_tests.py
```

### Backend targeted tests (observed in CI)

```bash
cd backend
python -m pytest tests/test_https_enforcement.py tests/test_admin_permissions_unit.py -v --tb=short
```

### Frontend

```bash
cd frontend
npm install
npm run dev
npm run test
npm run lint
npm run type-check
npm run build
```

### Docker local stack

```bash
docker compose -f docker-compose.local.yml up -d
docker compose -f docker-compose.local.yml logs -f
docker compose -f docker-compose.local.yml down
docker compose -f docker-compose.local.yml build
```

## CI Signals (What the repo actually runs)

From `.github/workflows/ci.yml`:

- Backend: installs `backend/requirements.txt`, then runs smoke tests:
  - `python -m pytest tests/test_https_enforcement.py tests/test_admin_permissions_unit.py -v --tb=short`
- Frontend:
  - `npm ci`
  - `npm run lint`
  - `npm run test -- --run`
  - `npm run build`
- Extra Python syntax check via `python -m py_compile ...`

## Code Organization

### Backend

- Entry point: `backend/main.py`
- API routers: `backend/api/`
  - `routes.py` (core API)
  - `auth_routes.py` (auth/user endpoints)
- Agent framework: `backend/agents/`
  - `base_agent.py` defines `BaseAgent`, `AgentMessage`, and registry mechanics
- Services: `backend/services/` (AI, embeddings, auth, audio, etc.)
- Data layer: `backend/database/` (models, CRUD, migrations)
- Tasks/schedulers: `backend/tasks/`, `backend/scheduler/`
- Tests: `backend/tests/`

### Frontend

- Entry point: `frontend/src/main.tsx`
- App routes: `frontend/src/App.tsx`
- API client: `frontend/src/utils/api.ts`
- State stores: `frontend/src/stores/` (Zustand + persist)
- Pages/components under `frontend/src/pages` and `frontend/src/components`

## Runtime and API Patterns

- FastAPI app mounts routers under `/api` in `backend/main.py`.
- WebSocket endpoint is `/api/ws`.
- Route handlers in `backend/api/routes.py` use dependency injection (`Depends(...)`) and frequently raise `HTTPException` with validation.
- Core agents always registered in `routes.py`:
  - `listener`, `classifier`, `semantic`
- Optional runtime agents are registered with safe import + warning on failure:
  - `expander`, `proposer`, `reviewer`, `visualizer`, `meta`

## Conventions Observed

### Python

- Type hints are common in API/services.
- Logging via module loggers (`logging.getLogger(...)`).
- Defensive import pattern is used in several files:
  - try relative imports first, fallback to script-style absolute imports.
- Naming style is `snake_case`.

### TypeScript/React

- Zustand stores centralize side effects and async API calls.
- API contracts preserve backend snake_case fields (e.g., `source_type`, `urgency_score`) instead of converting to camelCase.
- Axios instance/interceptors live in `frontend/src/utils/api.ts`.

## Testing Patterns

### Backend tests

- `backend/pytest.ini` config:
  - `testpaths = tests`
  - strict markers enabled
  - markers: `slow`, `integration`, `unit`, `asyncio`
- `backend/tests/conftest.py`:
  - Uses in-memory SQLite by default unless `TEST_DATABASE_URL` is set.
  - Compiles PostgreSQL `ARRAY` columns as `JSON` for SQLite test compatibility.
  - Overrides FastAPI DB/auth dependencies in `TestClient` fixture.
  - Clears `agent_registry.agents` before/after each test (`autouse` fixture).

### Frontend tests

- Vitest is used (`npm run test`).
- Example: `frontend/src/stores/authStore.test.ts` uses module mocking (`vi.doMock`) and localStorage stubs.

## Environment and Configuration Gotchas

- `CORS_ORIGINS` is parsed at import time in `backend/main.py` and must be valid non-empty JSON array; invalid/missing values can fail startup.
- In production (`ENVIRONMENT=production`), backend enforces stronger checks in `backend/main.py`:
  - `SECRET_KEY` required, must be non-placeholder and length >= 32
  - `CORS_ORIGINS` required
  - at least one AI key required (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `OPENROUTER_API_KEY`)
- HTTPS redirect middleware is enabled in production when `FORCE_HTTPS=true` (default true there).
- System action endpoints are permission-gated by:
  - `ENABLE_SYSTEM_ACTIONS=true`
  - username included in `SYSTEM_ACTION_USERS`
- `backend/api/routes.py` contains compose/env resolution with fixed fallback paths including `/home/mark/Dreamcatcher/...`; be careful when running from other filesystem locations.

## AI Service Behavior Gotchas

From `backend/services/ai_service.py`:

- AI clients are optional and initialized from env keys.
- `DEFAULT_AI_MODEL` is runtime-synced to an available model; unavailable default gets replaced.
- Supports OpenRouter model prefix `openrouter/...` and dynamic OpenRouter model catalog caching.
- Has retries, fallback model chains, and typed error categories (`AIServiceRateLimitError`, auth/quota/unavailable errors).

## Frontend/Backend URL Resolution

From `frontend/src/utils/api.ts`:

- API base URL resolution order:
  1. `VITE_API_URL`
  2. `${window.location.origin}/api`
  3. `http://localhost:8000/api` (non-browser fallback)

## Practical Workflow for Agents

1. Read `docs/SOURCE_OF_TRUTH.md` and target files before changing behavior.
2. For backend changes, run focused pytest targets first, then broader backend tests.
3. For frontend changes, run `npm run lint`, relevant `npm run test -- --run`, then `npm run build`.
4. Preserve existing snake_case API contracts used by frontend stores and backend responses.
5. If touching startup/config code, verify env assumptions (`CORS_ORIGINS`, AI keys, system-action flags).

## Deploy/Operations Pointers

- Local Docker workflow uses `docker-compose.local.yml` and `start-local.sh`.
- Production/staging CI deploy workflow is in `.github/workflows/deploy.yml` (build/push images + generated compose manifests).
- `deploy.sh` and `scripts/preflight-production.sh` are referenced by top-level docs for production deployment.
