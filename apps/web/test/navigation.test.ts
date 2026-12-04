import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { RouteOption } from '@jatayu/api-contracts';
import {
  computeRouteProgress,
  haversineMeters,
  validateGeoReading
} from '../src/utils/navigationMath.ts';

const SAMPLE_ROUTE: RouteOption = {
  id: 'route-1',
  summary: 'Janpath Rd',
  profile: 'driving',
  distanceMeters: 2000,
  durationSeconds: 300,
  geometry: [
    [28.63, 77.21],
    [28.62, 77.21],
    [28.61, 77.21]
  ],
  steps: [
    {
      instruction: 'Head south on Janpath',
      distanceMeters: 1100,
      durationSeconds: 165,
      maneuverType: 'depart',
      location: { latitude: 28.63, longitude: 77.21 }
    },
    {
      instruction: 'Arrive at destination',
      distanceMeters: 900,
      durationSeconds: 135,
      maneuverType: 'arrive',
      location: { latitude: 28.61, longitude: 77.21 }
    }
  ]
};

describe('@jatayu/web location validation', () => {
  it('accepts fresh, accurate WGS-84 geolocation readings', () => {
    const now = 1_700_000_000_000;
    const res = validateGeoReading(28.6139, 77.209, 18, now - 5000, now);
    assert.equal(res.valid, true);
    assert.equal(res.isStale, false);
    assert.equal(res.isLowAccuracy, false);
    assert.equal(res.warning, null);
  });

  it('flags stale readings older than 60s and low-accuracy readings > 500m', () => {
    const now = 1_700_000_000_000;
    const stale = validateGeoReading(28.6139, 77.209, 25, now - 90_000, now);
    assert.equal(stale.valid, true);
    assert.equal(stale.isStale, true);
    assert.match(stale.warning ?? '', /stale/i);

    const lowAcc = validateGeoReading(28.6139, 77.209, 1200, now - 2000, now);
    assert.equal(lowAcc.valid, true);
    assert.equal(lowAcc.isLowAccuracy, true);
    assert.match(lowAcc.warning ?? '', /accuracy/i);
  });

  it('rejects out-of-range or NaN coordinates', () => {
    const bad = validateGeoReading(Number.NaN, 77.2, 10, Date.now());
    assert.equal(bad.valid, false);
  });
});

describe('@jatayu/web navigation progress math', () => {
  it('computes mid-route progress, remaining distance, and proportional ETA', () => {
    const now = 1_700_000_000_000;
    const mid = computeRouteProgress({ latitude: 28.62, longitude: 77.21 }, SAMPLE_ROUTE, now);
    assert.equal(mid.closestVertexIndex, 1);
    assert.equal(mid.isOffRoute, false);
    assert.ok(mid.remainingDistanceMeters > 900 && mid.remainingDistanceMeters < 1300);
    assert.ok(mid.progressPercent >= 35 && mid.progressPercent <= 65);
    assert.ok(mid.etaIso !== null);
  });

  it('detects off-route position when user is > 120m from route geometry', () => {
    const off = computeRouteProgress({ latitude: 28.62, longitude: 77.25 }, SAMPLE_ROUTE);
    assert.equal(off.isOffRoute, true);
    assert.ok(off.offRouteMeters > 1000);
  });

  it('does not fabricate ETA when route duration is zero', () => {
    const noDurRoute: RouteOption = { ...SAMPLE_ROUTE, durationSeconds: 0 };
    const res = computeRouteProgress({ latitude: 28.62, longitude: 77.21 }, noDurRoute);
    assert.equal(res.remainingDurationSeconds, null);
    assert.equal(res.etaIso, null);
  });

  it('computes accurate Haversine distances', () => {
    const d = haversineMeters({ latitude: 28.63, longitude: 77.21 }, { latitude: 28.61, longitude: 77.21 });
    assert.ok(d > 2100 && d < 2300);
  });
});
