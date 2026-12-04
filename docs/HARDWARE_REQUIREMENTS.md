# NavIC Receiver Hardware Requirements (Separate Specification)

> **Procurement Policy:** Do **not** purchase hardware or introduce paid APIs during initial software development. This document specifies the hardware criteria required only when hardware verification is formally approved in a future milestone.

---

## 1. Compatible Receiver Requirements

To verify real NavIC reception with JATAYU (`hardwareVerified: true`), a receiver must meet these criteria:

1. **Civil SPS Band Support:**
   - Dual-frequency **NavIC L5 (`1176.45 MHz`, `BPSK(1)`) + S-band (`2492.028 MHz`, `BPSK(1)`)**, or
   - **NavIC L1 (`1575.42 MHz`, `SBOC(6,1,1/11)`) + L5 (`1176.45 MHz`)** civil Standard Positioning Service (SPS) support per ISRO SIS ICDs.
   - Optional **GAGAN SBAS (`1575.42 MHz`)** support.
2. **Standard Open Output Protocols:**
   - **NMEA 0183** (v4.10+ / v4.11+ / v4.30) emitting `GI` (dedicated NavIC) and/or `GN` talker IDs over UART, USB-CDC, or TCP bridge.
   - **Raw / RINEX Logging (for research & validation):** Capability to export or convert raw pseudorange/ephemeris observations into **RINEX 3.04 or 4.00** using constellation code `I`.
3. **Standalone Non-GPS Configuration:**
   - Ability to disable US GPS tracking or configure NavIC-primary constellation mode so independent Indian positioning can be benchmarked cleanly.

---

## 2. Antenna & RF Front-End Considerations

- **L5 + S-Band Patch / Helical Antenna:** Must cover both `1176.45 MHz` (L5) and `2492.028 MHz` (S-band) with appropriate LNA gain and out-of-band filtering (noting proximity of 2.4 GHz Wi-Fi/Bluetooth ISM bands near S-band).
- **L1 + L5 Multi-Band Antenna:** Must cover `1575.42 MHz` (L1) and `1176.45 MHz` (L5) for L1+L5 receivers.
- **Open-Sky Placement:** Hardware verification tests must occur with clear sky visibility inside India's primary service region (`30°S–50°N, 30°E–130°E`).

---

## 3. Host Interface & Verification Checklist (Future Hardware Phase)

- [ ] USB-to-UART / USB-CDC serial stream verified at receiver baud rate (typically 9600–115200 bps).
- [ ] Raw `$GIGGA` / `$GIGSV` / `$GIRMC` frames pass `parseNmea0183Sentence()` XOR checksum validation.
- [ ] Cross-check computed coordinates against known surveyed reference coordinates.
- [ ] Archive raw RINEX 3.04 / 4.00 (`I`) observation and navigation logs as reproducible verification evidence before marking `hardwareVerified: true`.
