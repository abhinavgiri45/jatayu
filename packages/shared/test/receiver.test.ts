import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INDIA_SIMULATION_ANCHORS,
  OFFICIAL_NAVIC_CIVIL_SIGNALS,
  SimulatedNavicReceiver,
  UnconnectedNavicHardwareReceiver,
  computeNmeaChecksum,
  extractGgaFix,
  isValidRinexNavicSvId,
  parseNmea0183Sentence,
  prioritizeSatelliteSystems
} from '../dist/index.js';

describe('@jatayu/shared NavIC receiver abstraction & policy', () => {
  it('defines official ISRO L5, S-band, and L1 civil SPS signal profiles', () => {
    assert.equal(OFFICIAL_NAVIC_CIVIL_SIGNALS.length, 3);
    const l5 = OFFICIAL_NAVIC_CIVIL_SIGNALS.find((s) => s.band === 'NAVIC_L5');
    const sBand = OFFICIAL_NAVIC_CIVIL_SIGNALS.find((s) => s.band === 'NAVIC_S');
    const l1 = OFFICIAL_NAVIC_CIVIL_SIGNALS.find((s) => s.band === 'NAVIC_L1');

    assert.equal(l5?.centerFrequencyMHz, 1176.45);
    assert.equal(l5?.modulation, 'BPSK(1)');
    assert.equal(sBand?.centerFrequencyMHz, 2492.028);
    assert.equal(sBand?.modulation, 'BPSK(1)');
    assert.equal(l1?.centerFrequencyMHz, 1575.42);
    assert.equal(l1?.modulation, 'SBOC(6,1,1/11)');
  });

  it('prioritizes Indian NavIC and GAGAN ahead of foreign constellations', () => {
    const ordered = prioritizeSatelliteSystems(['GPS', 'GLONASS', 'GAGAN', 'NAVIC']);
    assert.deepEqual(ordered, ['NAVIC', 'GAGAN', 'GLONASS', 'GPS']);
  });

  it('parses and checksum-verifies an NMEA 0183 $GIGGA sentence', () => {
    const body = 'GIGGA,120000.00,1302.1480,N,07730.8280,E,1,07,1.1,920.0,M,0.0,M,,';
    const checksum = computeNmeaChecksum(body);
    const frame = parseNmea0183Sentence(`$${body}*${checksum}`);

    assert.ok(frame);
    assert.equal(frame.checksumValid, true);
    assert.equal(frame.talkerId, 'GI');
    assert.equal(frame.isNavicDedicated, true);

    const fix = extractGgaFix(frame);
    assert.ok(fix);
    assert.equal(fix.isNavicTalker, true);
    assert.ok(fix.coordinates);
    assert.ok(Math.abs(fix.coordinates.latitude - 13.0358) < 0.001);
    assert.ok(Math.abs(fix.coordinates.longitude - 77.5138) < 0.001);
  });

  it('rejects tampered NMEA checksums', () => {
    const badFrame = parseNmea0183Sentence(
      '$GIGGA,120000.00,1302.1480,N,07730.8280,E,1,07,1.1,920.0,M,0.0,M,,*FF'
    );
    assert.ok(badFrame);
    assert.equal(badFrame.checksumValid, false);
    assert.equal(extractGgaFix(badFrame), null);
  });

  it('validates RINEX 3.04 / 4.00 NavIC satellite IDs', () => {
    assert.equal(isValidRinexNavicSvId('I01'), true);
    assert.equal(isValidRinexNavicSvId('I09'), true);
    assert.equal(isValidRinexNavicSvId('G01'), false);
  });

  it('runs SimulatedNavicReceiver strictly labelled as simulated and unverified hardware', async () => {
    const receiver = new SimulatedNavicReceiver(INDIA_SIMULATION_ANCHORS[0]);
    await receiver.connect();
    const res = await receiver.readObservation();

    assert.equal(res.connected, true);
    assert.equal(res.isSimulated, true);
    assert.equal(res.hardwareVerified, false);
    assert.equal(res.transport, 'SIMULATED_RECEIVER');
    assert.ok(res.engineOutput?.observation);
    assert.equal(res.engineOutput.observation.isSimulated, true);
    assert.match(res.notice, /SIMULATED DATA ONLY/i);
    await receiver.disconnect();
  });

  it('keeps UnconnectedNavicHardwareReceiver unverified with null observation', async () => {
    const hw = new UnconnectedNavicHardwareReceiver();
    await hw.connect();
    const res = await hw.readObservation();

    assert.equal(res.connected, false);
    assert.equal(res.isSimulated, false);
    assert.equal(res.hardwareVerified, false);
    assert.equal(res.receiverInput, null);
    assert.equal(res.engineOutput, null);
  });
});
