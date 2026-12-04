import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INDIA_SIMULATION_ANCHORS,
  ModularPositioningEngine,
  SimulatedNavicProvider,
  createSimulatedNavicInput,
  validateCoordinates
} from '../dist/index.js';

describe('@jatayu/shared coordinate validation', () => {
  it('accepts valid Indian coordinates inside NavIC primary service region', () => {
    const result = validateCoordinates({
      latitude: 13.0358,
      longitude: 77.5138,
      altitudeMeters: 920,
      datum: 'WGS-84'
    });
    assert.equal(result.valid, true);
    assert.equal(result.withinNavicPrimaryCoverage, true);
    assert.equal(result.errors.length, 0);
  });

  it('rejects out-of-range latitude and longitude', () => {
    const result = validateCoordinates({
      latitude: 95,
      longitude: -200,
      datum: 'WGS-84'
    });
    assert.equal(result.valid, false);
    assert.equal(result.errors.length, 2);
  });

  it('marks coordinates outside NavIC region with warning while remaining valid WGS-84', () => {
    const result = validateCoordinates({
      latitude: 51.5074,
      longitude: -0.1278,
      datum: 'WGS-84'
    });
    assert.equal(result.valid, true);
    assert.equal(result.withinNavicPrimaryCoverage, false);
    assert.equal(result.warnings.length, 1);
  });
});

describe('@jatayu/shared modular positioning engine & simulator', () => {
  it('produces explicitly labelled simulated output without claiming hardware fix', () => {
    const engine = new ModularPositioningEngine([new SimulatedNavicProvider()]);
    const input = createSimulatedNavicInput(INDIA_SIMULATION_ANCHORS[1], 1);
    const output = engine.evaluate(input);

    assert.equal(output.status, 'SIMULATED_ACTIVE');
    assert.ok(output.observation);
    assert.equal(output.observation.isSimulated, true);
    assert.equal(output.observation.provenance, 'SIMULATED_SYNTHETIC');
    assert.equal(output.observation.fixMode, 'SIMULATED');
    assert.match(output.observation.disclaimer, /SIMULATED DATA ONLY/i);
    assert.ok(output.satellites.every((s) => s.isSimulated === true));
  });
});
