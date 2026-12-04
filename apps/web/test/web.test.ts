import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MAP_STYLE_LAYERS } from '../src/config/mapStyles.ts';

describe('@jatayu/web map-first configuration', () => {
  it('provides configurable OpenStreetMap-compliant tile styles without hardcoding one provider', () => {
    assert.ok(MAP_STYLE_LAYERS.length >= 2);
    assert.ok(MAP_STYLE_LAYERS.every((l) => l.attribution.includes('OpenStreetMap')));
    assert.equal(MAP_STYLE_LAYERS[0].id, 'osm-standard');
  });
});
