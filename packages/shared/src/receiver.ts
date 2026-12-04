import type {
  CivilSignalBand,
  Coordinates,
  NavicReceiverInput,
  PositioningEngineOutput,
  SatelliteSystem
} from './types.js';
import {
  INDIA_SIMULATION_ANCHORS,
  SIMULATION_DISCLAIMER,
  SimulatedNavicProvider,
  createSimulatedNavicInput,
  type SimulatedAnchor
} from './simulator.js';

/**
 * Official ISRO Signal-in-Space (SIS) civil SPS signal specifications.
 * Reference: https://www.isro.gov.in/ISRO_EN/SatelliteNavigationServices.html
 * - NavIC SIS ICD for L5 and S Bands (v1.1, August 2017)
 * - NavIC SIS ICD for SPS in L1 Frequency (v1.0, August 2023)
 */
export interface NavicCivilSignalSpec {
  band: 'NAVIC_L5' | 'NAVIC_S' | 'NAVIC_L1';
  centerFrequencyMHz: number;
  modulation: 'BPSK(1)' | 'SBOC(6,1,1/11)';
  service: 'SPS';
  icdReference: string;
}

export const OFFICIAL_NAVIC_CIVIL_SIGNALS: ReadonlyArray<NavicCivilSignalSpec> = [
  {
    band: 'NAVIC_L5',
    centerFrequencyMHz: 1176.45,
    modulation: 'BPSK(1)',
    service: 'SPS',
    icdReference: 'ISRO NavIC L5 & S SIS ICD v1.1 (Aug 2017)'
  },
  {
    band: 'NAVIC_S',
    centerFrequencyMHz: 2492.028,
    modulation: 'BPSK(1)',
    service: 'SPS',
    icdReference: 'ISRO NavIC L5 & S SIS ICD v1.1 (Aug 2017)'
  },
  {
    band: 'NAVIC_L1',
    centerFrequencyMHz: 1575.42,
    modulation: 'SBOC(6,1,1/11)',
    service: 'SPS',
    icdReference: 'ISRO NavIC SPS ICD for L1 Frequency v1.0 (Aug 2023)'
  }
];

/** Local receiver transports (NavIC does not provide an HTTP REST API). */
export type ReceiverTransportType =
  | 'SERIAL_UART'
  | 'USB_CDC'
  | 'WEBSERIAL'
  | 'TCP_NMEA_BRIDGE'
  | 'RINEX_FILE_REPLAY'
  | 'SIMULATED_RECEIVER';

/** Parsed NMEA 0183 frame metadata with checksum verification. */
export interface NmeaSentenceFrame {
  rawSentence: string;
  talkerId: string;
  sentenceType: string;
  fields: string[];
  checksumHex: string;
  checksumValid: boolean;
  isNavicDedicated: boolean;
  isMultiConstellation: boolean;
}

/** Parsed GGA fix extracted from an NMEA 0183 sentence. */
export interface ParsedNmeaGgaFix {
  talkerId: string;
  utcTimeHhMmSs: string;
  coordinates: Coordinates | null;
  fixQuality: number;
  satellitesUsed: number | null;
  hdop: number | null;
  isNavicTalker: boolean;
}

/**
 * RINEX 3.04 / 4.00 navigation data descriptor for NavIC (constellation 'I').
 * Captures structural metadata without fabricating real broadcast ephemerides.
 */
export interface RinexNavRecordDescriptor {
  rinexVersion: '3.04' | '4.00';
  constellationCode: 'I';
  satelliteId: `I${string}`;
  epochIso: string;
  iodec: number | null;
  signalBand: CivilSignalBand;
  isSimulated: boolean;
}

/** Result emitted by a modular NavIC receiver adapter read operation. */
export interface ReceiverReadResult {
  adapterId: string;
  transport: ReceiverTransportType;
  connected: boolean;
  isSimulated: boolean;
  hardwareVerified: boolean;
  receiverInput: NavicReceiverInput | null;
  engineOutput: PositioningEngineOutput | null;
  notice: string;
}

/**
 * Modular receiver abstraction layer decoupling local RF/NMEA/RINEX hardware
 * interfaces from mapping, routing, and web UI layers.
 */
export interface NavicReceiverAdapter {
  readonly id: string;
  readonly label: string;
  readonly transport: ReceiverTransportType;
  readonly isSimulated: boolean;
  readonly hardwareVerified: boolean;
  readonly supportedBands: ReadonlyArray<'NAVIC_L5' | 'NAVIC_S' | 'NAVIC_L1'>;
  connect(): Promise<void>;
  readObservation(): Promise<ReceiverReadResult>;
  disconnect(): Promise<void>;
}

