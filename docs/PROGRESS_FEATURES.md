# Ride progress, trust and estimates

## Deployment and migration

Deploy the updated Firestore rules before advertising trust information. The former rules allowed an owner to set verification and rating fields in public profiles, and to self-create a private user as verified. The new rules block these writes for owners and allow only administrators/police to change verification (ratings remain server-managed). **This does not repair previously stored records.** Audit existing private and public profiles against verification and rating records, correct any discrepancies with the Admin SDK, and establish an operational re-verification procedure before relying on badges. No completed-rides count is displayed because no trusted aggregate exists. Firestore emulator tests are in `firestore.rules.test.js` and must be run in an environment with Java and the Firebase emulators before deployment.

## Timeline and notifications

The passenger view shows request, acceptance, start and completion from the ride's existing timestamps. The completion rating prompt is triggered only by an actual completed record rather than a missing active record. An open page shows a toast and, with browser permission, a browser notification for observed transitions. There is no push service, background delivery, rider-arrival signal or guaranteed notification. A reload may miss transitions. Never infer that a disappeared ride completed.

## Travel-time estimate

`GET /api/ai/eta?from=...&to=...` accepts only exact names in `shared/places.json`. It takes the median duration from completed matching rides with valid start/end timestamps between 2 and 180 minutes, requires at least five records, and returns only aggregate values. The source is a capped unordered snapshot (up to 800 completed requests and 400 routes), cached for one minute; it may omit trips. It is **not** a pickup ETA, live traffic prediction, calibrated confidence interval, or guarantee. The optional leave-by time subtracts 120% of this historical median; the extra 20% is a fixed illustrative buffer, not learned from data. If insufficient history exists, the UI says so instead of inventing an estimate. The API reads only route names and completed-ride timestamps/route IDs in a bounded snapshot on cache misses; assess cost and deploy a pre-aggregated, access-reviewed design before scaling.

## Evaluation panel

The current panel is a synthetic example of how MAE and signed bias are calculated. It does not run the forecasting model and says so in the UI. Speedo does not yet measure production forecasting accuracy, booking conversion or wait-time reduction. A trustworthy evaluation requires a consented metrics pipeline, time-separated holdout data, explicit definitions and baseline comparisons.

## Install and offline behavior

A manifest and service worker support installation where browsers allow it (HTTPS or localhost). The worker caches only a generic offline page, never API responses, location, OTPs, or ride information. Rides, live location and codes still need connectivity. Browser push is not implemented. `npm run demo` starts the API and web app; AI demo data is labelled, while real ride functionality requires Firebase configuration.

## External integrations not yet implemented

SMS delivery and real in-app payment/payouts need a selected provider, compliant sender/merchant accounts, rider onboarding/KYC, secrets, webhooks, idempotency, reconciliation, dispute/refund workflows and live integration tests. Do not collect payment or mark any ride as settled using a placeholder. Consult [RIDE_SAFETY.md](RIDE_SAFETY.md) before deployment.
