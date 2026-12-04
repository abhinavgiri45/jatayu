# JATAYU — Milestone 2 Completion Report (Web Navigation Experience)

**Date:** 2026-12-04  
**Repository:** https://github.com/abhinavgiri45/jatayu (`main`)  
**Local Directory:** `C:\JATAYU`  
**Expenditure:** ₹0  

---

## 1. Requirement Status Matrix

| Requirement | Status | Summary & Evidence |
| --- | --- | --- |
| **1. Audit Milestone 1** | `COMPLETE` | Audited all M1 workspaces (`apps/web`, `services/api`, `packages/api-contracts`, `packages/shared`), removed 2 unused legacy files (`useSimulator.ts`, `navigation.ts`), verified M1 build/tests before M2 changes. |
| **2–3. Map-First Interface & Design** | `COMPLETE` | Opens directly into full-screen Leaflet OpenStreetMap view (`100vw × 100dvh`) with Survey-of-India-aligned composite India boundary overlay (`india-boundary.geojson`, CC-0), search bar, suggestions, layers, zoom, compass, and locate controls. |
| **4. Place Search & Geocoding** | `COMPLETE` | Debounced search (`350ms` + `AbortController`) via `GET /api/v1/search` backed by `NominatimGeocodingProvider`, empty/error states, reverse geocoding on map tap, and India-biased viewbox. |
| **5. Current Location (NavIC-First)** | `COMPLETE` | `usePositioning` + `validateGeoReading` handle permission granted/denied, timeouts, unavailable readings, stale (`>60s`), and low-accuracy (`>500m`) readings. Browser geolocation is never labelled as NavIC and US GPS is never silently substituted. |
| **6. Destination Selection** | `COMPLETE` | Select search suggestion or map pin, move map, show marker, open Directions, change or clear destination (`Clear` button). |
| **7. Directions & Routing** | `COMPLETE` | `OsrmRoutingProvider` (`POST /api/v1/routes`) supports starting point autocomplete + `Locate` + `⇅ Swap`, destination, `driving` and `walking` profiles, route alternatives, GeoJSON polylines, distance/duration, turn-by-turn steps, and clear no-route/error handling. |
| **8. Dedicated Navigation Mode** | `COMPLETE` | `NavigationOverlay` + `computeRouteProgress()` compute real route progress, remaining distance, proportional ETA (only when duration is valid), off-route detection (`>120m`), permission-loss/unavailable position banners, Re-centre, and Exit. Voice TTS is honestly marked as not implemented. |
| **9. Backend Integration & Limits** | `COMPLETE` | Extended existing Hono Worker (`services/api`) with `8s` `AbortSignal.timeout`, malformed-JSON guards (`502`), `120s` search cache header, and per-isolate rate limiting (`429`). |
| **10. Performance Optimization** | `COMPLETE` | `DiagnosticsModal` lazy-loaded (`3.33 kB` split chunk), `MapCanvas`/`MapControls` memoized with `React.memo`, `AbortController` search cancellation, `prefers-reduced-motion` support. Measured browser metrics: **6.54 MB JS heap**, **93 DOM nodes**, **0 console errors**. |
| **11. Mobile Web Responsiveness** | `COMPLETE` | Verified at `390×844` (`overflowX: false`) for both full-screen map and mobile Directions sheet. |
| **12. Automated Tests** | `COMPLETE` | **33/33 unit tests passed** (`@jatayu/api-contracts`: 2, `@jatayu/shared`: 11, `@jatayu/api`: 11, `@jatayu/web`: 9) plus `npm run typecheck` and `npm run build`. |
| **13. Screenshots & Evidence** | `COMPLETE` | 8 genuine screenshots captured from running app & test suite under `docs/evidence/M2/`. |
| **14. Documentation** | `COMPLETE` | Updated `README.md`, `NOTICE`, `docs/architecture/API.md`, `docs/architecture/PROVIDER_EVALUATION.md`, and `docs/architecture/ECOSYSTEM.md`. |
| **16. Public Cloudflare Re-deployment** | `BLOCKED` | Held per Section 16 (*"Do not deploy publicly without explicit user approval"*); additionally, target `https://jatayu.pages.dev/` remains globally occupied on Cloudflare (`HTTP 503`). |

---

## 2. Files Changed / Added in Milestone 2

