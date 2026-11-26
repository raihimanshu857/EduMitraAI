# Deployment

Use separate staging and production databases, Redis instances, provider accounts, secrets and HTTPS origins. Keep the browser and API on the same site for refresh-cookie delivery. Restrict direct access to the origin when a trusted reverse proxy is configured.

1. Install with `pnpm install --frozen-lockfile`. Run the CI workflow on the release revision. Keep the resulting artifacts and previous image digests.
2. Build the Node image with `docker build --target production -f infrastructure/Dockerfile -t edumitra-services .`. Build the static frontend with the `web` target. Its Nginx configuration expects an upstream named `api` on port 4000. For standalone static hosting, configure SPA fallback to index.html and supply VITE_API_ORIGIN at build time.
3. Inject service secrets at runtime. Run `node dist/scripts/database.js migrate` once against the target database. Confirm all collections and indexes were created.
4. Start the API with `node dist/apps/api/src/server.js` and the worker separately with `node dist/apps/worker/src/main.js`. Route traffic only after /health/ready returns 200. Configure the ingress to forward WebSocket upgrades, disable SSE buffering, and allow long-lived connections.
5. Register the exact HTTPS Google callback and Razorpay webhook paths listed in the README and API reference. Verify the Resend sender. Exercise staging enrollment, streamed tutoring, upload and test-mode payment before promoting the same artifacts.

Production promotion is an operator action. Local Compose is a development stack. Container and hosted staging execution require a Docker engine and provider environment.

## Vercel frontend

Import the GitHub repository with the project root set to `.`. The root `vercel.json` builds the web workspace and serves React Router deep links. Set `VITE_API_ORIGIN` to the public HTTPS origin of the Express API before building. Configure `FRONTEND_URL` on the API to match the deployed frontend origin. For cookie-based sessions, use frontend and API subdomains of the same site. Run the API and BullMQ worker on container hosting with MongoDB and Redis. Check API readiness and test sign-in, refresh and Socket.IO from the deployed frontend.

