# JATAYU

**One Nation. Independent Navigation.**

JATAYU is an open-source Indian navigation technology initiative aiming to develop an independent navigation ecosystem using Indian satellite navigation infrastructure (NavIC / IRNSS, GAGAN), indigenous software, and open geographical data.

> **Important Technical Distinction (Milestone 1):**  
> JATAYU does **not** own or operate NavIC satellites. In Milestone 1 (Foundation), JATAYU provides modular positioning interfaces, a clearly labelled software positioning simulator, an OpenStreetMap-backed Leaflet web interface, and a Cloudflare Workers + Hono API. Real NavIC receiver hardware integration is scheduled for Milestone 2 and is **not** yet implemented.

---

## Mission & Long-Term Vision

- **Mission:** Develop an Indian-owned, open-source navigation platform capable of providing positioning, maps, routing, and navigation without depending on US GPS for its intended positioning service.
- **Long-Term Vision:** Research indigenous navigation receivers, positioning technology, and eventually independent satellite navigation infrastructure.
- **Budget Target:** ₹0 — built strictly with free/open-source software and free-tier cloud infrastructure.

---

## Architecture Overview

```
NavIC receiver (M2+) ──▶ Positioning software (@jatayu/shared) ──▶ JATAYU API (services/api) ──▶ Applications (apps/web)
```

### Repository Structure

```
JATAYU/
├── apps/web/               # React + TypeScript + Vite + Leaflet web platform
├── services/api/           # Cloudflare Workers + Hono TypeScript API
├── packages/shared/        # Constellation-agnostic types, validation & simulator
├── docs/                   # Architecture, Positioning, Roadmap, Security & M1 evidence
├── .github/workflows/      # Automated CI verification workflow
├── LICENSE                 # GNU General Public License v3.0
├── NOTICE                  # Third-party software & OpenStreetMap ODbL attribution
└── CONTRIBUTING.md         # Contribution guidelines
```

---

## Implemented in Milestone 1 (v0.1.0)

- **Shared Positioning Core (`@jatayu/shared`):**
  - Documented interfaces for `GnssReceiverInput`, `NavicReceiverInput`, `Coordinates`, `AccuracyEstimate`, `PositionObservation`, `PositioningEngineOutput`, and `LocationDataModel`.
  - Modular `ModularPositioningEngine` supporting pluggable `PositioningProvider` instances.
  - WGS-84 coordinate validator with NavIC primary coverage bounding check (`30°S–50°N, 30°E–130°E`).
  - Explicitly labelled `SimulatedNavicProvider` (`isSimulated: true`, `provenance: 'SIMULATED_SYNTHETIC'`).
- **Backend Edge API (`@jatayu/api`):**
  - `GET /api/health` returning `{ "name": "JATAYU", "status": "operational", "version": "0.1.0" }`.
  - `GET /api/v1/status`, `GET /api/v1/position`, and `GET /api/v1/satellites` placeholders reporting honestly that real receiver integration is not yet implemented.
  - `POST /api/v1/validate-coordinates` with JSON schema validation.
  - Strict origin-checked CORS and consistent JSON error handling.
- **Web Application (`@jatayu/web`):**
  - Nine navigable sections (Home, About JATAYU, Technology, NavIC, Maps, Developer Platform, Roadmap, Open Source, Documentation).
  - Interactive Leaflet + OpenStreetMap viewer coupled to the M1 positioning simulator.
  - Live API Inspector and interactive coordinate validator.

---

## Live Deployments (Milestone 1)

- **Website (Cloudflare Pages):** https://jatayu-5dm.pages.dev
- **API (Cloudflare Workers):** https://jatayu-api.abhinavgiri370.workers.dev/api/health

---

## Quick Start (Local Development)

Prerequisites: Node.js LTS, npm, Git, and Wrangler CLI.

```bash
# Install workspace dependencies
npm install

# Build shared library & frontend
npm run build

# Run TypeScript checks across all packages
npm run typecheck

# Run unit tests
npm test

# Start frontend dev server (http://localhost:5173)
npm run dev:web

# Start Cloudflare Worker API locally
npm run dev:api
```

---

## Licensing & Attribution

- **Source Code:** Licensed under the [GNU General Public License v3.0](LICENSE) (`GPL-3.0-or-later`).
- **Map Data:** Map tiles and geographic datasets rendered via Leaflet are provided by OpenStreetMap contributors under the **Open Database License (ODbL 1.0)** and are **not** relicensed under GPL-3.0. See [NOTICE](NOTICE) for full details.
