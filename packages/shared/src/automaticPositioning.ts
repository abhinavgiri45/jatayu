import type { AutomaticPositioningMode } from '@jatayu/api-contracts';
import type { Coordinates } from './types.js';

export type DevicePlatform = 'WEB_BROWSER' | 'ANDROID' | 'WINDOWS_PC' | 'LINUX_PC';

export interface DeviceGnssCapabilityInput {
  platform: DevicePlatform;
  permissionGranted: boolean;
  hasCoordinates: boolean;
  coordinates: Coordinates | null;
  accuracyMeters: number | null;
  timestampIso: string | null;
  /** True only when the OS/framework exposes per-constellation satellite usage (e.g., Android GnssStatus API 29+). */
  constellationReportingSupported: boolean;
  /** Count of NavIC (IRNSS) satellites reported in view, if exposed. */
  navicSatellitesInView: number | null;
  /** Count of NavIC (IRNSS) satellites verified as used in the position fix. */
  navicSatellitesUsedInFix: number | null;
  /** Count of non-NavIC satellites (GPS, GLONASS, Galileo, BeiDou, etc.) used in the fix. */
  otherConstellationsUsedInFix: number | null;
  /** When true, strictly blocks fallback to non-NavIC device location. */
  requireNavicOnly: boolean;
}

export interface AutomaticPositioningState {
  mode: AutomaticPositioningMode;
  platform: DevicePlatform;
  coordinates: Coordinates | null;
  accuracyMeters: number | null;
  timestampIso: string | null;
  navicSatellitesInView: number | null;
  navicSatellitesUsedInFix: number | null;
  otherConstellationsUsedInFix: number | null;
  /** True ONLY if NavIC satellites were verified in fix AND zero other constellations were used. */
  navicOnlyVerified: boolean;
  statusLabel: string;
  reason: string;
}

/**
 * Evaluates built-in device positioning into one of the four canonical JATAYU states:
 * NAVIC_VERIFIED, DEVICE_LOCATION, NAVIC_UNAVAILABLE, or LOCATION_PERMISSION_REQUIRED.
 *
 * Strictly prevents mislabelling ordinary browser/OS location as NavIC and never
 * silently substitutes GPS when requireNavicOnly is enabled.
 */
export function evaluateAutomaticPositioning(
  input: DeviceGnssCapabilityInput
): AutomaticPositioningState {
  if (!input.permissionGranted) {
    return {
      mode: 'LOCATION_PERMISSION_REQUIRED',
      platform: input.platform,
      coordinates: null,
      accuracyMeters: null,
      timestampIso: null,
      navicSatellitesInView: null,
      navicSatellitesUsedInFix: null,
      otherConstellationsUsedInFix: null,
      navicOnlyVerified: false,
      statusLabel: 'Allow location',
      reason: 'Location permission is required to obtain your device position automatically.'
    };
  }

  const navicUsed = input.navicSatellitesUsedInFix ?? 0;
  const otherUsed = input.otherConstellationsUsedInFix ?? 0;
  const navicVerified = input.constellationReportingSupported && input.hasCoordinates && navicUsed > 0;
  const navicOnlyVerified =
    navicVerified && input.otherConstellationsUsedInFix !== null && otherUsed === 0;

  if (input.requireNavicOnly) {
    if (navicOnlyVerified) {
      return {
        mode: 'NAVIC_VERIFIED',
        platform: input.platform,
        coordinates: input.coordinates,
        accuracyMeters: input.accuracyMeters,
        timestampIso: input.timestampIso,
        navicSatellitesInView: input.navicSatellitesInView,
        navicSatellitesUsedInFix: navicUsed,
        otherConstellationsUsedInFix: 0,
        navicOnlyVerified: true,
        statusLabel: 'NavIC Verified (NavIC-Only)',
        reason: 'Position verified exclusively from NavIC constellation observations.'
      };
    }

    return {
      mode: 'NAVIC_UNAVAILABLE',
      platform: input.platform,
      coordinates: null,
      accuracyMeters: null,
      timestampIso: null,
      navicSatellitesInView: input.navicSatellitesInView,
      navicSatellitesUsedInFix: input.navicSatellitesUsedInFix,
      otherConstellationsUsedInFix: input.otherConstellationsUsedInFix,
      navicOnlyVerified: false,
      statusLabel: 'NavIC Unavailable',
      reason: input.constellationReportingSupported
        ? 'NavIC-only mode active: device did not verify a NavIC-only fix. Generic GPS/GNSS was not substituted.'
        : 'NavIC-only mode active: this platform/browser does not expose NavIC constellation verification. Generic device location was not substituted.'
    };
  }

  if (navicVerified) {
    return {
      mode: 'NAVIC_VERIFIED',
      platform: input.platform,
      coordinates: input.coordinates,
      accuracyMeters: input.accuracyMeters,
      timestampIso: input.timestampIso,
      navicSatellitesInView: input.navicSatellitesInView,
      navicSatellitesUsedInFix: navicUsed,
      otherConstellationsUsedInFix: input.otherConstellationsUsedInFix,
      navicOnlyVerified,
      statusLabel: navicOnlyVerified ? 'NavIC Verified (NavIC-Only)' : 'NavIC Verified (Multi-GNSS)',
      reason: navicOnlyVerified
        ? 'Position verified exclusively via NavIC satellites.'
        : `NavIC participation verified (${navicUsed} NavIC satellite(s) used in multi-constellation fix).`
    };
  }

  if (input.hasCoordinates && input.coordinates) {
    return {
      mode: 'DEVICE_LOCATION',
      platform: input.platform,
      coordinates: input.coordinates,
      accuracyMeters: input.accuracyMeters,
      timestampIso: input.timestampIso,
      navicSatellitesInView: input.navicSatellitesInView,
      navicSatellitesUsedInFix: input.navicSatellitesUsedInFix,
      otherConstellationsUsedInFix: input.otherConstellationsUsedInFix,
      navicOnlyVerified: false,
      statusLabel: 'Device Location',
      reason: input.constellationReportingSupported
        ? 'Device provided a location fix, but NavIC participation could not be verified.'
        : 'Using built-in device location. This platform does not expose satellite constellation IDs to verify NavIC.'
    };
  }

  return {
    mode: 'NAVIC_UNAVAILABLE',
    platform: input.platform,
    coordinates: null,
    accuracyMeters: null,
    timestampIso: null,
    navicSatellitesInView: input.navicSatellitesInView,
    navicSatellitesUsedInFix: input.navicSatellitesUsedInFix,
    otherConstellationsUsedInFix: input.otherConstellationsUsedInFix,
    navicOnlyVerified: false,
    statusLabel: 'NavIC Unavailable',
    reason: 'Waiting for a valid position fix from built-in device location services.'
  };
}
