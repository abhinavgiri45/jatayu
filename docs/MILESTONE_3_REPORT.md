# JATAYU Milestone 3 Completion Report — Native Windows PC Application

**Date:** 2026-12-04  
**Milestone:** 3 — Native Windows PC Application (`apps/pc`)  
**Target Environment:** Windows 10 Pro 64-bit, Intel Core i5-2400, 8 GB RAM, HDD, Intel HD Graphics 2000 (`Intel(R) HD Graphics`)

---

## 1. M2 Audit Summary (Pre-M3 Check)

- **M2 Repository & APIs:** Verified `apps/web`, `services/api` (`/api/health`, `/api/v1/search`, `/api/v1/reverse-geocode`, `/api/v1/routes`), `packages/api-contracts`, `packages/shared`, and `docs/MILESTONE_2_REPORT.md` were intact.
- **Public API & Website Update:** Initially `https://jatayu-api.abhinavgiri370.workers.dev` remained at M1 `v0.1.0` without `/api/v1/search`, so M3 screenshots were captured against local `@jatayu/api` (`http://127.0.0.1:8787`). Upon explicit user approval to update the website and public backend, `@jatayu/api` (`https://jatayu-api.abhinavgiri370.workers.dev`, Version ID `aaf21821-9921-496a-b983-2de51cced885`) and `@jatayu/web` (`https://jatayu-5dm.pages.dev/`) were both deployed to Cloudflare and verified end-to-end with `jatayu-pc.exe` and headless browser QA. Target `https://jatayu.pages.dev/` remains globally occupied on Cloudflare (`503 Server Unavailable`).

---

## 2. Native Desktop Architecture Implemented (`apps/pc/`)

Genuine native **C++17 + Qt 6 (`6.12.1`) + Qt Quick / QML + CMake (`4.5.1`) + Ninja (`1.13.2`)** desktop application — zero WebView wrappers, Electron, or browser shortcuts.

- **Core & Persistence (`src/core/`):**
  - `Types.hpp`: `AutomaticPositioningMode` (`NAVIC_VERIFIED`, `DEVICE_LOCATION`, `NAVIC_UNAVAILABLE`, `LOCATION_PERMISSION_REQUIRED`), `PlaceResult`, `RouteStep`, `RouteOption`.
  - `AppSettings.hpp` / `.cpp`: Native `QSettings` persistence (organization/application isolated cleanly) storing API base URL, last map center/zoom, window dimensions (`1280x800` default), India boundary toggle, and strict NavIC-only preference.
- **Native Windows Location & NavIC Honesty (`src/location/WindowsLocationProvider.*`):**
  - Wraps `QGeoPositionInfoSource::createDefaultSource` automatically without external receiver setup.
  - Classifies generic Windows OS fixes strictly as **`DEVICE_LOCATION`** (never `NAVIC_VERIFIED`), handles `AccessError` (`LOCATION_PERMISSION_REQUIRED`), `ClosedError` / `UnknownSourceError` / missing hardware (`NAVIC_UNAVAILABLE` — *"Location Unavailable"*), staleness (`> 60 s`), low accuracy (`> 500 m`), and Strict NavIC-Only mode refusal without silent GPS substitution.
- **Networking (`src/networking/JatayuApiClient.*`):**
  - Uses `QNetworkAccessManager` with request timeouts (`6–10 s`) consuming `GET /api/health`, `GET /api/v1/search`, `GET /api/v1/reverse-geocode`, and `POST /api/v1/routes` from the existing JATAYU backend.
- **Navigation Controller (`src/routing/NavigationController.*`):**
  - Exposes search debouncing (`350 ms`), place selection, reverse geocoding on map tap, driving/walking routing, active turn-by-turn navigation state, and embedded `:/assets/india-boundary.geojson` (`indiaBoundaryPolygons`).
- **Platform & Legacy GPU Support (`src/platform/WindowsGraphicsHelper.*`):**
  - Queries DXGI adapter description; automatically selects `QSGRendererInterface::Software` if `HD Graphics 2000`, `HD Graphics 3000`, or `Microsoft Basic Render` is detected, or when `--software-render` is passed.
- **Native QML Interface (`qml/`):**
  - Opens directly into full-window `QtLocation` `Map` (`osm` plugin configured for OpenStreetMap custom tile host, avoiding Thunderforest API-key watermarks) + Survey-of-India-aligned `#1E3A8A` composite India boundary overlay, floating search/directions panels, bottom-right `MapControls`, bottom-left location-source pill, `StatusModal`, dedicated `NavigationOverlay`, custom window icon (`:/icons/jatayu.svg`), and keyboard shortcuts (`Ctrl+F`, `Ctrl+L`, `+`/`-`, `F11`, `Esc`, `Ctrl+Q`).

---

## 3. Build, Toolchain & Automated Test Verification

**Installed Free Open-Source Toolchain (MSYS2 UCRT64):**
- Compiler: `g++` (GNU `16.2.0`)
- Build tools: `cmake 4.5.1`, `ninja 1.13.2`
- Qt 6 packages: `qt6-base 6.12.1`, `qt6-declarative 6.12.1`, `qt6-positioning 6.12.1`, `qt6-location 6.12.1`, `qt6-svg 6.12.1`

**Commands Executed After Final Code Edit:**
```powershell
cmake -S C:/JATAYU/apps/pc -B C:/JATAYU/apps/pc/build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build C:/JATAYU/apps/pc/build --parallel 4
ctest --test-dir C:/JATAYU/apps/pc/build --output-on-failure
C:/JATAYU/apps/pc/build/jatayu_pc_tests.exe -o C:/JATAYU/apps/pc/build/qt_test_final.txt,txt
npm.cmd test
```

