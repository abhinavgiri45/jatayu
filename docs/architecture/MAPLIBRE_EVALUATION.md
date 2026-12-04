# MapLibre & Vector Map Evaluation

## 1. JATAYU Web (`apps/web`)
- **Milestone 1–2:** Uses **Leaflet 1.9** with configurable raster tile providers (`MAP_STYLE_LAYERS` in `apps/web/src/config/mapStyles.ts`) for minimal bundle footprint and immediate OpenStreetMap compatibility.
- **Vector Upgrade Path:** When India-focused vector styles, 3D tilt, or client-side offline PMTiles are needed, `MapCanvas.tsx` can be replaced behind its prop contract with **MapLibre GL JS** without altering search, routing, or NavIC positioning hooks.

## 2. JATAYU PC (`apps/pc` — Milestone 3)
- **Primary Framework:** Qt 6 (`Qt Location` / QML map viewport + C++ backend services).
- **MapLibre Native Desktop Evaluation Criteria (to verify in M3 before adopting):**
  1. Windows MSVC / MinGW prebuilt ABI compatibility with Qt 6.x on Windows 10+.
  2. API stability of `maplibre-native-qt` bindings for CMake builds on modest 8 GB RAM hardware.
  3. Zero-cost offline vector tile (MBTiles/PMTiles) rendering support.

## 3. JATAYU Mobile (`apps/android` — Milestone 4)
- **Selected Map SDK:** **MapLibre Native Android** integrated inside a native Java + Gradle Android application (not a WebView wrapper).
