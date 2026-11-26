# Backup and restore

Enable Atlas continuous backups for the target replica set. Restrict snapshot administration to the operations role. Record the application version, database name, snapshot time and recovery objective. Protect Cloudinary assets and signing/configuration secrets separately. Redis queues and reconciliation records require a separate recovery plan.

For a rehearsal, restore the selected snapshot to a **new isolated cluster**. Disconnect outbound email, payment and job consumers before connecting any process. Use staging credentials scoped to the restored cluster. Run the matching version of the migrations. Compare document counts, unique indexes, enrollment ownership, submitted grades, payment links and certificate serials with the snapshot manifest.

Start the matching API and test readiness and read-only sample lookups. Start the worker only after reviewing queued provider actions. Record measured restore duration and data loss against the intended objectives. Production cutover requires operator authorization. No hosted snapshot or recovery time was verified locally.

