# Quality verification · 26 November 2026

The isolated stack used MongoDB 8.3.4, Redis, a real API and worker, and Chrome. Test-only provider adapters operate at the AI and payment boundaries. No hosted credentials were needed for the following checks.

| Command executed from repository root | Evidence |
|---|---|
| `corepack.cmd pnpm exec vitest run --coverage` | 36 tests passed in 110.16 s. V8 reported 90.33% line and statement coverage, 79.62% branch coverage and 82.39% function coverage across API, worker and shared TypeScript sources. Child-process coverage can differ from in-process coverage. |
| `corepack.cmd pnpm test:e2e` | 11 of 11 passed in 1.7 minutes. This run covered signed test checkout and refund, revoked enrollment, grading and persisted feedback, retry after a catalog 503, and a protected page redirect after session revocation. The curriculum query returned records and used the `courseId_1_position_1` index. |
| `corepack.cmd pnpm exec playwright test tests/browser/audit.spec.ts` | Five public pages scanned with automated WCAG A/AA rules plus keyboard skip-link checks. Local catalog latency recorded. |
| `corepack.cmd pnpm exec playwright test -g dashboards` | All three overview dashboards scanned at mobile and desktop widths after the grid sizing fix. |
| `corepack.cmd pnpm typecheck`, `corepack.cmd pnpm lint`, `corepack.cmd pnpm build` | All three commands exited 0. The build compiled the API, worker, scripts and web client. The client emits an advisory for the lazy 3D chunk. |
| `corepack.cmd pnpm run docs` | Exited 0. Generated references for 152 typed JSON operations and 58 database models. |

The existing responsive audit exercises public routes at 390, 768, 1280 and 1600 px. Automated scans cover sampled pages and states. Manual screen-reader testing, all interactive combinations, hardware GPU certification, hosted media delivery and production device testing remain open.

An initial extended run passed 10 of 11 browser tests. The simulated outage ended before the catalog displayed its error. The fixture now holds the 503 until the error appears, then restores the real API before the user clicks Retry. The complete rerun passed. Vite logged intermittent development WebSocket proxy resets during account navigation. Hosted connection stability remains open.
