# Positioning & NavIC Integration Specification

## 1. Technical Distinction

JATAYU distinguishes three independent engineering domains:
1. **Satellite Positioning:** Computing receiver position, velocity, and time (PVT) from radio-frequency signals broadcast by satellites (such as India's NavIC / IRNSS constellation). JATAYU does **not** own or operate satellites.
2. **Map Hosting:** Rendering base geographical tiles (via Leaflet and OpenStreetMap ODbL data).
3. **Geocoding & Routing:** Resolving place names and computing travel paths over road-network graphs.

## 2. Core Data Interfaces (`@jatayu/shared`)

- `SatelliteSystem`: `'NAVIC' | 'GAGAN' | 'GLONASS' | 'GALILEO' | 'QZSS' | 'BDS' | 'GPS' | 'MULTI_GNSS' | 'SIMULATED'`
- `GnssReceiverInput`: Transport, protocol (`NMEA-0183`, `RTCM-3`, `RAW_JSON`, `SIMULATED`), talker ID, detected constellations, coordinates, accuracy, and satellites in view.
- `NavicReceiverInput`: Extends `GnssReceiverInput` with `preferredSystem: 'NAVIC'`, talker IDs (`GI` / `GN` / `SIM`), civil bands (`NAVIC_L5`, `NAVIC_S`, `NAVIC_L1`), and `hardwareConnected`.
- `PositionObservation`: Normalized observation carrying `provenance`, `isSimulated`, `disclaimer`, `coordinates` (WGS-84), `accuracy`, and `withinNavicPrimaryCoverage`.

## 3. Milestone 2 Receiver Integration Requirements

See the dedicated specifications:
- [NAVIC_INTEGRATION_POLICY.md](./NAVIC_INTEGRATION_POLICY.md) — Official ISRO SIS ICD specifications (L5 `1176.45 MHz` `BPSK(1)`, S-band `2492.028 MHz` `BPSK(1)`, L1 `1575.42 MHz` `SBOC(6,1,1/11)`), NMEA 0183 (`GI`/`GN`), RINEX 3.04/4.00 (`I`), and modular `NavicReceiverAdapter` abstraction.
- [HARDWARE_REQUIREMENTS.md](./HARDWARE_REQUIREMENTS.md) — Separate physical receiver, antenna, and verification checklist (no hardware purchased during initial development).

Key principles:
1. NavIC broadcasts RF Signals-in-Space rather than an HTTP REST API.
2. Standard NMEA-0183 parser handles Indian talker IDs (`$GIGGA`, `$GIRMC`, `$GIGSA`, `$GIGSV`, `$GNGGA`) with strict checksum verification.
3. No restricted/encrypted signal handling. Only publicly documented civilian SPS interfaces are permitted.
