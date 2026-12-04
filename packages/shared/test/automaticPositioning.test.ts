import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAutomaticPositioning } from '../dist/index.js';

describe('@jatayu/shared automatic device positioning modes', () => {
  const sampleCoords = {
    latitude: 28.6139,
    longitude: 77.209,
    altitudeMeters: 216,
    datum: 'WGS-84' as const
  };

  it('returns LOCATION_PERMISSION_REQUIRED when permission is not granted', () => {
    const state = evaluateAutomaticPositioning({
      platform: 'WEB_BROWSER',
      permissionGranted: false,
      hasCoordinates: false,
      coordinates: null,
      accuracyMeters: null,
      timestampIso: null,
      constellationReportingSupported: false,
      navicSatellitesInView: null,
      navicSatellitesUsedInFix: null,
      otherConstellationsUsedInFix: null,
      requireNavicOnly: false
    });
    assert.equal(state.mode, 'LOCATION_PERMISSION_REQUIRED');
    assert.equal(state.navicOnlyVerified, false);
  });

  it('returns DEVICE_LOCATION (never NAVIC_VERIFIED) for standard browser geolocation', () => {
    const state = evaluateAutomaticPositioning({
      platform: 'WEB_BROWSER',
      permissionGranted: true,
      hasCoordinates: true,
      coordinates: sampleCoords,
      accuracyMeters: 25,
      timestampIso: '2026-12-04T15:00:00Z',
      constellationReportingSupported: false,
      navicSatellitesInView: null,
      navicSatellitesUsedInFix: null,
      otherConstellationsUsedInFix: null,
      requireNavicOnly: false
    });
    assert.equal(state.mode, 'DEVICE_LOCATION');
    assert.equal(state.statusLabel, 'Device Location');
    assert.equal(state.navicOnlyVerified, false);
  });

  it('refuses to substitute GPS in NavIC-only mode when platform cannot verify NavIC', () => {
    const state = evaluateAutomaticPositioning({
      platform: 'WEB_BROWSER',
      permissionGranted: true,
      hasCoordinates: true,
      coordinates: sampleCoords,
      accuracyMeters: 25,
      timestampIso: '2026-12-04T15:00:00Z',
      constellationReportingSupported: false,
      navicSatellitesInView: null,
      navicSatellitesUsedInFix: null,
      otherConstellationsUsedInFix: null,
      requireNavicOnly: true
    });
    assert.equal(state.mode, 'NAVIC_UNAVAILABLE');
    assert.equal(state.coordinates, null);
    assert.equal(state.navicOnlyVerified, false);
  });

  it('distinguishes NAVIC_VERIFIED multi-GNSS vs NavIC-only fixes on Android GnssStatus', () => {
    const multiGnss = evaluateAutomaticPositioning({
      platform: 'ANDROID',
      permissionGranted: true,
      hasCoordinates: true,
      coordinates: sampleCoords,
      accuracyMeters: 5,
      timestampIso: '2026-12-04T15:00:00Z',
      constellationReportingSupported: true,
      navicSatellitesInView: 5,
      navicSatellitesUsedInFix: 4,
      otherConstellationsUsedInFix: 8,
      requireNavicOnly: false
    });
    assert.equal(multiGnss.mode, 'NAVIC_VERIFIED');
    assert.equal(multiGnss.navicOnlyVerified, false);
    assert.equal(multiGnss.statusLabel, 'NavIC Verified (Multi-GNSS)');

    const navicOnly = evaluateAutomaticPositioning({
      platform: 'ANDROID',
      permissionGranted: true,
      hasCoordinates: true,
      coordinates: sampleCoords,
      accuracyMeters: 6,
      timestampIso: '2026-12-04T15:00:00Z',
      constellationReportingSupported: true,
      navicSatellitesInView: 6,
      navicSatellitesUsedInFix: 5,
      otherConstellationsUsedInFix: 0,
      requireNavicOnly: true
    });
    assert.equal(navicOnly.mode, 'NAVIC_VERIFIED');
    assert.equal(navicOnly.navicOnlyVerified, true);
    assert.equal(navicOnly.statusLabel, 'NavIC Verified (NavIC-Only)');
  });
});
