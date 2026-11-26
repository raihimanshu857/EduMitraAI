# EduMitra architecture

## Requests and trust boundaries

Vite serves React during development. The production web image serves static assets and forwards /api to Express. Shared Zod operations describe method, route, input, query, access policy, output and status. The API validates inputs before dispatch, checks the actor against current account and session records, runs mutations inside a Mongoose transaction, projects the result through its response schema, then commits. Cookie changes run after commit. Request IDs connect error responses to structured Pino logs.

The browser keeps its access token in Zustand memory. The API stores only a SHA-256 digest of each random refresh token. Tokens rotate under an HttpOnly cookie scoped to auth routes. Revocation takes effect on the next protected request. A shared promise coordinates refresh within a tab and Web Locks serialize refresh across supporting tabs. TanStack Query caches workspace reads by user. React Hook Form submits account actions through the typed client.

Google uses state bound to an HttpOnly browser cookie, a one-use Redis record, PKCE, a nonce and verified ID-token claims. Matching an existing email requires using the existing sign-in method. Public registration supports students and instructors. Verification and approved instructor status are separate checks.

## Domain boundaries

| Area       | Responsibilities                                                                            |
| ---------- | ------------------------------------------------------------------------------------------- |
| core       | Express lifecycle, validation, dependencies, errors, pagination, logging and OpenAPI        |
| identity   | Registration, verification, OAuth, recovery, session revocation and profile access          |
| catalog    | Draft ownership, review, publishing, search, curriculum, media and reviews                  |
| learning   | Free enrollment, event deduplication, completion, XP, bookmarks and notes                   |
| assessment | Question banks, timed attempts, private answer keys, scoring, submissions and grades        |
| admin      | Instructor approval, account and enrollment status, moderation, audit and platform settings |
| worker     | BullMQ scheduler and transactional mail outbox with retry and expiring leases               |

Each domain route acts as its HTTP controller. Shared repositories and access services centralize pagination, resource ownership and enrollment checks. Domain schemas and indexes live under apps/api/src/db. The API has no generic model mutation or arbitrary query endpoint. Public course results contain curated metadata. Learners fetch lesson bodies through authenticated, prerequisite-aware routes. Media access returns short-lived authenticated download links.

MongoDB owns durable state. Redis supplies distributed authentication rate limits, OAuth state and BullMQ coordination. Worker retries use a durable MongoDB lease and a stable Resend idempotency key. Development writes each message to a file named after the job. Local and hosted database connection failures surface as startup errors or failing readiness. Socket.IO authenticates a connection before assigning its per-user room. Phase 2 distributes committed notification and discussion IDs to API replicas using Redis pub/sub. Each API rechecks the recipient before emission.

## Operations

Run the database baseline before either service. MongoDB transactions require a replica set or sharded deployment. The API startup checks the topology and migration marker. Configure credentials through environment variables or a secret manager. Scale API and worker processes independently. The durable outbox lets another worker resume after a lease expires. Production TLS termination, backups, Atlas network access and Redis authentication belong to the deployment environment.

## Phase 2 services

The advanced modules share Phase 1's identity, course lifecycle and enrollments. Course publication queues indexing. Quiz grading records skill evidence. Completion and grading independently schedule a certificate eligibility check. Payment fulfillment, XP, notices and the corresponding work records commit alongside their business records. External provider calls execute outside retryable MongoDB transactions.

| Background work                 | Trigger and durability                                                                                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recommendation recalculation    | Evidence, preferences and completion create deduplicated MongoDB work records. Reads also calculate a current ranking.                                                                |
| Revision reminders              | The periodic worker evaluates due revisions and deduplicates each reminder by schedule and local calendar date.                                                                       |
| Content ingestion and embedding | Publication and backfill schedule a job that embeds content before atomically replacing its chunks.                                                                                   |
| Analytics aggregation           | Periodic refresh builds a Redis dashboard snapshot. New reads observe a generation-keyed cache with a 30-second TTL. API mutations and webhook fulfillment invalidate its generation. |
| Payment reconciliation          | The worker fetches provider state for open orders and recently updated transactions. It also checks subscription expiry and cancellation.                                             |
| Certificates and achievements   | The worker checks completed lessons and a 70% pass threshold on every active quiz and assignment. Unique award keys make reprocessing safe.                                           |
| Notification delivery           | The worker publishes a persisted notification ID. REST retains the authoritative body and read state.                                                                                 |
| Transactional email             | The existing mail queue delivers verification, recovery, welcome, enrollment, payment, approval, revision and completion messages through Resend or local file mail.                  |

Work records have leases, bounded exponential retries, terminal failure status and an administrator monitoring endpoint at /api/v1/admin/jobs. Socket messages carry only record IDs. JWT expiry disconnects sockets. Clients rejoin authorized rooms and recover missed events through REST. Notifications support ObjectId cursor pagination.

## Privacy and analytics

The student deletion endpoint requires an authenticated student and explicit deletion confirmation. It revokes sessions, anonymizes account identity, removes learning and conversation history and archives authored discussions and certificates. Active subscriptions must first be cancelled. Financial and audit references remain under a pseudonymous internal ID. The retention worker purges old messages and usage records. Configure retention for the deployment before enabling deletion for end users.

Student activity and insights cover the trailing seven days, with local calendar grouping. Quiz mean includes submitted attempts. Instructor scope derives from course ownership. Completion rates divide completed enrollments by non-revoked enrollments. Verified revenue is in integer minor units per currency and deducts recorded refunds. Dashboard active students have recent learning events. Active instructors are currently approved, enabled instructor accounts. All metrics originate in MongoDB.

The UI service layer exposes the shared JSON operations, authenticated PDF download, cancellable tutor SSE and reconnecting Socket.IO subscriptions. Phase 3 user interface work has not started.

## Phase 3 browser architecture

Vite serves the React application. Public pages read published course metadata, syllabus titles and subscription offers. The course-content API separately checks enrollment, ownership or administrator access before returning lesson bodies and signed media links. Contact submissions persist in the administrator inbox. The public contact endpoint uses Redis rate limiting.

The role workspace restores its session from an HTTP-only refresh cookie. Access tokens stay in memory. TanStack Query owns server data and coordinates invalidation after mutations. Socket.IO notifications refresh entitlement, receipt and reward queries. Closing the workspace releases its connection. Course discussion rooms join through a separate authorization check.

Student activity flows from lessons and assessments to learning evidence, recommendations and credentials. The player records idempotent progress events. Mitra streams course-grounded responses, supports cancellation and renders Markdown without raw HTML. Course authors receive revision conflicts when another saved change invalidates an autosave. Reordering checks the full module membership before committing all lesson positions in a database transaction.

Razorpay checkout uses gateway-provided plan prices. The application displays receipts from the server and relies on verified payment or webhook processing for enrollment. The production billing and media adapters continue to require their respective provider credentials.

Run `pnpm migrate` before starting the updated API or worker. Migration 003 creates the contact inbox and account search index in existing databases.

Public account screens, animation features and the 3D renderer load on demand. Request completion logs include a correlation identifier, status and elapsed milliseconds. The syllabus handler groups active lessons by module in one pass after two scoped queries.

