import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/index.ts';
import { UpstreamProviderError, type GeocodingProvider, type RoutingProvider } from '../src/providers.ts';

const mockGeocoder: GeocodingProvider = {
  name: 'Test-Geocoder',
  async search(query) {
    if (query === 'nowhere-xyz') {
      return {
        query,
        results: [],
        count: 0,
        provider: 'Test-Geocoder',
        attribution: '© OpenStreetMap contributors',
        notice: 'No matching place was returned by the geocoding provider.'
      };
    }
    return {
      query,
      results: [
        {
          id: '101',
          name: 'India Gate',
          displayName: 'India Gate, New Delhi, Delhi, India',
          category: 'tourism',
          type: 'monument',
          coordinates: { latitude: 28.6129, longitude: 77.2295 },
          source: 'Test-Geocoder',
          attribution: '© OpenStreetMap contributors'
        }
      ],
      count: 1,
      provider: 'Test-Geocoder',
      attribution: '© OpenStreetMap contributors'
    };
  },
  async reverse(point) {
    return {
      coordinates: point,
      found: true,
      place: {
        id: '202',
        name: 'Connaught Place',
        displayName: 'Connaught Place, New Delhi, India',
        category: 'place',
        type: 'suburb',
        coordinates: point,
        source: 'Test-Geocoder',
        attribution: '© OpenStreetMap contributors'
      },
      provider: 'Test-Geocoder',
      attribution: '© OpenStreetMap contributors'
    };
  }
};

const mockRouter: RoutingProvider = {
  name: 'Test-Router',
  async calculateRoutes(req) {
    return {
      origin: req.origin,
      destination: req.destination,
      profile: req.profile,
      routes: [
        {
          id: 'route-1',
          summary: 'Kartavya Path',
          profile: req.profile,
          distanceMeters: 3400,
          durationSeconds: 480,
          geometry: [
            [req.origin.latitude, req.origin.longitude],
            [req.destination.latitude, req.destination.longitude]
          ],
          steps: [
            {
              instruction: 'Head east onto Kartavya Path',
              distanceMeters: 3400,
              durationSeconds: 480,
              maneuverType: 'depart',
              location: req.origin
            }
          ]
        }
      ],
      provider: 'Test-Router',
      attribution: '© OpenStreetMap contributors',
      voiceGuidanceImplemented: false
    };
  }
};

describe('@jatayu/api routes', () => {
  const app = createApp({ geocodingProvider: mockGeocoder, routingProvider: mockRouter });

  it('GET /api/health returns exact expected health payload', async () => {
    const res = await app.request('http://localhost/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      name: 'JATAYU',
      status: 'operational',
      version: '0.1.0'
    });
  });

  it('GET /api/v1/status exposes search/routing capability and unimplemented NavIC hardware', async () => {
    const res = await app.request('http://localhost/api/v1/status');
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.capabilities.placeSearch, true);
    assert.equal(data.capabilities.routing, true);
    assert.equal(data.capabilities.navicReceiverHardwareIntegration, false);
    assert.equal(data.capabilities.voiceGuidance, false);
  });

  it('GET /api/v1/position/status enforces NavIC-first honesty without GPS substitution', async () => {
    const res = await app.request('http://localhost/api/v1/position/status');
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.navicFirstPolicy, true);
    assert.equal(data.navicAvailable, false);
    assert.equal(data.receiverConnected, false);
    assert.equal(data.gpsSilentlySubstituted, false);
    assert.equal(data.browserGeolocationIsNavic, false);
  });

  it('GET /api/v1/search validates query and returns empty state honestly', async () => {
    const shortRes = await app.request('http://localhost/api/v1/search?q=a');
    assert.equal(shortRes.status, 400);

    const okRes = await app.request('http://localhost/api/v1/search?q=India%20Gate');
    assert.equal(okRes.status, 200);
    const okData = (await okRes.json()) as Record<string, any>;
    assert.equal(okData.count, 1);
    assert.equal(okData.results[0].name, 'India Gate');

    const emptyRes = await app.request('http://localhost/api/v1/search?q=nowhere-xyz');
    assert.equal(emptyRes.status, 200);
    const emptyData = (await emptyRes.json()) as Record<string, any>;
    assert.equal(emptyData.count, 0);
    assert.deepEqual(emptyData.results, []);
  });

  it('GET /api/v1/reverse-geocode validates coordinates and resolves place', async () => {
    const badRes = await app.request('http://localhost/api/v1/reverse-geocode?lat=999&lon=77');
    assert.equal(badRes.status, 400);

    const okRes = await app.request('http://localhost/api/v1/reverse-geocode?lat=28.6315&lon=77.2167');
    assert.equal(okRes.status, 200);
    const data = (await okRes.json()) as Record<string, any>;
    assert.equal(data.found, true);
    assert.equal(data.place.name, 'Connaught Place');
  });

  it('POST /api/v1/routes validates payload and returns driving/walking options', async () => {
    const badRes = await app.request('http://localhost/api/v1/routes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: { latitude: 28.61, longitude: 77.2 },
        destination: { latitude: 28.52, longitude: 77.18 },
        profile: 'flying'
      })
    });
    assert.equal(badRes.status, 400);

    const okRes = await app.request('http://localhost/api/v1/routes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: { latitude: 28.6139, longitude: 77.209 },
        destination: { latitude: 28.6129, longitude: 77.2295 },
        profile: 'walking',
        alternatives: true
      })
    });
    assert.equal(okRes.status, 200);
    const data = (await okRes.json()) as Record<string, any>;
    assert.equal(data.routes.length, 1);
    assert.equal(data.voiceGuidanceImplemented, false);
  });

  it('returns 502 cleanly when upstream geocoding/routing provider errors', async () => {
    const failingApp = createApp({
      geocodingProvider: {
        name: 'Failing-Geocoder',
        async search() {
          throw new UpstreamProviderError('Failing-Geocoder', 'Rate limited');
        },
        async reverse() {
          throw new UpstreamProviderError('Failing-Geocoder', 'Rate limited');
        }
      },
      routingProvider: mockRouter
    });
    const res = await failingApp.request('http://localhost/api/v1/search?q=Delhi');
    assert.equal(res.status, 502);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.error.code, 'GEOCODING_UPSTREAM_ERROR');
  });

  it('returns consistent JSON 404 for unknown endpoints', async () => {
    const res = await app.request('http://localhost/api/unknown-route');
    assert.equal(res.status, 404);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.error.code, 'NOT_FOUND');
  });
});
