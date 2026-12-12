import test from 'node:test';
import assert from 'node:assert/strict';
import {discOverlap, eclipseAt, eclipsePresets, moonPosition, shadowGeometry, surfacePoint} from '../dist/phenomena/eclipse-math.mjs';

function evaluate(id) {
  const state = eclipsePresets[id];
  return eclipseAt(surfacePoint(state.observer), moonPosition(state));
}

test('angular overlap distinguishes disjoint, partial and concentric discs', () => {
  assert.equal(discOverlap(2, 1, 3), 0);
  assert.equal(discOverlap(2, 1, 0), .25);
  assert.equal(discOverlap(1, 2, 0), 1);
  assert.ok(Math.abs(discOverlap(1, 1, 1) - (2 / 3 - Math.sqrt(3) / (2 * Math.PI))) < 1e-10);
});

test('representative positions give actual observer classifications', () => {
  for (const [sample, expected] of Object.entries({
    total: 'total', annular: 'annular', partial: 'partial', missedNode: 'none',
    hybridCenter: 'total', hybridEdge: 'annular',
  })) {
    assert.equal(evaluate(sample).kind, expected);
  }
  assert.equal(eclipsePresets.hybridCenter.distance, eclipsePresets.hybridEdge.distance);
  const night = eclipseAt(surfacePoint(170), moonPosition(eclipsePresets.total));
  assert.equal(night.visible, false);
  assert.equal(night.covered, 0);
});

test('shadow cone ends beyond Earth for a near Moon and before it for a distant Moon', () => {
  const near = moonPosition(eclipsePresets.total);
  const far = moonPosition(eclipsePresets.annular);
  assert.ok(shadowGeometry(near).tip > near[0]);
  assert.ok(shadowGeometry(far).tip < far[0]);
  assert.ok(shadowGeometry(far).outer > 0);
});

test('ephemeris matches the NASA Dallas 8 April 2024 contact schedule to displayed minutes', async () => {
  const {createRequire} = await import('node:module');
  const Astronomy = createRequire(import.meta.url)('../dist/astronomy.browser.min.js');
  // https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/where-when/
  // NASA lists 12:23, 1:40, 1:42, 1:44, 3:02 CDT (UTC-5).
  const dallas = Astronomy.SearchLocalSolarEclipse(new Date('2024-04-01T00:00:00Z'), new Astronomy.Observer(32.78, -96.8, 0));
  assert.equal(dallas.kind, 'total');
  for (const [contact, hourMinute] of Object.entries({
    partial_begin: '17:23', total_begin: '18:40', peak: '18:42', total_end: '18:44', partial_end: '20:02',
  })) {
    assert.equal(dallas[contact].time.date.toISOString().slice(11, 16), hourMinute);
  }
});
