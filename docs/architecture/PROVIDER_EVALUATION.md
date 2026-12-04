# Geocoding, Routing & Tile Provider Evaluation (Milestone 2)

JATAYU accesses external map, geocoding, and routing services strictly behind replaceable provider interfaces (`GeocodingProvider`, `RoutingProvider`, `MAP_STYLE_LAYERS`) so any provider can be swapped without rewriting client applications.

---

## 1. Geocoding Provider Evaluation

| Candidate | License / Data | Free Public Limits | M2 Selection & Rationale |
| --- | --- | --- | --- |
| **Nominatim (OpenStreetMap)** | GPLv2 software, ODbL 1.0 data | Public `nominatim.openstreetmap.org` strictly caps usage (~1 req/sec, requires identifiable `User-Agent`, no bulk/autocomplete abuse) | **Selected via `NominatimGeocodingProvider`** for M2 verification with 350 ms debouncing, `AbortController` cancellation, 120s HTTP `Cache-Control`, 8s timeout, and per-isolate rate limiting (`429`). Self-hosted Nominatim or Photon is recommended for scale. |
| **Photon (Komoot)** | Apache-2.0, ODbL 1.0 data | Public demo server best-effort only; no SLA | Compatible replacement behind `GeocodingProvider` if self-hosted later. |

---

## 2. Routing Provider Evaluation

| Candidate | License / Data | Travel Profiles | M2 Selection & Rationale |
| --- | --- | --- | --- |
| **OSRM (`router.project-osrm.org`)** | BSD-2-Clause, ODbL 1.0 data | `driving`, `foot` (walking), `bike` with step maneuvers & alternatives | **Selected via `OsrmRoutingProvider`** for M2 because it returns GeoJSON polylines, distance/duration totals, alternatives, and step maneuvers at ₹0 cost. Public demo server is **not** unlimited production infrastructure and is guarded by 8s timeout, 429 rate limiting, and explicit error propagation. |
| **Valhalla** | MIT, ODbL 1.0 data | Multimodal turn-by-turn, matrix, isochrones | Evaluated as strong self-hosted M3+ upgrade behind `RoutingProvider` for India-specific truck/two-wheeler profiles. |

---

## 3. Map Tiles & India Boundary Alignment

- **Base Tiles:** OpenStreetMap standard (`tile.openstreetmap.org`, ODbL 1.0), CyclOSM (`tile-cyclosm.openstreetmap.fr`), and keyless CSS Night mode (`MAP_STYLE_LAYERS`).
- **India Boundary Overlay:** Public OSM tiles depict *de facto* lines in Jammu & Kashmir and Ladakh. JATAYU overlays `apps/web/public/data/india-boundary.geojson` (simplified from DataMeet `india-composite.geojson`, **CC-0**) by default so India's full Survey-of-India-aligned territory is clearly delineated.
- **Future Self-Hosted Vector Path:** Migrating to self-hosted MapLibre GL JS + Protomaps PMTiles with custom Survey-of-India boundary relations removes external tile limits and renders official borders natively in base tiles.