- **Backend (`services/api`):** [src/providers.ts](file:///C:/JATAYU/services/api/src/providers.ts), [src/index.ts](file:///C:/JATAYU/services/api/src/index.ts), [test/api.test.ts](file:///C:/JATAYU/services/api/test/api.test.ts)
- **Web (`apps/web`):** [src/utils/navigationMath.ts](file:///C:/JATAYU/apps/web/src/utils/navigationMath.ts), [src/hooks/usePositioning.ts](file:///C:/JATAYU/apps/web/src/hooks/usePositioning.ts), [src/services/apiClient.ts](file:///C:/JATAYU/apps/web/src/services/apiClient.ts), [src/components/PlaceDirectionsPanel.tsx](file:///C:/JATAYU/apps/web/src/components/PlaceDirectionsPanel.tsx), [src/components/NavigationOverlay.tsx](file:///C:/JATAYU/apps/web/src/components/NavigationOverlay.tsx), [src/components/MapCanvas.tsx](file:///C:/JATAYU/apps/web/src/components/MapCanvas.tsx), [src/components/MapControls.tsx](file:///C:/JATAYU/apps/web/src/components/MapControls.tsx), [src/styles/theme.css](file:///C:/JATAYU/apps/web/src/styles/theme.css), [src/App.tsx](file:///C:/JATAYU/apps/web/src/App.tsx), [test/navigation.test.ts](file:///C:/JATAYU/apps/web/test/navigation.test.ts) *(removed unused M1 legacy files `useSimulator.ts` and `types/navigation.ts`)*
- **Docs:** [README.md](file:///C:/JATAYU/README.md), [docs/architecture/API.md](file:///C:/JATAYU/docs/architecture/API.md), [docs/architecture/PROVIDER_EVALUATION.md](file:///C:/JATAYU/docs/architecture/PROVIDER_EVALUATION.md), [docs/MILESTONE_2_REPORT.md](file:///C:/JATAYU/docs/MILESTONE_2_REPORT.md)

---

## 3. Dependencies Added

None — Milestone 2 introduced **zero** new npm packages, keeping the bundle lightweight for modest hardware.

---

## 4. Build & Test Results

- `npm run build`: Passed (`apps/web/dist` JS `414.87 kB` + lazy `DiagnosticsModal` chunk `3.33 kB`, CSS `24.12 kB`)
- `npm run typecheck`: Passed across all 4 workspaces
- `npm test`: **33/33 passed** (0 failures, 0 skipped)
- Browser verification (`1440×900` & `390×844` against local `wrangler dev` + `vite preview`): `0` console errors, `6.54 MB` JS heap, `93` DOM nodes, `overflowX: false`

---

## 5. Evidence Paths (`docs/evidence/M2/`)

1. [map/01-initial-map.png](file:///C:/JATAYU/docs/evidence/M2/map/01-initial-map.png)
2. [search/02-search-suggestions.png](file:///C:/JATAYU/docs/evidence/M2/search/02-search-suggestions.png)
3. [destination/03-selected-destination.png](file:///C:/JATAYU/docs/evidence/M2/destination/03-selected-destination.png)
4. [directions/04-calculated-route.png](file:///C:/JATAYU/docs/evidence/M2/directions/04-calculated-route.png)
5. [navigation/05-navigation-mode.png](file:///C:/JATAYU/docs/evidence/M2/navigation/05-navigation-mode.png)
6. [mobile-responsive/06-mobile-map.png](file:///C:/JATAYU/docs/evidence/M2/mobile-responsive/06-mobile-map.png)
7. [mobile-responsive/07-mobile-directions.png](file:///C:/JATAYU/docs/evidence/M2/mobile-responsive/07-mobile-directions.png)
8. [testing/08-tests-and-build.png](file:///C:/JATAYU/docs/evidence/M2/testing/08-tests-and-build.png)

---

## 6. Known Limitations & Remaining Tasks

- Public OpenStreetMap tile, Nominatim, and OSRM demo servers enforce strict fair-use rate limits and are not unlimited production infrastructure.
- Voice turn-by-turn guidance (TTS), live traffic, road closures, and offline tile packages are not implemented in M2.
- Underlying public OSM raster tiles still show *de facto* lines underneath the Survey-of-India-aligned boundary overlay until self-hosted MapLibre/Protomaps vector tiles are introduced.
- Milestone 3 (Native C++ / Qt 6 PC), Milestone 4 (Native Java / Android), and Milestone 5 (Real NavIC receiver hardware integration) remain unstarted pending approval.
