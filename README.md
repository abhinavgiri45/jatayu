# JATAYU

**One Nation. Independent Navigation.**

JATAYU is an open-source, India-first multi-platform navigation ecosystem with a NavIC-first positioning architecture, built under the **GNU General Public License v3.0**.

> **Honest Capability Notice (Milestone 1):**  
> JATAYU does **not** own or operate NavIC satellites. Live NavIC reception requires a compatible NavIC receiver or supported device integration and has **not** yet been hardware-verified. Browser geolocation is offered only as an optional convenience and is **never** labelled as NavIC, nor is US GPS silently substituted when NavIC is unavailable.

---

## Ecosystem Editions

1. **JATAYU Web (`apps/web`) — Milestone 2 Complete (Local Verification)** — Map-first TypeScript + React + Vite + Leaflet web navigation app opening directly into India with Survey-of-India-aligned composite boundaries (`india-boundary.geojson`, CC-0), debounced place search (`AbortController`), origin autocomplete & swap, driving/walking multi-route directions with turn steps, live location validation (stale/timeout/denied handling without ever labelling browser geolocation as NavIC), real route-progress Navigation Mode, and lazy-loaded diagnostics.
2. **JATAYU PC (`apps/pc`) — Milestone 3 Complete (Native Windows C++ / Qt 6 / QML)** — Genuine native C++17 / Qt 6 / Qt Quick / QML desktop application (`CMake` + `Ninja`) opening directly into a full-window interactive India map (`QtLocation` + OpenStreetMap + Survey-of-India-aligned composite boundary overlay), live search & reverse geocoding, driving/walking multi-route directions, turn-by-turn HUD, native Windows `QGeoPositionInfoSource` integration without claiming Windows location is NavIC-verified, `QSettings` window/map persistence, keyboard shortcuts, and legacy GPU fallback (`--software-render`).
3. **JATAYU Mobile (`apps/android`)** — Reserved for Milestone 4: native Java / Gradle / MapLibre Native Android application launching directly into the map screen.

---

## Monorepo Architecture

```text
JATAYU/
├── apps/
│   ├── web/                # Map-first React + Vite + Leaflet web app (M1/M2)
│   ├── pc/                 # Native C++17 + Qt 6 + QML + CMake desktop app (M3)
│   └── android/            # Reserved for Java + MapLibre Android app (M4)
├── services/
│   └── api/                # Cloudflare Workers + Hono TypeScript API
├── packages/
│   ├── api-contracts/      # Shared v1 API contracts across Web, PC, Mobile & API
│   └── shared/             # NavIC-first PositionProvider, NMEA/RINEX & simulator
├── docs/
│   ├── architecture/       # Ecosystem & MapLibre evaluation docs
│   ├── navic/              # ISRO NavIC ICD policy & hardware spec index
│   ├── licensing/          # GPL-3.0 & OpenStreetMap ODbL attribution summary
│   └── evidence/M1/        # Genuine screenshots across web/backend/github/pc/android
├── LICENSE                 # GNU GPL-3.0
├── NOTICE                  # Third-party & ODbL 1.0 attribution
├── CONTRIBUTING.md
└── SECURITY.md
```

---

## Backend API Endpoints (`services/api`)

- `GET /api/health`
- `GET /api/v1/status`
- `GET /api/v1/search` (Nominatim-compatible geocoding provider abstraction)
- `GET /api/v1/reverse-geocode`
- `POST /api/v1/routes` (OSRM-compatible driving & walking routing provider abstraction)
- `GET /api/v1/position/status` (NavIC-first status without silent GPS substitution)
- `GET /api/v1/receiver-policy` (ISRO SIS ICD metadata)

---

## Local Development & Verification

```bash
npm install
npm run build
npm run typecheck
npm test

# Run local Cloudflare Worker API (http://127.0.0.1:8787)
npm run dev:api

# Run map-first web app (http://localhost:5173)
npm run dev:web
```

---

## Documentation Index

- [Ecosystem Architecture](docs/architecture/ECOSYSTEM.md) & [MapLibre Evaluation](docs/architecture/MAPLIBRE_EVALUATION.md)
- [Provider Evaluation (Nominatim & OSRM)](docs/architecture/PROVIDER_EVALUATION.md)
- [Backend API Specification](docs/architecture/API.md)
- [Official NavIC Integration Policy](docs/NAVIC_INTEGRATION_POLICY.md) & [Hardware Requirements](docs/HARDWARE_REQUIREMENTS.md)
- [Milestone 2 Report](docs/MILESTONE_2_REPORT.md)
- [Milestone 3 Report](docs/MILESTONE_3_REPORT.md)

---

## Licensing & Free-Tier Boundaries

- **Software License:** [GNU GPL-3.0](LICENSE)
- **Map & Boundary Data:** © OpenStreetMap contributors ([ODbL 1.0](NOTICE)); official India composite boundary overlay derived from DataMeet (`india-composite.geojson`, CC-0)
- **Free-Tier Policy:** Target ₹0 expenditure using open-source tools and free tiers. Public OpenStreetMap tile, Nominatim, and OSRM servers have strict usage limits and are never assumed to provide unlimited free production traffic.
- **Known M2 Limitations:** Voice turn-by-turn TTS is not yet implemented; real-time traffic and road closures are not available; physical NavIC receiver integration is deferred to Milestone 5.
