# Ride safety and operations

## Before deployment

- Deploy the updated Firestore rules **and indexes/TTL policies** together with the API and web app. The web UI needs the API at the same origin under `/api`; Firebase Hosting's SPA-only rewrite does not by itself deploy or proxy the Express server. Configure a trusted same-origin reverse proxy or a suitable backend rewrite.
- Configure Firebase Admin application-default credentials and Firebase client credentials. Serve over HTTPS: browsers require a secure context and user permission for geolocation. The Firebase Hosting permissions policy allows same-origin geolocation. The API's rate limits are per-process/IP; use shared, trusted-proxy-aware rate limiting for a multi-instance deployment.
- `rideCodes.deleteAfter`, `rideShares.expiresAt`, and `rideSharePointers.expiresAt` have Firestore TTL configuration in `firestore.indexes.json`. Deploy and verify TTL policies in the Firebase/Google Cloud console; TTL deletion is asynchronous, not immediate. Do not enable live sharing in production without a retention/deletion policy and security review.
- Disable the optional third-party Retell widget on deployments offering live sharing, or obtain a security review of its access to the DOM. The viewer page omits that widget, but third-party JavaScript previously loaded in the same browser session cannot be treated as isolated. Avoid third-party scripts on safety-sensitive pages.
- Deploy the web app and backend together: the rules now prevent direct client start/end transitions. Older app clients cannot start/end rides after these rules are deployed. Plan a coordinated rollout and support process.

## Start and end codes

After a rider accepts, the passenger confirms the vehicle, then asks the app for a six-digit start code. They tell it to the rider in person. The rider enters it on their rider page. Repeat with a separate end code during the trip. Codes are generated server-side, delivered **in the app only**, never stored in the shared ride document, expire after 10 minutes, have five attempts, and are consumed atomically. Only the passenger can retrieve one and only the assigned rider can verify one. No SMS, email or push delivery is implemented; configure a messaging provider separately if required. Codes should never be shared with callers or support staff.

## Live location

The passenger explicitly grants location access and starts sharing during an in-progress ride. The link is a bearer secret: anyone who has it can see the latest position. Send it only to trusted people. The secret is in the URL fragment and submitted in a POST body, not as a server URL parameter; the database stores a hash rather than the token. A new link invalidates the previous one. Stop sharing revokes and deletes the position, as does successful ride completion; links also stop working after one hour. TTL eventually removes expired records if configured.

The browser sends only the latest position and approximate accuracy; it does not store a route history. Keep the page open and network/location enabled: background updates can be delayed or stop. The shared page shows the last update time and opens OpenStreetMap only if the recipient chooses to do so, at which point coordinates are sent to that provider. This feature does not contact emergency services. For immediate danger call 112.

## Reports

Passengers may submit a free-text report tied to their own active ride or most recently completed ride. The report is readable by the passenger and police/admin roles, not the rider or public. There is no dedicated moderation dashboard or guaranteed response time; operators must monitor the collection and establish a response/retention process. This feature is not an emergency response system.

## Payments

Payments and rider payouts are **not implemented**. Real in-app collection and transfers require a payment provider, merchant account, rider onboarding/KYC, provider-side order creation, verified webhooks, reconciliation, refunds/disputes, compliance and security testing. Do not mark a ride as paid based on client input or a payment UI callback. No demo payment should be used as real settlement.
