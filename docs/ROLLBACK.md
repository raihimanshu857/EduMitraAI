# Rollback

Record the current and previous web, API and worker image digests, environment revision and latest restorable database snapshot before promotion. If readiness, checkout or authentication regresses, stop the rollout and drain new worker jobs. Keep signed webhook deliveries recoverable.

Roll back application binaries only when the previous version can read the current schema. Deploy the previous worker/API pair and matching web bundle. Confirm readiness, cookie rotation, enrollment, receipt retrieval and backlog processing. Review reconciliation before reopening checkout.

For incompatible data changes, restore to a separate environment following BACKUP_RESTORE.md. Reconcile transactions and webhook events received after the snapshot before approving traffic cutover. Rehearse with staging provider accounts and document the observed recovery time.

