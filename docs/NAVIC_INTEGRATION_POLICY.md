# JATAYU Official NavIC Integration Policy

**Primary Official Reference:**  
Indian Space Research Organisation (ISRO) — Satellite Navigation Services:  
https://www.isro.gov.in/ISRO_EN/SatelliteNavigationServices.html

---

## 1. Purpose & Core Rules

JATAYU is committed to engineering accuracy and indigenous navigation independence:

1. **Primary Reference Discipline:** All signal specifications and receiver integration designs follow ISRO's publicly published Signal-in-Space Interface Control Documents (SIS ICDs) for civil Standard Positioning Service (SPS).
2. **Prioritize Indian NavIC Without GPS Dependency:** JATAYU's constellation priority ranking (`prioritizeSatelliteSystems` in `@jatayu/shared`) places `NAVIC` and `GAGAN` first and never assumes US GPS is the required positioning source.
3. **Decoupled Architecture:** Satellite positioning and receiver interfacing live strictly inside `@jatayu/shared` (`src/receiver.ts`, `src/engine.ts`, `src/validation.ts`), completely separated from Leaflet/OpenStreetMap rendering, future routing, and website UI components.
4. **No HTTP REST Assumption for NavIC:** NavIC satellites broadcast one-way RF Signals-in-Space (SIS). NavIC does **not** expose a conventional HTTP REST API. Position fixes originate locally from an RF front-end and baseband receiver over hardware/local streams (UART/Serial, USB-CDC, WebSerial, TCP NMEA bridge, or logged RINEX files).
5. **No Fabricated Observations & Honest Claims:** JATAYU does not fabricate real satellite observations and will **not** claim real NavIC reception until verified end-to-end with compatible physical receiver hardware.
6. **Zero Paid APIs / Hardware During Initial Development:** Software integration and testing use the clearly labelled `SimulatedNavicReceiver` and open standards without purchasing hardware or paid services.

---

## 2. Official ISRO NavIC Civil Signal Specifications (SPS)

| Band | Carrier Frequency | Modulation | Service | Official ISRO Document |
| --- | --- | --- | --- | --- |
| **L5** | `1176.45 MHz` | `BPSK(1)` | SPS | *NavIC SIS ICD for L5 and S Bands* (Version 1.1, August 2017) |
| **S-Band** | `2492.028 MHz` | `BPSK(1)` | SPS | *NavIC SIS ICD for L5 and S Bands* (Version 1.1, August 2017) |
| **L1** | `1575.42 MHz` | `SBOC(6,1,1/11)` | SPS | *NavIC SIS ICD for SPS in L1 Frequency* (Version 1.0, August 2023) |

- Single-frequency ionospheric correction references ISRO's documented **NeQuick-N** model parameters.
- Restricted / encrypted signals are explicitly out of scope and prohibited in JATAYU.

---

## 3. Receiver Data Formats

### 3.1 NMEA 0183 Receiver Interface
- **Talker Identifiers:**
  - `GI` — Dedicated NavIC / IRNSS sentences (e.g., `$GIGGA`, `$GIRMC`, `$GIGSA`, `$GIGSV`, `$GIGLL`, `$GIVTG`).
  - `GN` — Combined multi-constellation solution sentences (e.g., `$GNGGA`, `$GNRMC`).
- **Checksum Verification:** Every sentence is XOR-checksummed across characters between `$` and `*` (`parseNmea0183Sentence()` and `computeNmeaChecksum()` in `packages/shared/src/receiver.ts`). Invalid checksums are rejected.

### 3.2 RINEX Navigation Data Formats (3.04 & 4.00)
- **Constellation Identifier:** `I` (for IRNSS / NavIC), with space vehicle IDs formatted as `I01`, `I02`, ..., `Ixx` (`isValidRinexNavicSvId()`).
- **RINEX 3.04:** Ephemeris blocks carry `Toc`, clock bias/drift/drift-rate, `IODEC`, orbital harmonic corrections (`Crs`, `Crc`, `Cuc`, `Cus`, `Cic`, `Cis`), `Delta_n`, `M0`, `e`, `sqrt(A)`, `Toe`, `i0`, `OMEGA0`, and `OMEGA_DOT` using `D`-exponent scientific notation.
- **RINEX 4.00:** Block-structured navigation records with explicit Data Record Header lines separating per-satellite broadcast ephemerides from system-wide ionospheric/UTC/leap-second messages.

---

## 4. Modular Receiver Abstraction Layer

Implemented in [`packages/shared/src/receiver.ts`](../packages/shared/src/receiver.ts):

- `NavicReceiverAdapter`: Uniform async interface (`connect()`, `readObservation()`, `disconnect()`) with explicit `isSimulated` and `hardwareVerified` flags.
- `SimulatedNavicReceiver`: Software-only testing adapter (`isSimulated: true`, `hardwareVerified: false`, `transport: 'SIMULATED_RECEIVER'`).
- `UnconnectedNavicHardwareReceiver`: Honest placeholder (`hardwareVerified: false`, returns `null` observations) until verified physical receiver integration is approved.

For physical receiver specifications, see [HARDWARE_REQUIREMENTS.md](./HARDWARE_REQUIREMENTS.md).
