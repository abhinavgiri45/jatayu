# JATAYU Architecture (Milestone 1)

## 1. Design Goals

- **Lightweight Footprint:** Runs smoothly on modest developer hardware (8 GB RAM, HDD, Windows/Linux) with zero container overhead.
- **Modular Decoupling:** Separates positioning sources (`@jatayu/shared`), edge API delivery (`services/api`), and map visualization (`apps/web`).
- **No GPS Assumption:** Every coordinate observation carries explicit `primarySystem`, `contributingSystems`, `provenance`, and `isSimulated` fields.

## 2. Pipeline Flow

```
[NavIC / GNSS Receiver (M2+)]
        │  NMEA-0183 (GI/GN) / Serial / WebSocket
        ▼
[@jatayu/shared Positioning Engine]
        │  Validation + Modular PositioningProvider
        ▼
[services/api (Cloudflare Worker + Hono)]
        │  JSON REST API + Strict CORS
        ▼
[apps/web (React + Vite + Leaflet)]
        │  OpenStreetMap ODbL Tiles + Telemetry UI
        ▼
[End-User / Developer Applications]
```

## 3. Workspace Modules

### `packages/shared` (`@jatayu/shared`)
- `src/types.ts`: Domain interfaces (`Coordinates`, `AccuracyEstimate`, `GnssReceiverInput`, `NavicReceiverInput`, `PositionObservation`, `PositioningEngineOutput`, `LocationDataModel`).
- `src/validation.ts`: WGS-84 coordinate validator and NavIC primary coverage bounding check (`30°S–50°N, 30°E–130°E`).
- `src/simulator.ts`: `SimulatedNavicProvider` and `INDIA_SIMULATION_ANCHORS` used strictly in M1.
- `src/engine.ts`: `ModularPositioningEngine` managing pluggable `PositioningProvider` instances.

### `services/api` (`@jatayu/api`)
- Cloudflare Worker built with Hono and TypeScript.
- `GET /api/health`: Canonical health response.
- `GET /api/v1/status`: Reports M1 capability flags (`navicReceiverHardwareIntegration: false`).
- `GET /api/v1/position`: Honest placeholder stating receiver integration is not yet implemented.
- `GET /api/v1/satellites`: Honest placeholder returning `[]` and stating receiver integration is not yet implemented.
- `POST /api/v1/validate-coordinates`: Validates incoming coordinate JSON via `@jatayu/shared`.

### `apps/web` (`@jatayu/web`)
- React 19 + Vite + Leaflet single-page application.
- Consumes `@jatayu/shared` directly for live simulator playback and coordinate validation.
- Connects to `@jatayu/api` via the Developer Platform API Inspector.