**Observed Results:**
- **`ctest` (`JatayuPcTests`):** `100% tests passed out of 1` (`4.96 sec`).
- **`jatayu_pc_tests.exe` (`TestJatayuPc`):** `Totals: 8 passed, 0 failed, 0 skipped, 0 blacklisted, 4810ms` across:
  1. `initTestCase`
  2. `testIndiaBoundaryLoadedAndIncludesLadakhAndArunachal` (`maxLat > 36.5`, `maxLon > 97.0`)
  3. `testBackendHealthCheckSuccessAndFailure` (local `QTcpServer` mock + connection-refused port error)
  4. `testSearchValidEmptyAndErrorStates` (valid suggestion, empty results notice, invalid JSON, 502 error propagation)
  5. `testReverseGeocodeAndRoutingLifecycle` (reverse geocode, origin search, driving route geometry/steps, navigation start/exit, no-route error state)
  6. `testWindowsLocationHonestyAndStates` (`AccessError` -> `LOCATION_PERMISSION_REQUIRED`, fresh OS fix -> `DEVICE_LOCATION` & never `NAVIC_VERIFIED`, stale fix `>60s`, Strict NavIC-only -> `NAVIC_UNAVAILABLE`)
  7. `testAppSettingsPersistence` (window width/height, map center/zoom persistence)
  8. `cleanupTestCase`
- **M1/M2 Regression Suite (`npm.cmd test`):** All 37 JS/TS tests passed (`@jatayu/api-contracts`: 2/2, `@jatayu/shared`: 15/15, `@jatayu/api`: 11/11, `@jatayu/web`: 9/9).

---

## 4. Live Application & Visual Evidence (`docs/evidence/M3/`)

All screenshots were captured directly from the compiled native `jatayu-pc.exe` window via Win32 `PrintWindow` (`PW_RENDERFULLCONTENT`) with zero QML runtime warnings logged (`JATAYU_LOG_FILE` empty):

1. `docs/evidence/M3/01_app_launch_full_map.png` — Direct launch (`1296x839`) into full India OSM map with `#1E3A8A` Survey-of-India composite boundary, search bar, and real desktop `Location Unavailable` pill.
2. `docs/evidence/M3/02_search_suggestions.png` — Live search results for `"India Gate, New Delhi"` from local M2 API.
3. `docs/evidence/M3/03_selected_destination.png` — Zoomed New Delhi OSM map with India Gate marker (`28.61293°, 77.22949°`) and `"Get Directions"` card.
4. `docs/evidence/M3/04_route_directions.png` — Calculated driving route (`Connaught Place` -> `India Gate`, `6 min • 4.2 km`, 12 turn steps) rendered as saffron polyline.
5. `docs/evidence/M3/05_navigation_mode.png` — Dedicated visual turn-by-turn HUD (`"Head right onto Inner Circle"`) with `Re-centre` / `Exit` and honest no-TTS notice.
6. `docs/evidence/M3/06_location_device_status.png` — Status modal showing simulated `DEVICE_LOCATION` state (*"Using built-in Windows location service. Constellation-level NavIC verification is not exposed by the OS."*) and DXGI report `Direct3D11 (Intel(R) HD Graphics)`. Note: `DEVICE_LOCATION` state UI was triggered via test fix injection because this desktop PC lacks GNSS hardware.
7. `docs/evidence/M3/07_location_permission_required.png` — `LOCATION_PERMISSION_REQUIRED` modal & `"Allow location"` status pill on simulated `AccessError`.
8. `docs/evidence/M3/08_desktop_window_resized.png` — Responsive resized native window (`976x719`).

Also verified `--software-render` CLI launch (`HasExited=False` cleanly after 4s) on this Intel i5-2400 (`Intel(R) HD Graphics`).

---

## 5. Milestone 3 Verification Status Matrix

| Area | Status | Notes |
| --- | --- | --- |
| Native C++17 / Qt 6 / QML / CMake app (`apps/pc`) | `COMPLETE` | Release build succeeded (`jatayu-pc.exe`), full map-first launch |
| India boundary overlay & OSM tiles (no API-key watermark) | `COMPLETE` | Custom OSM tile host + `#1E3A8A` Survey-of-India boundary rendered |
| M2 API search, reverse-geocode & routing integration | `COMPLETE` | Verified with `QTcpServer` unit tests and live local M2 API (`wrangler dev`) |
| Native Windows location abstraction & NavIC honesty | `COMPLETE` | Real PC shows `Location Unavailable` (`NAVIC_UNAVAILABLE`); `DEVICE_LOCATION` & `AccessError` tested via Qt Test and UI |
| Legacy Intel HD Graphics compatibility (`Direct3D11` + `--software-render`) | `COMPLETE` | Verified running natively on `Intel(R) HD Graphics` + `--software-render` path |
| Automated C++ tests (`TestJatayuPc`) & M1/M2 regression suite | `COMPLETE` | 8/8 Qt Test cases + 37/37 JS/TS tests passing |
| Live Windows hardware GNSS / physical NavIC fix | `UNVERIFIED` | Target i5-2400 desktop has no GNSS receiver/enabled Windows location sensor; OS does not expose NavIC constellations |
| Public Cloudflare Worker API & Pages website update | `COMPLETE` | Deployed `jatayu-api` (`aaf21821-9921-496a-b983-2de51cced885`) + `https://jatayu-5dm.pages.dev/`; verified search, routing & `jatayu-pc.exe` against live Worker. `https://jatayu.pages.dev/` remains `503` globally. |
| Voice TTS turn guidance & physical NavIC receiver driver | `UNVERIFIED` | Intentionally deferred beyond M3 scope (visual guidance active) |