const CONSTELLATION_PRIORITY_ORDER: ReadonlyArray<SatelliteSystem> = [
  'NAVIC',
  'GAGAN',
  'MULTI_GNSS',
  'GLONASS',
  'GALILEO',
  'QZSS',
  'BDS',
  'SIMULATED',
  'GPS'
];

/**
 * Orders detected satellite systems according to JATAYU policy:
 * Indian NavIC and GAGAN take priority over foreign constellations without relying on US GPS.
 */
export function prioritizeSatelliteSystems(
  systems: ReadonlyArray<SatelliteSystem>
): SatelliteSystem[] {
  return [...systems].sort((a, b) => {
    const idxA = CONSTELLATION_PRIORITY_ORDER.indexOf(a);
    const idxB = CONSTELLATION_PRIORITY_ORDER.indexOf(b);
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
  });
}

/** Computes XOR NMEA 0183 checksum across characters between '$' and '*'. */
export function computeNmeaChecksum(payloadBetweenDollarAndStar: string): string {
  let xor = 0;
  for (let i = 0; i < payloadBetweenDollarAndStar.length; i++) {
    xor ^= payloadBetweenDollarAndStar.charCodeAt(i);
  }
  return xor.toString(16).toUpperCase().padStart(2, '0');
}

/** Parses and checksum-verifies an NMEA 0183 sentence (e.g., $GIGGA or $GNGGA). */
export function parseNmea0183Sentence(raw: string): NmeaSentenceFrame | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('$') || !trimmed.includes('*')) {
    return null;
  }

  const starIdx = trimmed.indexOf('*');
  const body = trimmed.slice(1, starIdx);
  const checksumHex = trimmed.slice(starIdx + 1, starIdx + 3).toUpperCase();
  if (checksumHex.length !== 2 || body.length < 5) {
    return null;
  }

  const expected = computeNmeaChecksum(body);
  const parts = body.split(',');
  const header = parts[0] ?? '';
  if (header.length < 5) {
    return null;
  }

  const talkerId = header.slice(0, 2).toUpperCase();
  const sentenceType = header.slice(2).toUpperCase();

  return {
    rawSentence: trimmed,
    talkerId,
    sentenceType,
    fields: parts.slice(1),
    checksumHex,
    checksumValid: expected === checksumHex,
    isNavicDedicated: talkerId === 'GI',
    isMultiConstellation: talkerId === 'GN'
  };
}

function parseNmeaLatLon(value: string, hemi: string, isLat: boolean): number | null {
  if (!value || !hemi) return null;
  const degDigits = isLat ? 2 : 3;
  if (value.length < degDigits + 2) return null;
  const deg = Number(value.slice(0, degDigits));
  const min = Number(value.slice(degDigits));
  if (!Number.isFinite(deg) || !Number.isFinite(min)) return null;
  let decimal = deg + min / 60;
  if (hemi === 'S' || hemi === 'W') {
    decimal = -decimal;
  } else if (hemi !== 'N' && hemi !== 'E') {
    return null;
  }
  return Number(decimal.toFixed(6));
}

/** Extracts fix coordinates from a checksum-valid NMEA 0183 GGA frame. */
export function extractGgaFix(frame: NmeaSentenceFrame): ParsedNmeaGgaFix | null {
  if (!frame.checksumValid || frame.sentenceType !== 'GGA') {
    return null;
  }

  const [utcTime = '', latRaw = '', latHemi = '', lonRaw = '', lonHemi = '', fixQRaw = '0', satsRaw = '', hdopRaw = '', altRaw = ''] =
    frame.fields;

  const latitude = parseNmeaLatLon(latRaw, latHemi, true);
  const longitude = parseNmeaLatLon(lonRaw, lonHemi, false);
  const altitudeMeters = altRaw ? Number(altRaw) : null;
  const fixQuality = Number(fixQRaw);
  const satellitesUsed = satsRaw ? Number(satsRaw) : null;
  const hdop = hdopRaw ? Number(hdopRaw) : null;

  const coordinates: Coordinates | null =
    latitude !== null && longitude !== null
      ? {
          latitude,
          longitude,
          altitudeMeters: altitudeMeters !== null && Number.isFinite(altitudeMeters) ? altitudeMeters : null,
          datum: 'WGS-84'
        }
      : null;

  return {
    talkerId: frame.talkerId,
    utcTimeHhMmSs: utcTime,
    coordinates,
    fixQuality: Number.isFinite(fixQuality) ? fixQuality : 0,
    satellitesUsed: satellitesUsed !== null && Number.isFinite(satellitesUsed) ? satellitesUsed : null,
    hdop: hdop !== null && Number.isFinite(hdop) ? hdop : null,
    isNavicTalker: frame.talkerId === 'GI'
  };
}

