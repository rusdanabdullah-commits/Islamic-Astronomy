// Adapted from the supplied Orbit Delivery motion.ts, globeMotion.ts and surfaceMotion.ts.
// Smooth the requested globe orientation while the astronaut walks along the surface.
import { Euler, MathUtils, Quaternion, Vector3 } from './vendor/three.module.min.js';

const { clamp, damp, smoothstep } = MathUtils;
const gaitDistance = .44;
const screenUp = new Vector3(0, .926, .378).normalize();

export function createMoonMotion() {
  const home = new Quaternion().setFromEuler(new Euler(.035, -Math.PI / 2, -.035));
  const orientation = home.clone();
  const goal = home.clone();
  const delta = new Quaternion();
  const dragAngles = new Euler();
  const inverse = new Quaternion();
  const current = new Vector3();
  const target = new Vector3();
  const error = new Vector3();
  const velocity = new Vector3();
  const worldNormal = screenUp.clone();
  const worldVelocity = new Vector3();
  let activity = 0;
  let phase = 0;
  let speed = 0;
  let time = 0;

  function reset() {
    orientation.copy(home);
    goal.copy(home);
    current.copy(screenUp).applyQuaternion(inverse.copy(home).invert());
    worldNormal.copy(screenUp);
    velocity.set(0, 0, 0);
    worldVelocity.set(0, 0, 0);
    activity = phase = speed = time = 0;
  }

  function step(dt, reduced) {
    time += dt;
    // An exponential response follows both mouse and touch consistently at different refresh rates.
    orientation.slerp(goal, reduced ? 1 : 1 - Math.exp(-22 * dt)).normalize();
    target.copy(screenUp).applyQuaternion(inverse.copy(orientation).invert());
    if (reduced) {
      current.copy(target);
      velocity.set(0, 0, 0);
    } else {
      // Keep the gait spring stable when a rendering frame takes longer than usual.
      const steps = Math.max(1, Math.ceil(dt * 120));
      const stepTime = dt / steps;
      for (let i = 0; i < steps; i++) {
        const cosine = clamp(current.dot(target), -1, 1);
        error.copy(target).addScaledVector(current, -cosine);
        if (error.lengthSq() > 1e-12) error.normalize().multiplyScalar(Math.acos(cosine));
        velocity.addScaledVector(error, 48 * stepTime).multiplyScalar(Math.exp(-11 * stepTime));
        velocity.addScaledVector(current, -velocity.dot(current));
        current.addScaledVector(velocity, stepTime).normalize();
        velocity.addScaledVector(current, -velocity.dot(current));
      }
    }
    worldNormal.copy(current).applyQuaternion(orientation);
    worldVelocity.copy(velocity).applyQuaternion(orientation);
    speed = velocity.length();
    activity = damp(activity, smoothstep(speed, .012, .24), 9, dt);
    phase += speed * 2.25 / gaitDistance * Math.PI * 2 * dt;
  }

  reset();
  return {
    orientation, worldNormal, worldVelocity, reset, step,
    get pose() { return { activity, phase, speed, time }; },
    drag(x, y, immediate) {
      delta.setFromEuler(dragAngles.set(y, x, 0));
      goal.premultiply(delta).normalize();
      if (immediate) orientation.copy(goal);
    },
  };
}
