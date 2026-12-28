# Deployment guide

## 1. Firebase project setup

1. Create a Firebase project and register a web app.
2. Enable **Email/Password** and **Google** sign-in in Firebase Authentication.
3. Add your production domain to **Authentication → Settings → Authorized domains**. Localhost is already allowed for development.
4. Create a Cloud Firestore database, a Storage bucket, and a Realtime Database instance.
5. Copy the web app config into `.env.local`. These `VITE_FIREBASE_*` values are embedded in the client bundle; they are not server secrets.
6. Create a service account with Firebase Admin SDK access and set `GOOGLE_APPLICATION_CREDENTIALS` in `backend/.env` to its absolute path. Never commit the JSON file.

Restrict the Firebase web API key in Google Cloud Console to only the APIs and HTTP referrers this app uses. The key identifies the project; Firestore, Storage, and RTDB rules provide access control.

## 2. Environment files

```bash
cp .env.example .env.local
cp backend/.env.example backend/.env
```

Client (`.env.local`):

| Variable | Purpose |
| --- | --- |
| `VITE_FIREBASE_*` | Firebase web app configuration |
| `VITE_API_TARGET` | Optional dev proxy target, default `http://127.0.0.1:5000` |
| `VITE_RETELL_PUBLIC_KEY`, `VITE_RETELL_AGENT_ID` | Optional public voice-widget identifiers |

Server (`backend/.env`):

| Variable | Purpose |
| --- | --- |
| `PORT` | Express port, default `5000` |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `GOOGLE_APPLICATION_CREDENTIALS` | Absolute path to service-account JSON |
| `RETELL_API_KEY`, `RETELL_LLM_ID` | Private Retell credentials for `/api/speedo-ai-text` |
| `OVERPASS_ENDPOINTS` | Comma-separated Overpass mirrors for `/api/parking` |

`backend/server.cjs` loads `backend/.env` explicitly. `scripts/set-claim.mjs` loads the same file before using the Admin SDK.

## 3. Roles and custom claims

Never set privileged roles in Firestore documents or local storage. Use:

```bash
npm run claim:role -- <uid> police
npm run claim:role -- <uid> parkingAdmin
npm run claim:role -- <uid> admin
npm run claim:role -- <uid> police --remove
```

Valid roles are `admin`, `police`, and `parkingAdmin`. The script merges existing claims into a `roles` array. The user must refresh their ID token or sign in again.

## 4. Build and verify

```bash
npm ci
npm run check
npm run test:rules   # Java 21+ required
npm run build
```

`npm run check` runs lint, the i18n parity check, Vitest unit/component/API tests, and the production build. `npm run test:rules` starts the Firestore, Storage, and RTDB emulators through `firebase-tools`; Java 21+ must be installed. The [`ci.yml.example`](ci.yml.example) template installs Temurin 21 for this job. Copy it to `.github/workflows/ci.yml` with an account that has the `workflows` permission.

## 5. Deploy security rules and indexes

```bash
npx firebase-tools deploy \
  --only firestore:rules,firestore:indexes,storage,database \
  --project <project-id>
```

- `firestore.rules` defines ownership, schema, status-transition, and role checks.
- `storage.rules` limits licence uploads to 5 MB, allowed MIME types, and the owning user; police/admins may read.
- `database.rules.json` isolates `buzzers/{uid}` to that authenticated user.
- `firestore.indexes.json` contains the composite indexes used by route and ride-request queries.

Review rule changes with the emulator suite before deploying.

## 6. Serve the app and API

### Option A: Express on one origin

```bash
npm run build
PORT=8080 npm start
```

`backend/server.cjs` serves `dist/`, falls back to `index.html` for client routes, and exposes `/api/*` on the same origin. Put a TLS-terminating reverse proxy in front of it. Configure the proxy with the CSP and security headers from `firebase.json`, because Helmet runs with its default CSP disabled to avoid duplicating hosting headers.

### Option B: Firebase Hosting plus an API backend

```bash
npm run build
npx firebase-tools deploy --only hosting --project <project-id>
```

`firebase.json` rewrites all paths to `index.html` for client-side routing. **This alone would also rewrite `/api/*`**, so route API traffic before the SPA fallback. Options:

- Put a load balancer or CDN in front of Hosting and send `/api/**` to the Express service.
- Add a Hosting rewrite for a Cloud Run/Cloud Functions backend **above** the `** → /index.html` rewrite, for example:

```json
"rewrites": [
  { "source": "/api/**", "run": { "serviceId": "speedo-api", "region": "asia-south1" } },
  { "source": "**", "destination": "/index.html" }
]
```

Do not deploy that example until the corresponding backend service exists.

### Option C: Cloudflare Pages (static app plus Pages Functions)

`wrangler.toml`, `functions/api/[[path]].js`, `functions/_lib/`, `public/_redirects`, and `public/_headers` deploy the SPA and the Express `/api` routes to a single Cloudflare Pages project. Pages Functions run before the SPA fallback, and `public/_headers` serves the same CSP and security headers as `firebase.json`.

```bash
npm run build
npx --yes wrangler@4 pages project create speedo --production-branch main
npx --yes wrangler@4 pages deploy --project-name speedo
```

Pages Functions read secrets from the project environment, never from the browser bundle:

- `FIREBASE_SERVICE_ACCOUNT`: full service-account JSON for the Firebase project (used for ID-token verification, custom tokens, and Firestore REST calls). The AI and rating endpoints depend on it.
- `POLICE_PASSWORD` and `POLICE_AUTH_UID`: enable `/api/police/login`; the UID must be a Firebase Auth user holding the `police` custom claim.
- `RETELL_API_KEY` and `RETELL_LLM_ID` (optional): enable `/api/speedo-ai-text`.

Set them with `npx --yes wrangler@4 pages secret put <NAME> --project-name speedo`, then redeploy so the new values take effect. For local `wrangler pages dev`, put the same names in a gitignored `.dev.vars` file.

## 7. Optional integrations

- **Retell text chat:** set `RETELL_API_KEY` and `RETELL_LLM_ID` on the server. The browser sends a Firebase ID token to `/api/speedo-ai-text`; the server adds the private key.
- **Retell voice widget:** set `VITE_RETELL_PUBLIC_KEY` and `VITE_RETELL_AGENT_ID`. `RetellWidget` injects the vendor script only when both are present. If you self-host the script, pin a version and add an SRI `integrity` attribute.
- **reCAPTCHA:** no placeholder key is shipped. If enabled later, expose only the site key to the browser and verify the secret on the server.
- **Overpass:** `/api/parking` caches results for five minutes, tries multiple endpoints, times out after 20 seconds, and returns 502 when all mirrors fail.

## 8. Production checklist

- Rotate every credential that ever appeared in Git history, especially the Retell API key.
- Confirm `.env*` files and service-account JSON files are ignored and absent from the repository.
- Configure Firebase Auth authorized domains and Google Cloud API-key restrictions.
- Set CSP, `Referrer-Policy`, `X-Content-Type-Options`, and other security headers at the edge.
- Verify rate limits, monitoring, and log retention for `/api/speedo-ai-text`, `/api/ratings`, and the `/api/ai/*` endpoints.
- Copy [`ci.yml.example`](ci.yml.example) to `.github/workflows/ci.yml` and run `npm run check` and `npm run test:rules` on every push and pull request.
