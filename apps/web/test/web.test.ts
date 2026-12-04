import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MAP_STYLE_LAYERS } from '../src/config/mapStyles.ts';

describe('@jatayu/web map-first configuration', () => {
  it('provides configurable OpenStreetMap-compliant tile styles without hardcoding one provider', () => {
    assert.ok(MAP_STYLE_LAYERS.length >= 2);
    assert.ok(MAP_STYLE_LAYERS.every((l) => l.attribution.includes('OpenStreetMap')));
    assert.equal(MAP_STYLE_LAYERS[0].id, 'osm-standard');
  });

  it('includes Survey-of-India aligned composite India boundary covering full J&K, Ladakh, and Arunachal', () => {
    const geoPath = path.resolve(import.meta.dirname, '../public/data/india-boundary.geojson');
    assert.ok(fs.existsSync(geoPath));
    const geo = JSON.parse(fs.readFileSync(geoPath, 'utf8')) as {
      type: string;
      features: Array<{ geometry: { coordinates: unknown } }>;
    };
    assert.equal(geo.type, 'FeatureCollection');
    assert.ok(geo.features.length >= 1);

    let maxLat = -90;
    let maxLon = -180;
    const walk = (node: unknown) => {
      if (Array.isArray(node) && typeof node[0] === 'number' && typeof node[1] === 'number') {
        maxLon = Math.max(maxLon, node[0]);
        maxLat = Math.max(maxLat, node[1]);
      } else if (Array.isArray(node)) {
        node.forEach(walk);
      }
    };
    geo.features.forEach((f) => walk(f.geometry.coordinates));

    assert.ok(maxLat > 36.5, `Expected northern boundary > 36.5°N, got ${maxLat}`);
    assert.ok(maxLon > 97.0, `Expected eastern boundary > 97.0°E, got ${maxLon}`);
  });
});
