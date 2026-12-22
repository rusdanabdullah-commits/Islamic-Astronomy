import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import test from 'node:test';

const read = file => readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
const context = vm.createContext({
  Date, Intl, Astronomy: createRequire(import.meta.url)('../dist/astronomy.browser.min.js'),
});
for (const file of ['observing.js', 'hijri.js']) vm.runInContext(read(file), context);
const html = read('index.html');
vm.runInContext(html.slice(html.indexOf('const HIJRI_MONTHS'), html.indexOf('function gregorianToHijri')), context);
vm.runInContext(html.match(/function gregorianToHijri\([\s\S]*?\n    }/)[0], context);

const pattani = {lat: 6.8695, lon: 101.2505, offset: 7};
const notices = [
  ['2023-03-23', 9, 1444, 8299], ['2023-04-22', 10, 1444, 8445],
  ['2024-03-12', 9, 1445, 9075], ['2025-03-02', 9, 1446, 9163],
  ['2025-03-31', 10, 1446, 9167], ['2026-02-19', 9, 1447, 9527],
  ['2026-03-21', 10, 1447, 9624], ['2026-11-11', 6, 1448, 9768],
];

test('Thai determinations use the archived notice for the selected lunar month', () => {
  for (const [date, month, year, id] of notices) {
    const calendar = context.projectedCalendar(date, pattani, true);
    const actual = context.projectedCalendarDay(date, calendar);
    assert.deepEqual([actual.day, actual.month, actual.year, actual.announced], [1, month, year, true], date);
    assert.equal(actual.source, 'https://www.islamicbangkok.or.th/?p=' + id);
    const estimate = context.projectedCalendarDay(date, context.projectedCalendar(date, pattani, false));
    assert.ok(!estimate.announced);
    assert.notEqual(estimate.method, 'announcement');
  }
});

test('a date range spanning Islamic New Year uses both Hijri years', () => {
  const before = context.saudiCalendarDay('2024-07-01');
  const after = context.saudiCalendarDay('2024-07-15');
  assert.deepEqual([before.year, before.month, after.year, after.month], [1445,12,1446,1]);
});

test('Thai local dates and rounded clock readings cross midnight correctly', () => {
  vm.runInContext(html.match(/function formatTimeHM\([\s\S]*?\n    }/)[0], context);
  assert.equal(context.thaiDate(Date.parse('2026-12-12T17:00:00Z')), '2026-12-13');
  assert.equal(context.formatTimeHM(23 + 59.75 / 60), '00:00 น.');
  assert.equal(context.formatTimeHM(24.25), '00:15 น.');
});

test('district choices in Pattani produce different true bearings', () => {
  vm.runInContext(read('thai-district-points.js'),context);
  vm.runInContext(html.match(/const THAI_PROVINCES = \[[\s\S]*?\];/)[0],context);
  vm.runInContext('const DEG = Math.PI / 180, RAD = 1 / DEG;',context);
  vm.runInContext(html.match(/function computeQiblaData\([\s\S]*?\n    }/)[0],context);
  const [town, khokPho] = ['TH9401','TH9402'].map(code => {
    const point = context.administrativeLocation(0, code);
    assert.equal(point.code, code);
    return context.computeQiblaData(point.lat, point.lon).azimuth;
  });
  assert.ok(Math.abs(town - khokPho) > 0.001 && Math.abs(town - khokPho) < 1);
});
