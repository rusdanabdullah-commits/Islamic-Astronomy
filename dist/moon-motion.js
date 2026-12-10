// Adapted from the supplied Orbit Delivery motion.ts, globeMotion.ts and surfaceMotion.ts.
// Keep its two damped drag springs and local tangent spring; use Al-Falak's lunar radius.
import { Euler, MathUtils, Quaternion, Vector3 } from './vendor/three.module.min.js';

const { clamp, damp, smoothstep } = MathUtils;
const gaitDistance = .44;
const screenUp = new Vector3(0, .926, .378).normalize();

export function createMoonMotion() {
  const home = new Quaternion().setFromEuler(new Euler(.035, -Math.PI / 2, -.035));
  const orientation = home.clone();
  const delta = new Quaternion();
  const inverse = new Quaternion();
  const angular = new Vector3();
  const current = new Vector3();
  const target = new Vector3();
  const error = new Vector3();
  const velocity = new Vector3();
  const worldNormal = screenUp.clone();
  const worldVelocity = new Vector3();
  const position = [0, 0];
  const goal = [0, 0];
  const rotationSpeed = [0, 0];
  let dragging = false;
  let activity = 0;
  let phase = 0;
  let speed = 0;
  let time = 0;

  function reset() {
    orientation.copy(home);
    current.copy(screenUp).applyQuaternion(inverse.copy(home).invert());
    worldNormal.copy(screenUp);
    position.fill(0);
    goal.fill(0);
    rotationSpeed.fill(0);
    velocity.set(0, 0, 0);
    worldVelocity.set(0, 0, 0);
    activity = phase = speed = time = 0;
    dragging = false;
  }

  function step(dt, reduced) {
    time += dt;
    for (let i = 0; i < 2; i++) {
      if (dragging) {
        const stiffness = i ? 70 : 90;
        const damping = i ? 17 : 18;
        rotationSpeed[i] += (stiffness * (goal[i] - position[i]) - damping * rotationSpeed[i]) * dt;
      } else {
        rotationSpeed[i] = damp(rotationSpeed[i], 0, reduced ? 20 : 5 + i, dt);
      }
      rotationSpeed[i] = clamp(rotationSpeed[i], i ? -.85 : -1.55, i ? .85 : 1.55);
      position[i] += rotationSpeed[i] * dt;
    }

    angular.set(rotationSpeed[1], rotationSpeed[0], -rotationSpeed[0] * .42);
    const rate = angular.length();
    if (rate > 1e-7) {
      delta.setFromAxisAngle(angular.multiplyScalar(1 / rate), rate * dt);
      orientation.premultiply(delta).normalize();
    }

    target.copy(screenUp).applyQuaternion(inverse.copy(orientation).invert());
    const cosine = clamp(current.dot(target), -1, 1);
    error.copy(target).addScaledVector(current, -cosine);
    if (error.lengthSq() > 1e-12) error.normalize().multiplyScalar(Math.acos(cosine));
    velocity.addScaledVector(error, (reduced ? 110 : 48) * dt).multiplyScalar(Math.exp(-(reduced ? 21 : 11) * dt));
    velocity.addScaledVector(current, -velocity.dot(current));
    current.addScaledVector(velocity, dt).normalize();
    velocity.addScaledVector(current, -velocity.dot(current));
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
    begin() { goal[0] = position[0]; goal[1] = position[1]; dragging = true; },
    drag(x, y, reduced) {
      if (reduced) {
        delta.setFromEuler(new Euler(y, x, 0));
        orientation.premultiply(delta).normalize();
        current.copy(screenUp).applyQuaternion(inverse.copy(orientation).invert());
        return;
      }
      goal[0] = position[0] + clamp(goal[0] - position[0] + x, -1.3, 1.3);
      goal[1] = position[1] + clamp(goal[1] - position[1] + y, -.9, .9);
    },
    end(flickX = 0, flickY = 0) {
      if (dragging) {
        [flickX, flickY].forEach((impulse, axis) => {
          const limit = axis ? .85 : 1.55;
          if (Math.abs(impulse) > Math.abs(rotationSpeed[axis])) {
            rotationSpeed[axis] = clamp(impulse, -limit, limit);
          }
        });
      }
      dragging = false;
    }
  };
}
