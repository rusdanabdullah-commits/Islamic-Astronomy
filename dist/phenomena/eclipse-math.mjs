export const RAD = Math.PI / 180;
export const EARTH = 6371.0088;
export const MOON = 1737.4;
export const SUN = 695700;
export const AU = 149597870.7;
const clamp = x => Math.max(-1, Math.min(1, x));
const distance = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));

export function surfacePoint(angle) {
  return [EARTH * Math.cos(angle * RAD), EARTH * Math.sin(angle * RAD), 0];
}

export function moonPosition({distance: radius, along, inclination, node}) {
  const cross = radius * Math.sin(inclination * RAD) * Math.sin(node * RAD);
  return [Math.sqrt(radius ** 2 - along ** 2 - cross ** 2), along, cross];
}

// The line from the selected observer to the Sun intersects a circular lunar-distance sphere.
export function alignedOffset(radius, observerAngle) {
  const [x, y] = surfacePoint(observerAngle);
  const length = Math.hypot(AU - x, y);
  const dx = (AU - x) / length, dy = -y / length;
  const projection = x * dx + y * dy;
  const t = -projection + Math.sqrt(projection ** 2 + radius ** 2 - EARTH ** 2);
  return y + t * dy;
}

export function discOverlap(s, m, d) {
  if (d >= s + m) return 0;
  if (d <= Math.abs(s - m)) return Math.min(1, (m / s) ** 2);
  const a = Math.acos(clamp((d ** 2 + s ** 2 - m ** 2) / (2 * d * s)));
  const b = Math.acos(clamp((d ** 2 + m ** 2 - s ** 2) / (2 * d * m)));
  return Math.max(0, (s ** 2 * a + m ** 2 * b - d * s * Math.sin(a)) / (Math.PI * s ** 2));
}

export function eclipseAt(observer, moon) {
  const sun = [AU, 0, 0];
  const [x, y, z] = observer;
  const s = Math.asin(SUN / distance(sun, observer));
  const m = Math.asin(MOON / distance(moon, observer));
  const sunLength = distance(sun, observer);
  const moonLength = distance(moon, observer);
  const solar = [(AU - x) / sunLength, -y / sunLength, -z / sunLength];
  const lunar = moon.map((value, i) => (value - observer[i]) / moonLength);
  const cosine = lunar.reduce((sum, value, i) => sum + value * solar[i], 0);
  const separation = Math.acos(clamp(cosine));
  const horiz = Math.hypot(solar[0], solar[1]);
  const east = [-solar[1] / horiz, solar[0] / horiz, 0];
  const up = [-solar[2] * east[1], solar[2] * east[0], horiz];
  const skyX = Math.atan2(lunar.reduce((sum, value, i) => sum + value * east[i], 0), cosine);
  const skyY = Math.atan2(lunar.reduce((sum, value, i) => sum + value * up[i], 0), cosine);
  const visible = observer.reduce((sum, value, i) => sum + value * solar[i], 0) > 0;
  const kind = !visible || separation >= s + m ? 'none' :
    separation <= Math.abs(s - m) ? (m >= s ? 'total' : 'annular') : 'partial';
  return {s, m, separation, kind, skyX, skyY, visible, covered: visible ? discOverlap(s, m, separation) : 0};
}

export function shadowGeometry(moon) {
  const length = distance([AU, 0, 0], moon);
  const inner = Math.tan(Math.asin((SUN - MOON) / length));
  const outer = Math.tan(Math.asin((SUN + MOON) / length));
  const axis = moon.map((value, i) => (value - (i === 0 ? AU : 0)) / length);
  return {axis, inner, outer, tip: MOON / inner};
}

export const eclipsePresets = {
  total: {distance: 363300, along: 0, inclination: 5.145, node: 0, observer: 0},
  annular: {distance: 405500, along: 0, inclination: 5.145, node: 0, observer: 0},
  partial: {distance: 370000, along: 1900, inclination: 5.145, node: 0, observer: 0},
  hybridEdge: {distance: 377500, along: alignedOffset(377500, 77), inclination: 5.145, node: 0, observer: 77},
  hybridCenter: {distance: 377500, along: 0, inclination: 5.145, node: 0, observer: 0},
  missedNode: {distance: 377500, along: 0, inclination: 5.145, node: 11, observer: 0},
};
