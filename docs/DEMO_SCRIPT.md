# Speedo hackathon demo script

This is the minute-by-minute demo and pitch run-through, mapped to real routes and
buttons in the app. It doubles as the judge-facing script and the fallback plan if
the venue Wi-Fi dies.

## Zero-credential quick start

The AI Dispatcher, ride-share viewer, and static pages work **without any Firebase
project or credentials**. The backend falls back to in-memory demo data when Admin
credentials are missing, so a judge laptop only needs Node 22:

```bash
npm ci
npm run demo        # starts API + web app together
```

What works with zero credentials:

| Flow | Route | Behaviour without Firebase |
| --- | --- | --- |
| AI Dispatcher (heatmaps, copilots, simulator, safety) | `/ai-dispatcher` | Full demo data (`source: "demo"`), rush simulation writes nothing |
| Roadside assistance (repair & towing directory, call/WhatsApp brief) | `/roadside` | Sample contacts labeled "Demo"; the explain-emergency brief, call, WhatsApp, and copy all work — only the optional request log degrades gracefully |
| Shared-ride viewer (privacy-safe location page) | `/ride-share` | Graceful "share unavailable" state until a real share exists |
| Home, info, contact, signup/login forms | `/` | Render; data calls degrade to empty/fallback states |

What needs a configured Firebase project (or the local emulators via
`npm run emulators`): real booking, ride codes, live location sharing, crowd
report submission, police verification, parking transactions, and storing
roadside help requests.

## The pitch arc (3 minutes + 1 minute buffer)

### 0:00 – Hook and problem (30s, no slides yet)

Open on `/ai-dispatcher` already loaded. Say:

> "In a tier-2 city like Solapur there is no Uber. Parking collapses during
> festivals, traffic updates travel by word of mouth, and if something goes
> wrong on a shared ride, nobody can see where you are. Three disconnected
> problems, one commuter. Speedo solves all three in one app — built in
> English, Marathi, and Hindi."

### 0:30 – Simulate the city (45s)

1. Click **Simulate 6 PM rush**. Heatmap cells go red; KPI cards jump.
2. Point at the **Demand heatmap**: "This is predicted demand per junction per
   30-minute bucket — not a chatbot, a decision layer."
3. Tap a deep-red cell and show **explainable route ranking**: every ride shows
   its `aiScore` and plain-language reasons (fare, rating, seats, verified
   community reports, peak-hour pattern).
4. Open the **Community reports copilot** panel: "Citizens report jams in one
   tap. Police verify them. Verified reports feed the forecast at full weight,
   unverified ones at half weight — the model is explainable and
   human-in-the-loop by design."

### 1:15 – Book a ride by voice (45s)

1. Open the voice ride assistant and say a **Hinglish** booking command
   (e.g. *"Shivaji Chowk se Saat Rasta tak ride book karo"*).
2. Show the parsed pickup/drop, the spoken fare, and confirm with **yes**.
3. Confetti + toast fires. "Voice-first, because many commuters cannot read
   English menus. And when the AI endpoint is down, a deterministic parser
   still books the ride — no single point of failure."

### 2:00 – Safety and trust (45s)

1. On a live ride: **Share live location** creates a private, expiring,
   token-hashed link (`/ride-share#…`) that renders a live map with accuracy
   radius. Nobody's phone number is ever exposed.
2. Show **ride start/end codes**: the six-digit handshake between passenger and
   rider. Server-issued, 10-minute expiry, five attempts, consumed atomically.
3. Type *"there was an accident near Saat Rasta"* into the **Safety Guardian**:
   it flags the signal and shows emergency options — and never auto-dispatches.
4. Land the engineering credibility line: "Firestore, Storage, and Realtime
   Database rules are versioned and emulator-tested; privileged writes happen
   only through the Admin SDK. Client guards are usability, not security."

### 2:45 – Roadside assistance (30s, optional beat)

Open `/roadside`:

1. Pick **where you are stranded**, the problem (*flat tyre*), and the vehicle.
2. Choose a nearby service — the city directory sorts by your place, live
   availability first.
3. Show the auto-generated **emergency brief** ("Vehicle emergency: Bike — Flat
   tyre. Location: Saat Rasta. …") and tap **Call now** or **Send on
   WhatsApp**.
4. Land the two-sided line: "Stranded drivers get help in one tap; local
   mechanics get a steady stream of customers instead of waiting at a chowk.
   Police also see breakdown hotspots from the logged requests."

### 3:15 – Impact and ask (15s)

Point at `/speedostatstraffic`: users joined, rides published, **completed
trips**, **verified community reports**, estimated carbon and fuel saved. Say:

> "Speedo is a pilot for one city with a config-file place list, so the same
> app is any tier-2 city. The prize money funds a municipal MoU and a
> three-month Solapur pilot with real parking operators."

## Judge questions and answers

- **"How is this different from Ola/Uber?"** — They are metro taxi companies;
  Speedo is civic infrastructure for tier-2/3 cities they don't serve: rides +
  verified traffic + parking + safety in one app, with police and parking
  operators as built-in supply anchors.
- **"Is the AI real?"** — Yes, and it is honest AI: a transparent, unit-tested
  baseline model (`speedo-ai-dispatcher-v2`) with an optional LLM adapter that
  is schema-validated and never writes to Firestore. Swap in LightGBM later
  without changing the API contract.
- **"What about payments?"** — Deliberately not faked. Real settlement needs a
  provider, merchant KYC, and webhooks; we show the roadmap instead of a
  placeholder that could mislead users or judges.
- **"Privacy?"** — No raw prompts or ride documents leave the server; share
  links are token-hashed and expire; AI command audit stores pseudonymous
  metadata only.
- **"Scale?"** — Places are a shared config (`shared/places.json`); the model
  is city-agnostic; Firebase scales horizontally.

## Fallback plan (do this the night before)

1. **Record a screen capture** of the full run-through above (2–3 minutes,
   1080p, voice-over in the pitch order). Keep it on the laptop **and** phone.
2. Run the demo against `npm run demo` (zero credentials) — it cannot be
   broken by venue Wi-Fi because Overpass/Retell calls are optional and the AI
   snapshot falls back to demo data.
3. If the browser freezes during the simulation, reload `/ai-dispatcher` and
   click **Simulate 6 PM rush** again — the simulator is idempotent and writes
   nothing.
4. Keep this file and `docs/AI_DISPATCHER.md` open in a second tab for the
   architecture questions.

## Demo-day checklist

- [ ] `npm ci && npm run check` passes on the demo laptop (lint, i18n, 88 tests, build)
- [ ] Node 22 installed; `npm run demo` starts cleanly on a fresh shell
- [ ] Fallback video recorded and copied to two devices
- [ ] A police demo account (custom claim) exists if you plan to show the
      community-report verification queue live — or set `POLICE_SERVICE_ID`,
      `POLICE_PASSWORD`, and `POLICE_AUTH_UID` in `backend/.env` so the
      "Traffic police sign in" card on the login page works with the shared
      service ID (e.g. `SOLAPUR-POLICE-01` / `police123`)
- [ ] Phone + laptop both signed in before the pitch; Do-Not-Disturb on
- [ ] Window width ~1280px so the 3D background and layouts look their best
