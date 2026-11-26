# EduMitra

EduMitra implements identity, course management, assessments, adaptive learning, Mitra AI, payments, discussions, certificates and analytics. The React client provides a public catalog, account flows and student, instructor and administrator workspaces. The API and worker share a MongoDB replica set and Redis.

## Run locally

Install Node 24, Corepack and Docker Compose. From the repository root, run the following in PowerShell.

```powershell
corepack enable
corepack pnpm install --frozen-lockfile
Copy-Item .env.example .env
```

Set JWT_SECRET in your private environment to at least 40 random characters. Configure SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create a development administrator. The password must contain at least 12 characters. Keep credentials and generated mail outside any shared or publicly accessible folder.

```powershell
docker compose up --build -d
docker compose run --rm migrate node dist/scripts/database.js seed
```

Open the web client at `http://localhost:5173`, Swagger at `http://localhost:4000/docs`, and readiness at `http://localhost:4000/health/ready`. Compose initializes a single-node replica set, applies migrations, then starts the API, worker and web server. MongoDB and Redis retain data in named volumes. With MAIL_MODE=file, the worker writes real verification and reset links to the git-ignored `.dev-mail` directory. This adapter is for local development.

For host-based development, start a MongoDB replica set and Redis at the addresses in .env. Run `corepack pnpm migrate`, optionally `corepack pnpm seed`, then `corepack pnpm dev`. Host Vite proxies /api to port 4000. Set API_PROXY_TARGET when changing that port. Production builds use same-origin API routing by default. VITE_API_ORIGIN can select a separately hosted, same-site API at build time.

## Commands

| Command                     | Purpose                                                                   |
| --------------------------- | ------------------------------------------------------------------------- |
| pnpm dev                    | Start API, worker and Vite with watch mode                                |
| pnpm build                  | Compile backend, worker and scripts, then build the frontend              |
| pnpm typecheck / pnpm lint  | Strict TypeScript and ESLint                                              |
| pnpm test                   | Unit, contract and isolated real-service integration tests                |
| pnpm test:e2e               | Playwright browser navigation and full account lifecycle                  |
| pnpm run docs               | Regenerate OpenAPI, API reference, database reference and endpoint matrix |
| pnpm migrate / pnpm indexes | Apply the baseline or ensure declared indexes                             |
| pnpm seed                   | Bootstrap a development administrator from private environment values     |

The integration suite launches its own mongod replica set and redis-server on loopback and tears them down. Supply REDIS_SERVER_BIN if Redis is outside PATH. MONGOMS_SYSTEM_BINARY selects an installed mongod. Without it, the test harness downloads a real MongoDB binary. For Playwright, install Chromium with `pnpm exec playwright install chromium` or set CHROMIUM_BIN to a compatible local executable.

## Production configuration

Use a restricted Atlas database user, a replica-set-capable cluster, authenticated Redis, HTTPS frontend and API origins, and MAIL_MODE=resend. Supply RESEND_API_KEY and a verified MAIL_FROM. Register BACKEND_URL/api/v1/auth/google/callback with Google. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable browser sign-in. Configure Cloudinary credentials and a signed upload preset restricted to permitted formats and size limits. Use separate provider environments for staging and production. Keep the API and frontend on the same site for the Lax refresh cookie. Configure TRUST_PROXY_HOPS only for the actual trusted reverse-proxy chain.

Run migrations before releasing the API or worker. For the first production administrator, inject BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD into a single operator process and run `node dist/scripts/bootstrap-admin.js`. The command records an audit event and refuses to promote an existing account or run after an administrator exists. Remove those two variables from the operator environment after use. Build the Docker production target for the Node services and the web target for the static client. Configure SENTRY_DSN for error reporting. The production process refuses file mail and insecure origins. Configure OpenAI, Atlas Vector Search and Razorpay for the hosted Phase 2 integrations. Run `pnpm migrate` before each release. The current client includes role-specific workspaces, streaming tutoring and provider-backed checkout.

## Project references

- [Phase status and verification](docs/PROJECT_STATUS.md)
- [Architecture and service boundaries](docs/ARCHITECTURE.md)
- [Database models and indexes](docs/DATABASE.md)
- [API contracts](docs/API_CONTRACTS.md)
- [Endpoint integration matrix](docs/INTEGRATION_MATRIX.md)
- [OpenAPI document](docs/openapi.json)

## Phase 2 operations

- [Adaptive learning and simulations](docs/ADAPTIVE_LEARNING.md)
- [Mitra AI provider, indexing and usage](docs/AI_ARCHITECTURE.md)
- [Checkout, reconciliation and refunds](docs/PAYMENT_ARCHITECTURE.md)

Configure the signed Razorpay webhook over HTTPS. Run `pnpm run vector:index` against Atlas and `pnpm run rag:reindex` after its index is ready. The optional hosted providers have no production mock fallback. Run the same root test commands for both phases.

## Screens and final acceptance

![Desktop learning platform](docs/screenshots/landing-desktop.png)

[Mobile screen](docs/screenshots/landing-mobile.png) · [Student workspace](docs/screenshots/learning-workspace.png)

The [final engineering report](docs/FINAL_PROJECT_REPORT.md) links release evidence, provider dependencies and operator procedures. Use `pnpm exec vitest run --coverage` for backend and shared contract coverage. Run `pnpm test:e2e` for browser workflows and accessibility checks.

