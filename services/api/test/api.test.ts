import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/index.ts';

describe('@jatayu/api routes', () => {
  const app = createApp();

  it('GET /api/health returns exact expected health payload', async () => {
    const res = await app.request('http://localhost/api/health');
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.deepEqual(data, {
      name: 'JATAYU',
      status: 'operational',
      version: '0.1.0'
    });
  });

  it('GET /api/v1/status reports placeholder state honestly', async () => {
    const res = await app.request('http://localhost/api/v1/status');
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.service, 'jatayu-api');
    assert.equal(data.capabilities.navicReceiverHardwareIntegration, false);
    assert.equal(data.positioningModel.realReceiverConnected, false);
  });

  it('GET /api/v1/position returns null coordinates and states receiver integration is not implemented', async () => {
    const res = await app.request('http://localhost/api/v1/position');
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.implemented, false);
    assert.equal(data.receiverConnected, false);
    assert.equal(data.coordinates, null);
    assert.equal(data.accuracy, null);
    assert.match(data.notice, /not yet implemented/i);
  });

  it('GET /api/v1/satellites returns empty array and states receiver integration is not implemented', async () => {
    const res = await app.request('http://localhost/api/v1/satellites');
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.implemented, false);
    assert.equal(data.receiverConnected, false);
    assert.deepEqual(data.satellites, []);
    assert.equal(data.count, 0);
    assert.match(data.notice, /not yet implemented/i);
  });

  it('GET /api/v1/receiver-policy documents ISRO references and non-HTTP nature of NavIC', async () => {
    const res = await app.request('http://localhost/api/v1/receiver-policy');
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.navicProvidesHttpRestApi, false);
    assert.equal(data.realReceiverVerified, false);
    assert.equal(data.positioningDecoupledFromMapping, true);
    assert.equal(data.supportedInterfaces.rinexConstellationCode, 'I');
    assert.equal(data.civilSignals.length, 3);
  });

  it('GET /api/v1/position validates invalid system filter with 400', async () => {
    const res = await app.request('http://localhost/api/v1/position?system=INVALID_SYS');
    assert.equal(res.status, 400);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.error.code, 'INVALID_QUERY_PARAMETER');
  });

  it('POST /api/v1/validate-coordinates validates valid and invalid coordinates', async () => {
    const okRes = await app.request('http://localhost/api/v1/validate-coordinates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latitude: 28.6139, longitude: 77.209, datum: 'WGS-84' })
    });
    assert.equal(okRes.status, 200);
    const okData = (await okRes.json()) as Record<string, any>;
    assert.equal(okData.valid, true);
    assert.equal(okData.withinNavicPrimaryCoverage, true);

    const badRes = await app.request('http://localhost/api/v1/validate-coordinates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latitude: 120, longitude: 77.209 })
    });
    assert.equal(badRes.status, 400);
    const badData = (await badRes.json()) as Record<string, any>;
    assert.equal(badData.valid, false);
  });

  it('returns consistent JSON 404 for unknown endpoints', async () => {
    const res = await app.request('http://localhost/api/unknown-route');
    assert.equal(res.status, 404);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.error.code, 'NOT_FOUND');
  });
});
