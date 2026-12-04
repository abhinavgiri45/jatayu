# Contributing to JATAYU

Thank you for contributing to **JATAYU — One Nation. Independent Navigation.**

## Core Engineering Principles

1. **Honesty in Capabilities:** Never fabricate satellite observations, coordinates, accuracy metrics, or hardware integration claims. All simulated data must be explicitly labelled as simulated.
2. **Constellation-Agnostic Design:** Never assume location observations originate from US GPS. Preserve `SatelliteSystem` and `ObservationProvenance` metadata across all layers.
3. **Civil Signals Only:** JATAYU only models and interacts with publicly documented civil signals (e.g., NavIC L5, S-band, L1 SPS). Pull requests attempting to access or decode restricted signals will be rejected.
4. **Zero Paid Dependencies:** Keep runtime and cloud dependencies free and open-source (₹0 target).
5. **Respect Third-Party Data Licenses:** Preserve OpenStreetMap ODbL 1.0 attribution wherever map tiles or data are rendered.

## Local Workflow

1. Fork the repository and create a feature branch from `main`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Make your changes with clear TypeScript types and JSDoc/docstrings.
4. Verify everything passes locally:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
5. Open a pull request describing what changed, how it was tested, and whether any new dependencies or endpoints were introduced.

## Licensing Agreement

By submitting a contribution to JATAYU, you agree that your original code contributions are licensed under the **GNU General Public License v3.0 (GPL-3.0-or-later)**.
