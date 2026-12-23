// Original articulated suit for Al-Falak. All geometry and materials are local.
import * as THREE from './vendor/three.module.min.js';

const up = new THREE.Vector3(0, 1, 0);
const span = new THREE.Vector3();
const { damp, clamp } = THREE.MathUtils;

export function createAstronaut(radius) {
  const surface = new THREE.Group();
  const character = new THREE.Group();
  const torso = new THREE.Group();
  surface.add(character);
  character.add(torso);
  const suit = new THREE.MeshStandardMaterial({color: 0xf7f6f2, roughness: .62});
  const joint = new THREE.MeshStandardMaterial({color: 0x384655, roughness: .8});
  const trim = new THREE.MeshStandardMaterial({color: 0x8a9aa8, roughness: .58});
  const copper = new THREE.MeshStandardMaterial({color: 0xde8147, roughness: .56});
  const visor = new THREE.MeshPhysicalMaterial({color: 0x151f35, roughness: .26, metalness: .22, clearcoat: 1});
  const sheen = new THREE.MeshBasicMaterial({color: 0xaed3f5, transparent: true, opacity: .72, depthWrite: false});
  const ball = new THREE.SphereGeometry(1, 20, 12);
  const tube = new THREE.CylinderGeometry(1, 1, 1, 14);
  const shape = (parent, material, size, at, geometry = ball) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  };

  shape(torso, suit, [.059, .078, .047], [0, .214, 0]);
  shape(torso, joint, [.053, .022, .045], [0, .155, 0]);
  shape(torso, trim, [.047, .062, .023], [0, .225, -.045]);
  shape(torso, suit, [.041, .054, .023], [0, .23, -.054]);
  for (const x of [-.024, 0, .024]) shape(torso, trim, [.007, .026, .008], [x, .226, -.075]);
  shape(torso, trim, [.029, .024, .011], [0, .223, .044]);
  shape(torso, joint, [.021, .014, .008], [0, .223, .053]);
  for (const x of [-.01, .01]) shape(torso, copper, [.004, .004, .004], [x, .225, .06]);

  const helmet = new THREE.Group();
  helmet.position.y = .316;
  torso.add(helmet);
  shape(helmet, joint, [.04, .014, .037], [0, -.042, 0]);
  shape(helmet, suit, [.068, .063, .063], [0, 0, 0]);
  shape(helmet, trim, [.059, .043, .049], [0, -.004, .029]);
  shape(helmet, visor, [.054, .038, .045], [0, -.002, .039]);
  const reflection = shape(helmet, sheen, [.023, .0045, .001], [-.012, .016, .077]);
  reflection.rotation.set(-.33, -.25, -.17);
  for (const side of [-1, 1]) {
    shape(helmet, trim, [.009, .025, .027], [side * .062, -.003, 0]);
    shape(helmet, copper, [.008, .009, .009], [side * .069, 0, 0]);
  }

  const arms = [-1, 1].map(side => {
    const arm = new THREE.Group();
    torso.add(arm);
    arm.position.set(side * .056, .247, 0);
    arm.rotation.z = side * .25;
    shape(arm, suit, [.022, .043, .025], [0, -.025, 0]);
    const fore = new THREE.Group();
    fore.position.y = -.057;
    arm.add(fore);
    shape(fore, joint, [.017, .019, .018], [0, 0, 0]);
    shape(fore, suit, [.018, .033, .019], [0, -.027, 0]);
    shape(fore, copper, [.018, .008, .019], [0, -.045, 0]);
    shape(fore, suit, [.018, .02, .022], [0, -.058, .003]);
    shape(fore, trim, [.008, .012, .009], [-side * .011, -.054, .015]);
    return {arm, fore};
  });

  const legs = [-1, 1].map(side => {
    const x = side * .031;
    const upper = shape(character, suit, [1, 1, 1], [0, 0, 0]);
    const lower = shape(character, suit, [1, 1, 1], [0, 0, 0]);
    const knee = shape(character, joint, [.02, .02, .021], [0, 0, 0]);
    const boot = new THREE.Group();
    character.add(boot);
    shape(boot, joint, [.026, .009, .042], [0, .008, .012]);
    shape(boot, suit, [.025, .022, .039], [0, .024, .01]);
    shape(boot, trim, [.025, .018, .025], [0, .038, -.006]);
    for (const z of [-.012, .009, .031]) shape(boot, joint, [.026, .004, .005], [0, .005, z], tube);
    return {x, upper, lower, knee, boot};
  });

  function segment(mesh, from, to, width, depth) {
    span.subVectors(to, from);
    mesh.position.copy(from).addScaledVector(span, .5);
    mesh.scale.set(width, span.length() * .64, depth);
    mesh.quaternion.setFromUnitVectors(up, span.normalize());
  }

  let heading = .28;
  const inverse = new THREE.Quaternion();
  const direction = new THREE.Vector3();
  const hip = new THREE.Vector3();
  const foot = new THREE.Vector3();
  const kneePoint = new THREE.Vector3();

  function pose(motion, dt, reduced, idleFor) {
    const { activity, phase, speed, time } = motion.pose;
    surface.position.copy(motion.worldNormal).multiplyScalar(radius);
    surface.quaternion.setFromUnitVectors(up, motion.worldNormal);
    direction.copy(motion.worldVelocity).applyQuaternion(inverse.copy(surface.quaternion).invert());
    const aim = speed > .038 ? Math.atan2(direction.x, direction.z) : .28;
    const turn = Math.atan2(Math.sin(aim - heading), Math.cos(aim - heading));
    heading = reduced ? .28 : heading + damp(0, turn, 7, dt);
    character.rotation.y = heading;

    const blend = reduced ? 0 : activity;
    const breath = reduced ? 0 : .0025 * Math.sin(time * 2.7);
    const bob = blend * .009 * (1 - Math.cos(phase * 2));
    torso.position.y = breath + bob;
    torso.rotation.x = blend * .19;
    helmet.rotation.x = -blend * .085;
    const wave = reduced ? 0 : Math.max(0, 1 - Math.abs(idleFor - 6.8) / .68) * (1 - blend);
    arms.forEach(({arm, fore}, i) => {
      const swing = Math.sin(phase + i * Math.PI) * blend;
      arm.rotation.x = -.12 - swing * .7;
      fore.rotation.x = -.32 - blend * .52;
      if (i === 1) {
        arm.rotation.z = .25 + 1.9 * wave;
        fore.rotation.x += wave * (.6 + .25 * Math.sin(time * 19));
      }
    });

    const stride = blend * clamp(.052 + speed * .062, .055, .15);
    legs.forEach(({x, upper, lower, knee, boot}, i) => {
      const cycle = ((phase / (Math.PI * 2) + i * .5) % 1 + 1) % 1;
      const stance = .59;
      const swing = clamp((cycle - stance) / (1 - stance), 0, 1);
      const z = (cycle < stance ? .5 - cycle / stance : -.5 + swing * swing * (3 - 2 * swing)) * stride;
      const lift = blend * .038 * Math.sin(Math.PI * swing);
      const ground = Math.sqrt(radius * radius - x * x - z * z) - radius;
      boot.position.set(x, ground + .001 + lift, z);
      boot.rotation.x = -.22 * blend * Math.sin(swing * Math.PI);
      hip.set(x, .154 + breath + bob, -.007);
      foot.set(x, boot.position.y + .041, z - .005);
      kneePoint.copy(hip).lerp(foot, .48);
      kneePoint.z += Math.sqrt(Math.max(.0001, .071 ** 2 - hip.distanceToSquared(foot) * .25));
      knee.position.copy(kneePoint);
      segment(upper, hip, kneePoint, .024, .025);
      segment(lower, kneePoint, foot, .021, .022);
    });
  }

  return { surface, pose };
}
