# EduMitra engineering rules

- Implement actual working code directly in the repository.
- Do not merely provide code snippets or implementation suggestions.
- Inspect existing files before modifying them.
- Preserve existing working functionality and user changes.
- Never represent placeholder functionality as complete.
- Never use hardcoded production data.
- Never create fake API success responses.
- Never expose credentials or secrets.
- Every frontend action requiring persistence must communicate with a real backend API.
- Every API must implement appropriate authentication, authorization, validation, and error handling.
- Maintain shared TypeScript contracts between frontend and backend.
- Use strict TypeScript.
- Use reusable and modular architecture.
- Use compatible stable dependency versions and maintain a lockfile.
- Do not silently ignore errors.
- Never disable security checks to make tests pass.
- Do not execute destructive commands without authorization.
- Never fabricate test results.
- Clearly distinguish development adapters from real external integrations.
- Run relevant tests, linting, type checking, and builds after implementation.
- Fix discovered issues before declaring a phase complete.
- Maintain docs/PROJECT_STATUS.md, docs/ARCHITECTURE.md, and docs/API_CONTRACTS.md.
- Do not begin the next phase automatically.
- Record release checks against the tested revision and distinguish local adapters from hosted verification in docs/FINAL_PROJECT_REPORT.md.