/** Validates a RINEX 3.04 / 4.00 NavIC satellite ID ('I01'..'I99'). */
export function isValidRinexNavicSvId(svId: string): boolean {
  return /^I\d{2}$/.test(svId);
}

/**
 * Clearly labelled software-only simulated NavIC receiver for testing.
 * Never claims real satellite reception or verified hardware output.
 */
export class SimulatedNavicReceiver implements NavicReceiverAdapter {
  public readonly id = 'simulated-navic-receiver';
  public readonly label = 'JATAYU Simulated NavIC Receiver (Software Testing Only)';
  public readonly transport: ReceiverTransportType = 'SIMULATED_RECEIVER';
  public readonly isSimulated = true;
  public readonly hardwareVerified = false;
  public readonly supportedBands = ['NAVIC_L5', 'NAVIC_S', 'NAVIC_L1'] as const;

  private connected = false;
  private step = 0;
  private anchor: SimulatedAnchor;
  private readonly provider = new SimulatedNavicProvider();

  constructor(anchor: SimulatedAnchor = INDIA_SIMULATION_ANCHORS[0]) {
    this.anchor = anchor;
  }

  public setAnchor(anchor: SimulatedAnchor): void {
    this.anchor = anchor;
  }

  public async connect(): Promise<void> {
    this.connected = true;
  }

  public async readObservation(): Promise<ReceiverReadResult> {
    if (!this.connected) {
      return {
        adapterId: this.id,
        transport: this.transport,
        connected: false,
        isSimulated: true,
        hardwareVerified: false,
        receiverInput: null,
        engineOutput: null,
        notice: 'Simulated NavIC receiver is disconnected. Call connect() before reading.'
      };
    }

    const input = createSimulatedNavicInput(this.anchor, this.step++);
    const output = this.provider.computePosition(input);

    return {
      adapterId: this.id,
      transport: this.transport,
      connected: true,
      isSimulated: true,
      hardwareVerified: false,
      receiverInput: input,
      engineOutput: output,
      notice: SIMULATION_DISCLAIMER
    };
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
  }
}

/**
 * Placeholder hardware adapter representing an unconnected physical NavIC receiver.
 * Always reports hardwareVerified: false and never fabricates satellite observations.
 */
export class UnconnectedNavicHardwareReceiver implements NavicReceiverAdapter {
  public readonly id = 'hardware-navic-receiver-placeholder';
  public readonly label = 'Physical NavIC Receiver (Not Connected / Unverified)';
  public readonly transport: ReceiverTransportType = 'SERIAL_UART';
  public readonly isSimulated = false;
  public readonly hardwareVerified = false;
  public readonly supportedBands = ['NAVIC_L5', 'NAVIC_S', 'NAVIC_L1'] as const;

  public async connect(): Promise<void> {
    // Physical serial/USB receiver integration requires verified hardware in Milestone 2+.
  }

  public async readObservation(): Promise<ReceiverReadResult> {
    return {
      adapterId: this.id,
      transport: this.transport,
      connected: false,
      isSimulated: false,
      hardwareVerified: false,
      receiverInput: null,
      engineOutput: null,
      notice:
        'No compatible NavIC hardware receiver is connected or verified. JATAYU does not fabricate live satellite observations.'
    };
  }

  public async disconnect(): Promise<void> {
    // No-op while hardware bridge is unattached.
  }
}

/**
 * NavIC-first PositionProvider contract (Section 5).
 * Explicitly surfaces receiver connection status, freshness, and never
 * silently substitutes US GPS when NavIC is unavailable.
 */
export interface NavICPositionProvider {
  readonly id: string;
  readonly name: string;
  readonly navicFirst: true;
  readonly isSimulated: boolean;
  getStatus(): {
    navicAvailable: boolean;
    receiverConnected: boolean;
    requiresCompatibleReceiver: true;
    gpsSilentlySubstituted: false;
    freshnessSeconds: number | null;
    message: string;
  };
  readLatest(): Promise<ReceiverReadResult>;
}

/** Default NavICPositionProvider when no compatible hardware receiver is attached. */
export class UnconnectedNavICPositionProvider implements NavICPositionProvider {
  public readonly id = 'navic-unconnected-provider';
  public readonly name = 'NavIC Position Provider (Receiver Required)';
  public readonly navicFirst = true as const;
  public readonly isSimulated = false;
  private readonly adapter = new UnconnectedNavicHardwareReceiver();

  public getStatus() {
    return {
      navicAvailable: false,
      receiverConnected: false,
      requiresCompatibleReceiver: true as const,
      gpsSilentlySubstituted: false as const,
      freshnessSeconds: null,
      message:
        'NavIC positioning requires a compatible NavIC receiver or supported device integration. US GPS is not silently substituted.'
    };
  }

  public async readLatest(): Promise<ReceiverReadResult> {
    return this.adapter.readObservation();
  }
}
