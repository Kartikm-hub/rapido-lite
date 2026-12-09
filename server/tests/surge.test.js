import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSurgeMultiplier, geohash } from '../src/services/surge.service.js';

test('geohash encodes coordinates into the expected six character demand cell', () => {
  assert.equal(geohash({ lat: 57.64911, lng: 10.40744 }), 'u4pruy');
});

test('surge stays at base fare when nearby supply meets demand', () => {
  assert.equal(calculateSurgeMultiplier(3, 3, 2), 1);
});

test('surge rises with unmet demand and never exceeds admin cap', () => {
  assert.equal(calculateSurgeMultiplier(4, 2, 2), 1.2);
  assert.equal(calculateSurgeMultiplier(30, 0, 1.5), 1.5);
});
