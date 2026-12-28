# Security notes

## Secrets and environment handling

- All configuration comes from `.env.local` (client) and `backend/.env` (server). Both are ignored by `.gitignore`; only `.env.example` and `backend/.env.example` are committed.
- `backend/.env` and `src/process.env` were removed from the working tree. **The values remain in earlier Git commits.** Rotate the exposed Retell API key immediately and treat any other value in those files as compromised. If policy requires removing them from history, use `git filter-repo` or BFG Repo-Cleaner and coordinate a force-push with all collaborators.
- Firebase web API keys (`VITE_FIREBASE_API_KEY`) are public identifiers, not secrets. Restrict them in Google Cloud Console by HTTP referrer and API, and configure Firebase Authentication authorized domains. The real access control is in Firestore, Storage, and RTDB rules.
- `RETELL_API_KEY`, service-account JSON files, and any future reCAPTCHA secret must never be prefixed with `VITE_` or placed in `src/`, `index.html`, or `public/`.
- `backend/server.cjs` uses `dotenv` with an explicit `backend/.env` path; `scripts/set-claim.mjs` loads the same file before initializing the Admin SDK.
- No placeholder reCAPTCHA key is shipped. If reCAPTCHA is added, expose only the site key to the browser and verify the secret server-side.

## Authentication and authorization

- `AuthProvider` is the single `onAuthStateChanged` listener. It normalizes custom claims into roles and exposes `refreshClaims`, `getIdToken`, and `signOutUser`.
- `RequireAuth` and `RequireRole` improve UX, but they are **not** security boundaries. Firestore, Storage, RTDB, and Admin SDK checks enforce access.
- Grant roles with `npm run claim:role -- <uid> <admin|police|parkingAdmin>`. The user must refresh their ID token.
- `POST /api/police/login` is an optional shared login for police kiosks: any officer ID is accepted and the shared password comes from `backend/.env` (`POLICE_PASSWORD`); the endpoint is rate-limited, the comparison is timing-safe, and success mints a Firebase custom token for `POLICE_AUTH_UID` — an account that must already carry the `police` claim. The entered officer ID rides on the token for audit visibility. No secret ships to the browser and Firestore rules still enforce the role on every write. Per-officer accounts remain preferred for production.
- `/api/speedo-ai-text` and `/api/ratings` verify Firebase ID tokens with `firebase-admin/auth` before doing any privileged work.
- Ratings are written only by the Admin SDK inside a transaction. Clients cannot write `/ratings/*`.
- Rider verification is stored in `users/{uid}` and mirrored to `riderProfiles/{uid}`; only police/admins may change the status, and route creation rules require `verified`.

## Rules and data isolation

- [`firestore.rules`](../firestore.rules) validates document schemas, ownership, allowed field updates, ride-status transitions, seat availability, and role claims.
- `rideRequestLocks` allow a signed-in user to read a missing lock for transaction checks, but only the owning passenger may create or update a lock with a matching `passengerId`.
- [`storage.rules`](../storage.rules) restrict licence uploads by path, filename, size, MIME type, and ownership; police/admins get read-only verification access.
- [`database.rules.json`](../database.rules.json) isolates `buzzers/{uid}` to that authenticated user and validates its three fields.
- `scripts/check-i18n.mjs` and `npm run test:rules` guard against translation and rules regressions.

## Transport and browser hardening

- `firebase.json` sends a `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` for Firebase Hosting.
- The CSP allows only the Firebase, Google sign-in, OpenStreetMap tile, Overpass, and Retell origins this app actually uses. Review it whenever a third-party integration changes.
- Helmet runs on Express with its default CSP disabled to avoid conflicting duplicate headers. **If you serve `dist/` directly from Express, set the equivalent CSP and security headers at your reverse proxy.**
- `RetellWidget` injects the vendor widget script only when both public identifiers are configured. The hosted URL is not version-pinned, so a stable SRI hash cannot be applied to it; keep that widget disabled for high-assurance deployments. If you vendor that script instead, pin an exact version and add an SRI `integrity` hash plus `crossorigin="anonymous"`. Apply the same SRI policy to any other self-hosted third-party script. All first-party bundles are same-origin, so SRI is not applicable to them.
- Remix Icon and Leaflet styles are imported from npm packages rather than arbitrary CDNs, which keeps the build reproducible.

## API hardening

- `helmet` and `express-rate-limit` are applied to all routes; `/api/parking`, `/api/speedo-ai-text`, and `/api/ratings` have additional limits.
- Request bodies are capped at 16 KB. Messages are capped at 1000 characters; ratings must be 1–5; `requestId` must match an alphanumeric/underscore/hyphen pattern.
- Upstream Overpass and Retell calls use `AbortSignal.timeout`, multiple Overpass mirrors, a five-minute cache, and bounded error responses. Full upstream payloads are never logged.
- The SPA fallback applies only to non-`/api` GET requests. Unknown API paths return JSON 404s.

## AI Dispatcher safeguards

- `/api/ai/command` treats LLM output as untrusted. Every command is schema-validated with `validateAiCommand`, canonicalized against `shared/places.json`, and mapped to a whitelisted client action. The model never writes to Firestore.
- Phone numbers, licence images, email addresses, and raw LLM prompts are not sent to third-party models. Ride requests are aggregated server-side before any response leaves the API.
- `aiInsights` documents are public-read but client-write-denied; only the Admin SDK writes them. `aiCommandAudit` is police/admin-readable and stores only pseudonymous user IDs, intents, and timestamps.
- The AI command endpoint requires a Firebase ID token and is rate-limited. The dashboard, simulator, match, and safety endpoints are rate-limited and return aggregates only.
- The deterministic parser in `backend/ai/core.cjs` is the fallback when Retell credentials are absent or the LLM fails.
- `VoiceRideAssistant` keeps its local rule-based parser, so voice booking still works if the AI service is unavailable.
- Safety detection never auto-dispatches emergency services; it only returns `show_emergency_options` and requires human review and consent.
- Review [AI_DISPATCHER.md](AI_DISPATCHER.md) before adding new model inputs or tool calls.

## Incident response

1. Rotate the Retell API key and any other exposed credential; update `backend/.env` on every deployment.
2. Revoke or refresh affected Firebase ID tokens if a service account or custom-claim process is suspected to be compromised.
3. Review Firebase Auth users, custom claims, and recent writes to `users`, `riderProfiles`, `trafficUpdates`, and `ratings`.
4. Redeploy rules/indexes from the repository and run `npm run test:rules`.
5. Audit reverse-proxy CSP/SRI headers and Firebase authorized domains.
6. Add a regression test or rule for the gap before closing the incident.
