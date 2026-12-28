# Speedo AI Dispatcher

The AI Dispatcher turns Speedo's operational data into **predictions, ranked recommendations, and safe voice-driven actions**. It is designed as a decision layer, not a generic chatbot.

## What it does

- **Demand forecasting** per fixed hotspot and 30-minute bucket.
- **Supply-gap detection** by comparing predicted demand with active route seats.
- **Explainable route ranking** by fare, rider rating, seat count, traffic risk, time window, and demand alignment.
- **Multilingual AI command parsing** for English, Hindi, Marathi, and Hinglish.
- **Crowd report integration**: police-verified community traffic reports feed the forecast; unverified ones count at half weight.
- **Traffic Police Copilot** summaries and diversion suggestions.
- **Parking Predictor** occupancy trends.
- **AI Safety Guardian** keyword detection with human-in-the-loop controls.
- **Rush-hour simulator** for reliable demos without writing synthetic data to Firestore.

## Architecture

```text
Browser voice / text / dashboard
        ↓
Express API:
  GET  /api/ai/demand
  GET  /api/ai/simulate
  GET  /api/ai/match
  POST /api/ai/command
  POST /api/ai/safety
        ↓
backend/ai/core.cjs      pure forecasting, ranking, parsing, simulation
backend/ai/llm.cjs       optional Retell JSON-command adapter
backend/ai/store.cjs     Firebase Admin SDK reads and aggregate writes
        ↓
Firestore:
  routes, rideRequests, trafficUpdates, crowdReports, slots, vehicles, riderProfiles
  aiInsights, aiCommandAudit
```

The pure modules are dependency-free and unit-tested. The Express layer owns authentication, rate limiting, caching, Admin SDK access, and all writes.

## Endpoints

### `GET /api/ai/demand`

Returns a cached aggregate snapshot:

- `insights`: hotspot/time-bucket forecasts
- `routeCatalog`: pre-ranked active routes
- `trafficSummary`: police digest
- `parkingForecast`: occupancy predictions
- `crowdSummary`: active, verified, and pending community report counts with top kinds
- `kpis`: total demand, supply gap, confidence
- `source`: `live` or `demo`

`?refresh=1` forces a fresh Firestore read. If Firebase Admin credentials are unavailable, the endpoint falls back to in-memory demo data so the dashboard still works in previews.

### `GET /api/ai/simulate?scenario=rush`

Returns a rush-hour simulation. Nothing is written to Firestore. The dashboard uses this for a reliable hackathon demo.

### `GET /api/ai/match`

Ranks routes for a selected hotspot/time bucket. Query parameters:

- `hotspot`
- `timeBucket`
- `startArea`
- `endArea`

Place values are validated against the shared canonical `PLACES` list before ranking.

### `POST /api/ai/command`

Authenticated command parser. Request:

```json
{ "message": "Shivaji Chowk se Saat Rasta tak ride book karo", "language": "hi" }
```

Response is a structured command:

```json
{
  "intent": "book_ride",
  "startArea": "Shivaji Chowk",
  "endArea": "Saat Rasta",
  "confirm": false,
  "cancel": false,
  "safetySignal": { "triggered": false },
  "source": "rules",
  "modelVersion": "speedo-ai-dispatcher-v2"
}
```

If `RETELL_API_KEY` and `RETELL_LLM_ID` are configured, the server asks the LLM for strict JSON and validates every field with `validateAiCommand`. If the model is unavailable or returns invalid output, the deterministic parser is used.

**The LLM never writes to Firestore.** The client validates the returned places and executes only whitelisted service functions.

### `POST /api/ai/safety`

Returns a deterministic safety signal for a transcript. It never auto-dispatches emergency services; it only returns an action such as `show_emergency_options`.

## Model

`computeDemandForecast` is a transparent baseline model, not a black box:

- historical ride-request density for the hotspot and time-of-day/weekend pattern
- recent requests in the target bucket
- active traffic alerts near the hotspot
- nearby parking pressure
- morning/evening peak boost
- active route seats as supply

`rankRoutes` produces an `aiScore` and plain-language `aiReasons` for every route. The model version is recorded in each response.

Community reports (`crowdReports`) add a transparent crowd signal per hotspot:
verified reports contribute their severity weight (low 1, medium 1.5, high 2),
pending reports contribute half until police review, and the total is capped at
4 so a flooded hotspot cannot drown the model. Every influence shows up as a
plain-language reason on the insight.

This is intentionally explainable and deterministic. It can later be replaced with LightGBM, Prophet, or a time-series service without changing the API contract.

## Firestore writes

Admin SDK writes only aggregates:

- `aiInsights/{hotspot}_{timeBucket}`: public read, client writes denied.
- `aiCommandAudit/{commandId}`: police/admin read only; stores pseudonymous `userUid`, `intent`, `source`, and `createdAt`. It does **not** store raw prompts.

See [DATA_MODEL.md](DATA_MODEL.md) and [SECURITY.md](SECURITY.md).

## Privacy and safety

- No phone numbers, licence images, email addresses, or raw LLM prompts are sent to third-party models.
- Ride requests are aggregated on the server; raw documents never leave the backend response.
- LLM output is untrusted and schema-validated.
- All place names are canonicalized against `shared/places.json`.
- The voice assistant falls back to the local deterministic parser when the AI endpoint is unavailable.
- Safety detection requires human review and explicit user action; Speedo never auto-dispatches police or ambulances.

## Suggested demo

1. Open `/ai-dispatcher`.
2. Show the live/demo demand heatmap and KPI cards.
3. Click **Simulate 6 PM rush**.
4. Select a high-gap heatmap cell.
5. Show explainable route ranking with fare, rating, seats, and reasons.
6. Open the voice assistant and say a Hinglish booking command.
7. Confirm with **yes**; show the booking celebration and notification.
8. Show the Traffic Police Copilot digest and Parking Predictor.
9. Open the **Community reports copilot** panel and explain the verified vs. pending weighting.
10. Test the Safety Guardian with an accident phrase.
11. End on the privacy/fallback slide.

## Metrics to track

- average passenger wait time
- seat utilization
- search-to-book conversion
- forecast MAPE / MAE
- voice command success rate
- no-ride fallback rate
- AI endpoint p95 latency
- cache hit rate
- safety signal false-positive rate
