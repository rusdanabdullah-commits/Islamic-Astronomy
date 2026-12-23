import assert from 'node:assert/strict';
import test from 'node:test';
import { createMoonMotion } from '../dist/moon-motion.js';

test('lunar orientation settles without overshoot at 30, 60, and 120 Hz', () => {
  const target = createMoonMotion();
  target.drag(.8, -.2, true);
  const residuals = [];
  for (const fps of [30, 60, 120]) {
    const motion = createMoonMotion();
    motion.drag(.8, -.2, false);
    let previous = motion.orientation.angleTo(target.orientation);
    for (let i = 0; i < fps / 2; i++) {
      motion.step(1 / fps, false);
      const residual = motion.orientation.angleTo(target.orientation);
      assert.ok(residual < previous);
      previous = residual;
    }
    residuals.push(previous);
  }
  assert.ok(Math.max(...residuals) < .0001);
  assert.ok(Math.max(...residuals) - Math.min(...residuals) < .000001);
});

test('reduced motion rotates immediately and keeps the astronaut anchored', () => {
  const motion = createMoonMotion();
  const initial = motion.orientation.clone();
  const surfaceNormal = motion.worldNormal.clone();
  motion.drag(.6, .4, true);
  motion.step(1 / 60, true);
  assert.ok(motion.orientation.angleTo(initial) > .6);
  assert.ok(motion.worldNormal.distanceTo(surfaceNormal) < .000001);
  motion.reset();
  assert.ok(motion.orientation.angleTo(initial) < .000001);
});
