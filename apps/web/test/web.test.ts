import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NAV_ITEMS } from '../src/types/navigation.ts';

describe('@jatayu/web navigation configuration', () => {
  it('exposes all 9 required JATAYU sections', () => {
    assert.equal(NAV_ITEMS.length, 9);
    const ids = NAV_ITEMS.map((i) => i.id);
    assert.deepEqual(ids, [
      'home',
      'about',
      'technology',
      'navic',
      'maps',
      'developer',
      'roadmap',
      'open-source',
      'docs'
    ]);
  });
});
