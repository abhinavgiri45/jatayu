# JATAYU Development Roadmap

## Milestone 1 — Foundation (Current: v0.1.0)
- [x] Lightweight TypeScript monorepo (`apps/web`, `services/api`, `packages/shared`)
- [x] Shared positioning interfaces, coordinate validation, and labelled simulator
- [x] Cloudflare Workers + Hono API (`/api/health` + honest v1 placeholders)
- [x] Original JATAYU React + Leaflet + OpenStreetMap website
- [x] GNU GPL-3.0 licensing, OpenStreetMap ODbL attribution, and documentation

## Milestone 2 — Receiver Hardware Integration (Planned; Awaiting Approval)
- [ ] Serial / USB-UART / WebSocket local bridge for NavIC L5/S/L1 receivers
- [ ] Checksum-verified NMEA-0183 (`GI` / `GN`) parser provider
- [ ] Real hardware telemetry ingestion into JATAYU API (when user-authorized)

## Milestone 3 — Routing, Geocoding & D1 Persistence (Planned)
- [ ] OpenStreetMap road-graph routing integration
- [ ] Cloudflare D1 schema for anonymized signal-quality logs
- [ ] Offline-friendly vector tile workflows for Indian corridors

## Milestone 4 — Indigenous Receiver & SDR Research (Long-Term)
- [ ] Open-source RF/SDR baseband research for civil NavIC signals
- [ ] Multi-constellation integrity & timing tools for Indian academic labs
