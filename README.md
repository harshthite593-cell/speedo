# Speedo

Speedo is a Solapur-focused ride-sharing, traffic, parking, and emergency-assistance web app. Riders publish routes, passengers request seats, traffic authorities publish verified congestion updates, commuters crowdsource jams that police verify before they influence alerts and AI forecasts, and parking operators manage slot occupancy. Firebase provides authentication and data, while a small Express API keeps private credentials and privileged writes on the server.

## Prerequisites

- Node.js **22 or newer** and npm 10+
- A Firebase project with **Email/Password**, **Google**, **Firestore**, **Storage**, and **Realtime Database** enabled
- Firebase web app config and a service account for Admin SDK operations
- Java 21+ only for `npm run test:rules` (the Firestore emulator requires Java)
- Optional: Retell account for the AI text/voice assistant

## Quick start

```bash
npm ci
cp .env.example .env.local
cp backend/.env.example backend/.env
# Fill in both env files; never commit them.
npm run dev:all
```

`npm run dev:all` starts the API on `http://127.0.0.1:5000` and Vite on its usual dev port. Vite proxies `/api` to the backend; set `VITE_API_TARGET` in `.env.local` if the API runs elsewhere. In production, run `npm run build` and `npm start`; the Express server serves `dist/` and the same-origin `/api` routes.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite frontend only |
| `npm run dev:api` | Express API only |
| `npm run dev:all` | Frontend and API together |
| `npm run build` | Production build into `dist/` |
| `npm start` | Serve `dist/` and `/api` with Express |
| `npm run preview` | Preview a built frontend |
| `npm run lint` | ESLint across source, backend, scripts, and tests |
| `npm run test:i18n` | Translation parity, interpolation, and key checks |
| `npm run test` | Vitest unit, component, service, and API tests |
| `npm run test:rules` | Firebase emulator rules tests (requires Java) |
| `npm run emulators` | Start Firestore, Storage, and RTDB emulators |
| `npm run claim:role -- <uid> <role>` | Grant or revoke `admin`, `police`, or `parkingAdmin` custom claims |
| `npm run check` | Lint, i18n check, tests, and build |

## Configuration

Client-side values live in `.env.local` and are intentionally public once built:

- `VITE_FIREBASE_*`: Firebase web app config
- `VITE_API_TARGET`: optional dev API proxy target
- `VITE_RETELL_PUBLIC_KEY`, `VITE_RETELL_AGENT_ID`: optional public voice-widget identifiers

Server-only values live in `backend/.env`:

- `PORT`, `FIREBASE_PROJECT_ID`
- `GOOGLE_APPLICATION_CREDENTIALS`: absolute path to a service-account JSON file
- `RETELL_API_KEY`, `RETELL_LLM_ID`: private Retell credentials; also enable optional LLM parsing for `/api/ai/command`
- `OVERPASS_ENDPOINTS`: comma-separated Overpass mirrors for `/api/parking`

See [`.env.example`](.env.example), [`backend/.env.example`](backend/.env.example), and [deployment notes](docs/DEPLOYMENT.md).

## Architecture

- **Frontend:** React 19, React Router, Vite, Leaflet, Chart.js, Remix Icon. Route components are lazy-loaded and vendor chunks are split in `vite.config.js`.
- **State:** `AuthProvider` centralizes `onAuthStateChanged`, custom claims, token refresh, and sign-out. Language, theme, and toast providers persist preferences and update the document.
- **Authorization:** `RequireAuth` and `RequireRole` guard client routes, but Firestore, Storage, and RTDB rules plus the Admin SDK are the real authority. Traffic police, parking admins, and admins receive custom claims.
- **Backend:** `backend/server.cjs` exposes `/api/health`, cached `/api/parking`, authenticated `/api/speedo-ai-text`, and transactional `/api/ratings`. It uses Helmet, rate limits, input validation, request timeouts, native `fetch`, and Firebase ID-token verification.
- **Data:** private profiles, public rider profiles, routes, ride requests, per-route request locks, server-only ratings, traffic updates, contact reports, parking slots/vehicles, RTDB buzzers, and licence uploads. See [the data model](docs/DATA_MODEL.md).
- **Internationalization:** English, Marathi, and Hindi dictionaries with a cached `createT` translator, interpolation, and a parity check.
- **UI:** a fixed glassy navigation bar collapses into an accessible mobile menu below 1080px; a bottom quick-action bar appears on phones. Shared design tokens, soft surfaces, focus rings, 44px touch targets, hover lifts, staggered entrance motion, and `prefers-reduced-motion` support live in `src/ui-enhancements.css` and `src/nav.css`.
- **Voice ride booking:** `VoiceRideAssistant` uses the browser Web Speech API (Chrome/Edge) to parse a pickup/drop against the fixed `PLACES` list, finds the cheapest active route, speaks the fare, and books on a "yes" command. Unsupported or unrecognized spots receive a localized "No ride for this locations" response. Successful bookings trigger a confetti overlay, an in-app toast, and an optional browser notification. Text input is available as a fallback where speech recognition is unavailable.
- **AI Dispatcher:** `/ai-dispatcher` adds demand forecasting, supply-gap heatmaps, explainable route ranking, police-verified community report signals, Traffic Police and Parking copilots, a Safety Guardian, and a rush-hour simulator. `/api/ai/command` provides multilingual structured intent parsing with an optional Retell LLM adapter and deterministic fallback. See [AI Dispatcher docs](docs/AI_DISPATCHER.md).
- **Community traffic reports:** signed-in commuters report jams in one tap (`crowdReports`); traffic police verify or reject them from a live queue, verified reports are published to riders and weighted into AI demand forecasts.
- **Roadside assistance:** a city directory of repair shops and towing services (`/roadside`). Stranded drivers pick a nearby service, generate a short multilingual emergency brief describing the issue, then call, send it on WhatsApp, or copy it. Requests are logged for police visibility and can be marked handled; police/admins curate the directory and toggle availability.

