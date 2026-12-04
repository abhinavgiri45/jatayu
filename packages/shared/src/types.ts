/**
 * JATAYU Shared Navigation & Positioning Domain Models
 * Licence: GNU GPL-3.0-or-later
 *
 * Architectural principle: JATAYU is constellation-agnostic and prioritizes
 * Indian navigation infrastructure (NavIC / IRNSS, GAGAN) without assuming
 * that position observations originate from US GPS.
 */

/** Supported satellite navigation and augmentation systems. */
export type SatelliteSystem =
  | 'NAVIC'
  | 'GAGAN'
  | 'GLONASS'
  | 'GALILEO'
  | 'QZSS'
  | 'BDS'
  | 'GPS'
  | 'MULTI_GNSS'
  | 'SIMULATED';

/** Civil frequency bands referenced for public receiver telemetry (no restricted signals). */
export type CivilSignalBand = 'NAVIC_L5' | 'NAVIC_S' | 'NAVIC_L1' | 'L1_CA' | 'SBAS_L1' | 'SIMULATED';

/** Provenance classification for any coordinate or observation produced by JATAYU. */
export type ObservationProvenance = 'SIMULATED_SYNTHETIC' | 'HARDWARE_RECEIVER_UNAVAILABLE';

/** Fix quality classification aligned with standard GNSS receiver reporting. */
export type FixMode = 'NO_FIX' | 'FIX_2D' | 'FIX_3D' | 'SBAS_AUGMENTED' | 'SIMULATED';

/** WGS-84 geodetic coordinates with optional orthometric/ellipsoidal altitude. */
export interface Coordinates {
  /** Latitude in decimal degrees (-90 to +90). */
  latitude: number;
  /** Longitude in decimal degrees (-180 to +180). */
  longitude: number;
  /** Altitude above mean sea level in meters, if available. */
  altitudeMeters?: number | null;
  /** Geodetic reference frame. */
  datum: 'WGS-84';
}

/** Dilution of precision and error bounds for a position observation. */
export interface AccuracyEstimate {
  /** Estimated horizontal error radius (95% confidence) in meters. */
  horizontalAccuracyMeters: number | null;
  /** Estimated vertical error (95% confidence) in meters. */
  verticalAccuracyMeters: number | null;
  /** Horizontal Dilution of Precision. */
  hdop: number | null;
  /** Vertical Dilution of Precision. */
  vdop: number | null;
  /** Position Dilution of Precision. */
  pdop: number | null;
  /** Whether accuracy figures are derived from real hardware or simulation. */
  isSimulatedEstimate: boolean;
}

/** Descriptor for an individual space vehicle (satellite) tracked or simulated. */
export interface SatelliteDescriptor {
  /** Constellation-local identifier (e.g., IRNSS-1I / PRN). */
  prn: string;
  system: SatelliteSystem;
  signalBand: CivilSignalBand;
  elevationDeg: number;
  azimuthDeg: number;
  cn0DbHz: number | null;
  usedInFix: boolean;
  isSimulated: boolean;
}

/** Generic GNSS receiver input packet normalized for JATAYU's modular engine. */
export interface GnssReceiverInput {
  receiverId: string;
  transport: 'SERIAL_USB' | 'TCP_STREAM' | 'WEBSOCKET_BRIDGE' | 'SIMULATOR';
  protocol: 'NMEA-0183' | 'RTCM-3' | 'RAW_JSON' | 'SIMULATED';
  talkerId: string;
  systemsDetected: SatelliteSystem[];
  observedAtIso: string;
  rawSentence?: string;
  coordinates: Coordinates | null;
  accuracy: AccuracyEstimate;
  satellitesInView: SatelliteDescriptor[];
  isSimulated: boolean;
}

/**
 * NavIC-specific receiver input model.
 * Uses Indian Regional Navigation Satellite System talker IDs (e.g., GI / GN)
 * and civil L5 / S / L1 band metadata only.
 */
export interface NavicReceiverInput extends GnssReceiverInput {
  preferredSystem: 'NAVIC';
  talkerId: 'GI' | 'GN' | 'SIM';
  civilBandsSupported: ReadonlyArray<'NAVIC_L5' | 'NAVIC_S' | 'NAVIC_L1'>;
  /** Indicates whether real NavIC receiver hardware produced this packet. */
  hardwareConnected: false | true;
}

/** Normalized position observation consumed by map, API, and routing layers. */
export interface PositionObservation {
  observationId: string;
  observedAtIso: string;
  primarySystem: SatelliteSystem;
  contributingSystems: SatelliteSystem[];
  fixMode: FixMode;
  provenance: ObservationProvenance;
  isSimulated: boolean;
  disclaimer: string;
  coordinates: Coordinates;
  accuracy: AccuracyEstimate;
  satellitesUsedCount: number;
  withinNavicPrimaryCoverage: boolean;
}

/** Complete output emitted by a JATAYU positioning engine provider. */
export interface PositioningEngineOutput {
  engineVersion: string;
  providerId: string;
  status: 'SIMULATED_ACTIVE' | 'AWAITING_RECEIVER_HARDWARE' | 'INVALID_INPUT';
  observation: PositionObservation | null;
  satellites: SatelliteDescriptor[];
  warnings: string[];
}

/** Canonical JATAYU Location Data Model combining positioning and map attribution. */
export interface LocationDataModel {
  id: string;
  label: string;
  coordinates: Coordinates;
  observation: PositionObservation | null;
  mapDataSource: 'OpenStreetMap';
  mapDataLicense: 'ODbL-1.0';
  attributionText: string;
}

/** Pluggable provider contract so hardware, NMEA bridges, and simulators share one interface. */
export interface PositioningProvider {
  readonly id: string;
  readonly name: string;
  readonly isSimulated: boolean;
  readonly supportedSystems: ReadonlyArray<SatelliteSystem>;
  computePosition(input?: GnssReceiverInput): PositioningEngineOutput;
}

/** Alias matching Section 5 architecture naming (`PositionProvider`). */
export type PositionProvider = PositioningProvider;

/** Standard health payload returned by GET /api/health. */
export interface ApiHealthResponse {
  name: 'JATAYU';
  status: 'operational';
  version: string;
}
