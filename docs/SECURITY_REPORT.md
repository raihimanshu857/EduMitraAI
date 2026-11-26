# Application security review · 26 November 2026

| Control | Evidence and remaining exposure |
|---|---|
| Authentication and sessions | Integration tests exercise password verification, rotation, replay rejection, revocation and session restoration. Production settings require HTTPS. Confirm cookie delivery and proxy-hop configuration at the actual ingress. |
| Object and role permissions | Route policies and course access checks scope draft management, administrative changes, student submissions and private notes. Tests exercised cross-account denials. Signed media access requires a hosted upload and retrieval check. |
| Input and output | Shared Zod contracts validate inputs and project public responses. Hidden password, token and answer fields have schema protections. Lesson HTML is sanitized on write and rendered with an element allowlist. Protected mutations require the application header and accepted origin. |
| AI and retrieval | Local test providers exercise scoped retrieval, SSE completion, quota accounting, persisted conversation history and failure handling. Provider moderation quality and adversarial robustness require further evaluation against the configured model. |
| Payments | The server calculates prices, checks signatures and consults provider state. A browser test covered a captured charge, signed webhook, receipt, refund and enrollment revocation. No live charge occurred. |
| Logging | Pino redacts token, authorization, cookie and password fields. Request completion records the request ID, method, status and elapsed time. Sentry delivery remains externally unverified. |
| Dependencies | `corepack.cmd pnpm audit --prod --audit-level high` exited 0 and reported no known vulnerabilities for the tested runtime dependency tree. Advisory results are time-dependent. |

Local evidence covers selected access-control and integrity boundaries. A full independent penetration assessment, hosted secret rotation, ingress trust and third-party account configuration remain release risks. No critical or high finding was confirmed by the executed checks.

