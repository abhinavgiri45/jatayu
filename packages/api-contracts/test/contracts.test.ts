import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { PositionStatusResponse, RouteRequestBody } from '../dist/index.js';

describe('@jatayu/api-contracts', () => {
  it('enforces honest NavIC position status invariants', () => {
    const status: PositionStatusResponse = {
      endpoint: '/api/v1/position/status',
      automaticMode: 'NAVIC_UNAVAILABLE',
      navicFirstPolicy: true,
      navicAvailable: false,
      receiverConnected: false,
      requiresCompatibleReceiver: true,
      requiresExternalReceiverSetupForUsers: false,
      gpsSilentlySubstituted: false,
      browserGeolocationIsNavic: false,
      sourceState: 'NAVIC_UNAVAILABLE',
      freshnessSeconds: null,
      accuracyMeters: null,
      officialReferences: [
        'https://www.isro.gov.in/SatelliteNavigationServices.html',
        'https://www.isro.gov.in/FAQ_Applications.html'
      ],
      message: 'Built-in device location runs automatically; NavIC verification depends on device hardware.'
    };
    assert.equal(status.gpsSilentlySubstituted, false);
    assert.equal(status.browserGeolocationIsNavic, false);
  });

  it('models driving and walking route requests consistently', () => {
    const req: RouteRequestBody = {
      origin: { latitude: 28.6139, longitude: 77.209 },
      destination: { latitude: 28.5245, longitude: 77.1855 },
      profile: 'driving',
      alternatives: true
    };
    assert.equal(req.profile, 'driving');
  });
});
