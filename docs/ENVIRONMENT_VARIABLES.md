# Environment configuration

The service validates configuration on import in packages/config/src/env.ts and advanced.ts. Keep secret values in the host secret manager. Vite variables are public and embedded during the build. The browser uses VITE_API_ORIGIN or same-origin requests. API_PROXY_TARGET configures the local Vite proxy.

| Group | Variables | Purpose |
|---|---|---|
| Runtime | `NODE_ENV`, `FRONTEND_URL`, `BACKEND_URL`, `PORT`, `TRUST_PROXY_HOPS` | Origins, port, mode and verified proxy hop count |
| Storage and identity | `MONGODB_URI`, `MONGODB_DATABASE`, `REDIS_URL`, `JWT_SECRET` | Replica set and database, Redis connection and signing secret |
| Mail and OAuth | `MAIL_MODE`, `RESEND_API_KEY`, `MAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Sender identity, delivery mode and Google sign-in |
| Media | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET` | Signed authenticated uploads |
| AI and retrieval | `OPENAI_API_KEY`, `OPENAI_MODEL`, `ATLAS_VECTOR_INDEX`, `OPENAI_EMBED_MODEL`, `OPENAI_MODERATION_MODEL`, `EMBED_DIMENSIONS`, `AI_OUTPUT_TOKENS`, `AI_DAILY_TOKENS`, `AI_INPUT_USD_PER_MILLION`, `AI_OUTPUT_USD_PER_MILLION`, `AI_RETENTION_DAYS` | Provider model selection, limits, usage accounting and vector index |
| Commerce | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_MONTHLY_PLAN`, `RAZORPAY_YEARLY_PLAN` | Gateway authentication, webhook verification and configured plan IDs |
| Learning | `MASTERY_TARGET`, `XP_LESSON`, `XP_LEVEL`, `REWARD_BADGE_XP` | Mastery thresholds and reward parameters |
| Operations | `SENTRY_DSN`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Error reporting and single-use administrator provisioning |

Production requires HTTPS browser/API origins and Resend credentials. Use test-mode Razorpay keys in staging. Test harness overrides include CHROMIUM_BIN, REDIS_SERVER_BIN and MONGOMS_SYSTEM_BINARY. Keep all three pointed at trusted local binaries.

