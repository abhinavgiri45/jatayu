# JATAYU Multi-Platform Ecosystem Architecture

## Three Coordinated Editions

| Edition | Stack | Map Engine | Entry Experience | Milestone |
| --- | --- | --- | --- | --- |
| **JATAYU Web** | TypeScript, React, Vite | Leaflet (MapLibre GL JS path documented) | Opens directly into full-screen map | M1–M2 |
| **JATAYU PC** | C++, Qt 6, CMake | Qt Location / QML (MapLibre Native evaluated for M3) | Opens directly into full-window native map | M3 |
| **JATAYU Mobile** | Java, Android Studio, Gradle | MapLibre Native Android | Launches directly into native Android map | M4 |

## Shared API & Positioning Contracts

- **`packages/api-contracts` (`@jatayu/api-contracts`):** Defines the versioned REST JSON schemas (`GET /api/v1/status`, `GET /api/v1/search`, `GET /api/v1/reverse-geocode`, `POST /api/v1/routes`, `GET /api/v1/position/status`) shared consistently across Web, PC, Mobile, and Workers.
- **`packages/shared` (`@jatayu/shared`):** Houses the NavIC-first positioning abstraction (`PositionProvider`, `NavICPositionProvider`, `NavicReceiverAdapter`, NMEA 0183 parser, RINEX helpers, coordinate validation, and testing simulator), strictly isolated from UI/mapping layers.
- **`services/api` (`@jatayu/api`):** Cloudflare Workers + Hono backend wrapping swappable `GeocodingProvider` (Nominatim-compatible) and `RoutingProvider` (OSRM-compatible) interfaces.

## Zero-Cost Free-Tier & Usage Limitations

- Public OpenStreetMap tile servers (`tile.openstreetmap.org`), public Nominatim (`nominatim.openstreetmap.org`), and public OSRM demo servers (`router.project-osrm.org`) enforce strict fair-use rate limits and **must not** be assumed to provide unlimited free production traffic.
- All map tile layers and geocoding/routing providers are abstracted behind configuration and provider interfaces so self-hosted or community instances (e.g., Protomaps PMTiles, Valhalla, Photon/Nominatim) can be swapped in without rewriting client applications.
- Offline map packages (MBTiles / PMTiles regions) are supported conceptually in the architecture by keeping map style templates and tile endpoints configurable per edition.