## Roles

Custom claims are set with the Admin SDK, never from the browser:

```bash
npm run claim:role -- <firebase-uid> police
npm run claim:role -- <firebase-uid> parkingAdmin
npm run claim:role -- <firebase-uid> admin --remove
```

The affected user must refresh their ID token or sign in again. `AuthProvider.refreshClaims()` is available for in-app refresh flows.

For shared police terminals there is also a simple login on the login page: any officer ID plus the shared password. Set `POLICE_PASSWORD` and `POLICE_AUTH_UID` in `backend/.env` (see [`backend/.env.example`](backend/.env.example)) — the mapped account must already have the `police` claim. The password is verified only on the server and never ships to the browser.

## Testing

```bash
npm run check          # lint + i18n + unit/component/API tests + build
npm run test:rules     # emulator-backed Firestore, Storage, and RTDB rules tests
```

`npm run test:rules` needs Java 21+. A ready-to-copy CI workflow template lives at [`docs/ci.yml.example`](docs/ci.yml.example); it installs Temurin 21 and runs the rules tests in a separate job. GitHub Apps without the `workflows` permission cannot create `.github/workflows/` files, so a repository admin should copy the template there to activate CI. Unit tests cover validation/date/traffic/role helpers, i18n, persisted contexts, route guards, ride/parking transactions, and the Express API. Emulator tests cover ownership, role checks, schema validation, licence uploads, and RTDB buzzer isolation.

## Deployment

1. Rotate any previously committed secret, then fill `.env.local` and `backend/.env`.
2. Deploy rules and indexes: `npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage,database --project <project-id>`.
3. Build with `npm run build`.
4. Serve `dist/` and `/api` from the same origin with `npm start`, or deploy `dist/` to Firebase Hosting with an `/api` rewrite/proxy to the backend **before** the SPA fallback.
5. Configure Firebase Auth authorized domains, API-key restrictions, and CSP. Apply SRI only to pinned third-party scripts; the optional Retell widget is not version-pinned and should stay disabled in high-assurance deployments.

Full details are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/SECURITY.md](docs/SECURITY.md).

## Security notes

- No secret belongs in `src/`, `index.html`, or a built asset. `backend/.env` and `src/process.env` were removed from the working tree, but values in Git history must still be rotated.
- Firebase web API keys are public identifiers; restrict them by HTTP referrer and API, and configure Firebase Auth authorized domains.
- Retell API keys, service-account files, and reCAPTCHA secrets stay server-side.
- `firebase.json` defines CSP and other security headers for Firebase Hosting. If serving through Express directly, set equivalent headers at the reverse proxy.
- Firestore/Storage/RTDB rules are versioned and emulator-tested; client-side guards are usability only.

## License

ISC

### Ride safety and demo

Run `npm ci && npm run demo` to start the web app and API locally. The AI dispatcher has sample data without credentials; real booking, in-app ride codes, reports, and location sharing require configured Firebase and an authenticated passenger/rider. See [ride safety and deployment requirements](docs/RIDE_SAFETY.md), including TTL configuration and same-origin API proxying. Ride codes are shown in the passenger app (not sent by SMS). Live-location sharing is opt-in. Payments and rider payouts are not implemented.

For hackathons and stakeholder demos, [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) maps a judge-ready pitch to real routes and buttons, lists what works with zero credentials, and includes a Wi-Fi-failure fallback plan.

### Ride progress and installability

The passenger page includes an open-page ride timeline and optional browser notifications. The dispatcher offers a historical trip-duration estimate only when enough completed trips exist; it is not a live pickup ETA. Speedo can be installed in supporting browsers, but the offline screen is only a fallback—not offline booking or location tracking. See [progress and trust deployment notes](docs/PROGRESS_FEATURES.md), including the required audit of existing rider profiles. SMS and payments remain unimplemented.

Speedo includes a decorative, local 3D commuter background across the app. The vehicles move at 0.4× and react to pointer movement, button clicks and scrolling without blocking the interface. The background never uses real ride or location data, stops when the tab is hidden, and is disabled for reduced-motion preferences; if WebGL is unavailable, the site keeps a static CSS background.
