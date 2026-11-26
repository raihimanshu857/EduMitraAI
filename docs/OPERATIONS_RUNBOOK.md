# Operations runbook

Check /health/live for process availability and /health/ready for an actual MongoDB ping and Redis ping. A 503 readiness result should remove that instance from traffic. Check the configured database name, replica-set topology and migrations before restarting.

Use the response X-Request-Id to correlate an API error with structured logs. Monitor elapsedMs, 5xx rates, connection failures and provider timeouts. Configure SENTRY_DSN in staging and trigger a controlled application error to verify delivery. The API excludes default PII.

Check the worker process separately from API readiness. Inspect the admin job-health view, failed-job logs, mail delivery records and oldest outstanding jobs. For stale payments, compare provider state, the local order and reconciliation work. Use provider references and replay-safe reconciliation. Direct database grants bypass fulfillment checks.

During an incident, record the release digest, affected time range, request IDs and queue backlog. Redact user content and credentials. Restore service in staging first and verify a complete learner journey before returning production traffic.

