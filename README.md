# JATAYU

**One Nation. Independent Navigation.**

JATAYU is an open-source, India-first multi-platform navigation ecosystem with a NavIC-first positioning architecture, built under the **GNU General Public License v3.0**.

> **Honest Capability Notice (Milestone 1):**  
> JATAYU does **not** own or operate NavIC satellites. Live NavIC reception requires a compatible NavIC receiver or supported device integration and has **not** yet been hardware-verified. Browser geolocation is offered only as an optional convenience and is **never** labelled as NavIC, nor is US GPS silently substituted when NavIC is unavailable.

---

## Ecosystem Editions

1. **JATAYU Web (`apps/web`)** — Map-first TypeScript + React + Vite + Leaflet web application opening directly into the interactive map (search, directions, route display, navigation mode, configurable tile styles, and optional diagnostics).
2. **JATAYU PC (`apps/pc`)** — Reserved for Milestone 3: native C++ / Qt 6 / CMake desktop application opening directly into a full-window map interface.
3. **JATAYU Mobile (`apps/android`)** — Reserved for Milestone 4: native Java / Gradle / MapLibre Native Android application launching directly into the map screen.

---

## Monorepo Architecture

```text
JATAYU/
├── apps/
│   ├── web/                # Map-first React + Vite + Leaflet web app (M1/M2)
│   ├── pc/                 # Reserved for Qt 6 + C++ + CMake desktop app (M3)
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

## Licensing & Free-Tier Boundaries

- **Software License:** [GNU GPL-3.0](LICENSE)
- **Map Data:** © OpenStreetMap contributors ([ODbL 1.0](NOTICE))
- **Free-Tier Policy:** Target ₹0 expenditure using open-source tools and free tiers. Public OpenStreetMap tile, Nominatim, and OSRM servers have strict usage limits and are never assumed to provide unlimited free production traffic.
