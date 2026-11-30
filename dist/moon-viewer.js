import * as THREE from './vendor/three.module.min.js';

const stage = document.querySelector('.moon-stage');
const controls = document.querySelector('.moon-controls');

async function mountMoon() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
    const loader = new THREE.TextureLoader();
    const [color, elevation] = await Promise.all([
      loader.loadAsync('moon-lroc.webp'),
      loader.loadAsync('moon-lola.jpg')
    ]);
    color.colorSpace = THREE.SRGBColorSpace;
    color.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, .1, 20);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96),
      new THREE.MeshStandardMaterial({map: color, bumpMap: elevation, bumpScale: .035, roughness: 1}));
    const sun = new THREE.DirectionalLight(0xfff4e5, 2.5);
    sun.position.set(-2, 1, 3);
    scene.add(moon, sun, new THREE.AmbientLight(0xc9defe, .38));
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    stage.append(renderer.domElement);
    const home = -Math.PI / 2;
    const render = () => renderer.render(scene, camera);
    const zoom = amount => {
      camera.position.z = THREE.MathUtils.clamp(camera.position.z + amount, 3.9, 6.3);
      render();
    };
    const reset = () => {
      moon.rotation.set(0, home, 0);
      camera.position.z = 4.5;
      render();
    };
    const resize = () => {
      const {width, height} = stage.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    };
    const rotate = (dx, dy) => {
      const delta = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy, dx, 0));
      moon.quaternion.premultiply(delta);
      render();
    };
    let drag;
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      rotate((event.clientX - drag.x) * .01, (event.clientY - drag.y) * .01);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    stage.addEventListener('lostpointercapture', () => { drag = undefined; });
    stage.addEventListener('keydown', event => {
      const directions = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15]};
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      rotate(...direction);
    });
    controls.addEventListener('click', event => {
      const action = event.target.closest('button')?.dataset.moonAction;
      if (action === 'reset') reset();
      if (action === 'in') zoom(-.45);
      if (action === 'out') zoom(.45);
    });
    reset();
    resize();
    new ResizeObserver(resize).observe(stage);
    stage.dataset.ready = 'true';
    stage.tabIndex = 0;
    controls.hidden = false;
  } catch {
    renderer?.dispose();
    renderer?.domElement.remove();
  }
}
if (stage && controls) mountMoon();
