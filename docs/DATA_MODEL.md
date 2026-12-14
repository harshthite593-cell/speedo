# Data model

All document paths below are under the default Firestore database unless noted. Client access is governed by [`firestore.rules`](../firestore.rules), [`storage.rules`](../storage.rules), and [`database.rules.json`](../database.rules.json). These rules are emulator-tested in [`firestore.rules.test.js`](../firestore.rules.test.js).

## Identity and roles

Firebase Authentication is the identity source. Privileged roles are custom claims, not document fields:

- `admin`
- `police`
- `parkingAdmin`

`AuthProvider` normalizes `role`, `roles`, and boolean claims such as `police: true` into a sorted array. `scripts/set-claim.mjs` is the supported way to grant or remove a role. A user must refresh their ID token after a claim change.

## Firestore collections

### `users/{uid}` — private profile

Owner-readable; police and admins may read for verification. Fields include:

- `name`, `email`, `phone`, `gender`, `vehicleRegNo`
- `licenceImageUrl`, `riderVerificationStatus` (`none | pending | verified | rejected`)
- `ratingAvg`, `ratingCount`
- `createdAt`, `updatedAt`
- verification metadata written by authorities: `riderVerifiedAt`, `riderVerifiedBy`

Owners may update only contact/profile fields. Only police/admins may change verification status. Deletes are denied.

### `riderProfiles/{uid}` — public rider profile

Publicly readable, owner or authority writable. Intentionally excludes email, phone, gender, and licence URL:

- `name`, `vehicleRegNo`, `riderVerificationStatus`
- `ratingAvg`, `ratingCount`, `createdAt`

The AI/rating backend also maintains this document transactionally.

### `routes/{routeId}` — ride offer

Publicly readable. Created only by a verified rider and validated by rules:

- `riderId`, `riderName`
- `startArea`, `endArea`
- `timeWindowStart`, `timeWindowEnd`
- `seatsAvailable`, `charge`, `status` (`active | full | cancelled`)
- `createdAt`, optional `updatedAt`

Passengers search active routes by pickup, drop, status, and desired time. Accepting a request decrements `seatsAvailable` in a transaction.

### `rideRequests/{requestId}` — private ride state

Readable by the passenger, rider, or police. Writes are constrained to valid transitions:

- `routeId`, `riderId`, `passengerId`
- `status` (`pending → accepted → in_progress → completed`, or `pending → rejected`)
- `desiredTime`, `createdAt`, `updatedAt`
- acceptance details: `riderName`, `riderPhone`, `vehicleRegNo`, `riderRatingAvg`, `charge`, `acceptedAt`
- lifecycle timestamps: `rejectedAt`, `startedAt`, `endedAt`

### `rideRequestLocks/{routeId}_{passengerId}` — one active request per route

A transaction checks this lock before creating a request. Fields: `routeId`, `passengerId`, `activeRequestId`, `updatedAt`. Signed-in users may read a missing lock (needed by the transaction); owners may create/update; listing is police-only; deletes are denied.

### `ratings/{requestId}_{passengerId}` — server-only

Written only by `/api/ratings` using the Firebase Admin SDK. Clients cannot create, update, or delete ratings. The endpoint also updates `users/{riderId}` and `riderProfiles/{riderId}` averages atomically.

### `aiInsights/{insightId}` — server-written demand aggregates

Publicly readable; all client writes are denied by [`firestore.rules`](../firestore.rules). Written only by the Admin SDK from `/api/ai/demand`:

- `hotspot`, `timeBucket`, `bucketLabel`
- `demandScore`, `supplyScore`, `gap`, `confidence`
- `reasons`, `recommendedAction`
- `generatedAt`, `modelVersion`

These documents contain no passenger or rider PII.

### `aiCommandAudit/{commandId}` — server-only AI audit metadata

Readable by police/admins; all client writes are denied. Contains:

- `userUid`, `intent`, `source`, `createdAt`, `modelVersion`

Raw prompts and LLM responses are intentionally **not** stored.

### `trafficUpdates/{updateId}` — congestion reports

Publicly readable; created only by police/admins with a strict schema:

- `message`, `place`, `hotspot`, `reason`
- `durationMinutes`, `createdAt`, `expiresAt`, `createdBy`

Consumers filter out expired updates using `isActiveTraffic`.

### `contactReports/{reportId}` — support messages

Owner or authority readable; owner-created with validated fields:

- `name`, `email`, `type`, `message`, `language`, `userUid`, `createdAt`

### Parking collections

- `slots/{parkingId}_{slotNumber}`: `parkingId`, `slotNumber`, `status` (`vacant | occupied`), `currentVehicleId`, timestamps. Readable by signed-in users; writable by parking admins.
- `vehicles/{vehicleId}`: `parkingId`, `vehicleNumber`, `ownerName`, `selectedSlot`, `status` (`parked | left`), timestamps. Parking and release use transactions so a slot cannot be double-booked.
- `parkingLots/{locationId}`, `parkingSlotCounts/{locationId}`, `parkingLocations/{locationId}`: public parking metadata and optional denormalized aggregates; writable by parking admins. The dashboard derives live occupancy from the transactional `slots` collection, so these aggregate documents are not required for slot status.

## Composite indexes

[`firestore.indexes.json`](../firestore.indexes.json) includes indexes for:

- route search by `startArea`, `endArea`, `status`, and time window
- rider route counts
- pending rider requests and active passenger requests
- per-route request locks
- slots ordered by slot number
- vehicle history by parking area and status
- AI insights by hotspot, time bucket, and generation time

## Realtime Database

### `buzzers/{uid}`

Written and read only by the authenticated owner:

```json
{
  "active": true,
  "updatedAt": 1730000000000,
  "userUid": "firebase-uid"
}
```

The schema is validated in `database.rules.json`; extra children and forged `userUid` values are rejected.

## Cloud Storage

### `licenses/{uid}/license.{ext}`

- Owner may upload, update, read, and delete.
- Police/admins may read for verification.
- Filename must match `license.<alphanumeric>`.
- Maximum size: 5 MB.
- Allowed content types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
- All other storage paths are denied.

## Server-only flows

- `/api/speedo-ai-text`: verifies a Firebase ID token, rate-limits, validates the message, calls Retell with the private key, and returns only a truncated reply.
- `/api/ratings`: verifies a Firebase ID token, validates `requestId`/`rating`, and uses a Firestore transaction to prevent duplicate ratings and update rider averages.
- `/api/parking`: caches Overpass responses for five minutes and never exposes upstream internals.
