# JATAYU Backend API Specification (v1 — Milestone 2)

Implemented in `services/api/src/index.ts` using **Cloudflare Workers + Hono + TypeScript**, consuming shared contracts from `@jatayu/api-contracts`.

---

## Rate Limits & Error Handling

- **Rate Limiting:** Per-isolate sliding window (`60 requests/min` default on `/api/v1/*`, returning `429 RATE_LIMIT_EXCEEDED`).
- **Upstream Protection:** 8-second `AbortSignal.timeout`, strict JSON validation, and `502` JSON error envelopes (`GEOCODING_UPSTREAM_ERROR`, `REVERSE_GEOCODE_UPSTREAM_ERROR`, `ROUTING_UPSTREAM_ERROR`) whenever an external provider fails or returns invalid data.
- **CORS:** Restricted to configured `ALLOWED_ORIGINS` (production `jatayu-5dm.pages.dev` / `jatayu.pages.dev`, plus localhost in non-production environments).

---

## Versioned Endpoints

| Method & Path | Purpose | Validation & Behavior |
| --- | --- | --- |
| `GET /api/health` | Service health check | Returns `{ name: "JATAYU", status: "operational", version: "0.1.0" }`. |
| `GET /api/v1/status` | Capabilities & provider summary | Reports active geocoding/routing providers, `navicReceiverHardwareIntegration: false`, `voiceGuidance: false`. |
| `GET /api/v1/search?q=...&limit=6&lat=...&lon=...` | Place search & suggestions | `q` 2–120 chars, `limit` 1–15, optional WGS-84 bias coordinates. Never fabricates places if empty. |
| `GET /api/v1/reverse-geocode?lat=...&lon=...` | Reverse geocode map tap | Validates WGS-84 bounds; returns `{ found: false, place: null }` when empty. |
| `POST /api/v1/routes` | Route calculation | Body `{ origin, destination, profile: "driving" \| "walking", alternatives? }`. Returns GeoJSON-derived `[lat, lon]` geometry, steps, distance, duration, `voiceGuidanceImplemented: false`. |
| `GET /api/v1/position/status` | NavIC-first positioning state | Always reports `gpsSilentlySubstituted: false`, `browserGeolocationIsNavic: false`, `requiresCompatibleReceiver: true`. |
| `GET /api/v1/receiver-policy` | Official ISRO SIS ICD metadata | Reports non-HTTP RF signal architecture, L5/S/L1 SPS bands, NMEA `GI`/`GN`, RINEX `I`. |
