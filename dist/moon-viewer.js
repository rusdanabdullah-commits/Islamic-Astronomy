import * as THREE from './vendor/three.module.min.js';
import { createMoonMotion } from './moon-motion.js';
import { createAstronaut } from './moon-astronaut.js';

export async function mountMoon(stage, controls, startupSignal, onContextLost) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const {clamp} = THREE.MathUtils;
  const scene = new THREE.Scene();
  const cleanup = new AbortController();
  const {signal} = cleanup;
  const resources = new Set();
  let renderer;
  let resizeObserver;
  let intersectionObserver;
  let frame = 0;

  function dispose() {
    if (signal.aborted) return;
    cleanup.abort();
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();
    scene.traverse(object => {
      if (object.geometry) resources.add(object.geometry);
      if (object.material) resources.add(object.material);
    });
    resources.forEach(resource => resource.dispose());
    renderer?.dispose();
    renderer?.domElement.remove();
    delete stage.dataset.ready;
    delete stage.dataset.dragging;
    stage.removeAttribute('tabindex');
    controls.hidden = true;
  }

  try {
    window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); }, {signal});
    renderer = new THREE.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'default'});
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    startupSignal.addEventListener('abort', dispose, {once: true});
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      dispose();
      onContextLost();
    }, {signal});

    const lowQuality = renderer.capabilities.maxTextureSize < 4096 || navigator.deviceMemory <= 4;
    const gl = renderer.getContext();
    const gpuInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const software = gpuInfo && /swiftshader|llvmpipe|software/i.test(gl.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL));
    const loader = new THREE.TextureLoader();
    const load = async filename => {
      const texture = await loader.loadAsync(new URL(filename, import.meta.url).href);
      if (signal.aborted) texture.dispose();
      else resources.add(texture);
      return texture;
    };
    const color = await load('./moon-lroc-1k.webp');
    if (signal.aborted) return;
    const configureColor = texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    };
    configureColor(color);

    const camera = new THREE.PerspectiveCamera(31, 1, .1, 20);
    const home = new THREE.Group();
    home.position.y = -.125;
    scene.add(home);
    const sphere = software ? [64, 40] : lowQuality ? [96, 64] : [128, 88];
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1, ...sphere),
      new THREE.MeshStandardMaterial({map: color, bumpScale: .075, roughness: 1}));
    home.add(moon);

    const motion = createMoonMotion();
    const astronaut = createAstronaut(1.004);
    astronaut.surface.scale.setScalar(1.08);
    home.add(astronaut.surface);

    const penumbra = new THREE.Mesh(new THREE.PlaneGeometry(.21, .15),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: 'varying vec2 point; void main(){point=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'varying vec2 point; void main(){gl_FragColor=vec4(0.012,0.014,0.020,0.55*(1.0-smoothstep(0.03,0.99,length(point))));}'
      }));
    penumbra.rotation.x = -Math.PI / 2;
    penumbra.position.set(.017, -.001, 0);
    astronaut.surface.add(penumbra);

    const sun = new THREE.DirectionalLight(0xfff8ee, 2.8);
    sun.position.set(-4.2, 2.1, 2.6);
    scene.add(sun, new THREE.AmbientLight(0xe2e9ff, .42));
    camera.position.z = 4.62;
    const minimumDpr = software ? .85 : 1;
    let dpr = Math.min(devicePixelRatio || 1, software ? 1.35 : lowQuality ? 1.75 : 2.25);
    let width = 0;
    let height = 0;
    let visible = false;
    let prior = 0;
    let idleFor = 60;
    let frameSamples = 0;
    let slowFrames = 0;
    let drag;
    const astronautBounds = new THREE.Box3();
    const frameSlope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * .9;

    function render() {
      if (!width || !height || signal.aborted) return;
      // Leave headroom for the moving astronaut, including when zoomed in.
      astronautBounds.setFromObject(astronaut.surface);
      const {y, z} = astronautBounds.max;
      camera.position.y = Math.max(0, y - (camera.position.z - z) * frameSlope);
      renderer.render(scene, camera);
    }

    function sizeCanvas() {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
    }

    function tick(now) {
      frame = 0;
      if (!visible || document.hidden || signal.aborted) return;
      if (!reducedMotion.matches && idleFor > 8 && prior && now - prior < 40) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const elapsed = prior ? (now - prior) / 1000 : 1 / 60;
      prior = now;
      const dt = Math.min(elapsed, .05);
      const reduced = reducedMotion.matches;
      motion.step(dt, reduced);
      if (!drag) idleFor += dt;
      moon.quaternion.copy(motion.orientation);
      astronaut.pose(motion, dt, reduced, idleFor);
      render();

      if (motion.pose.activity > .15) {
        if (elapsed > .025) slowFrames++;
        if (++frameSamples >= 16) {
          if (slowFrames >= 8 && dpr > minimumDpr) {
            dpr = Math.max(minimumDpr, dpr - .25);
            sizeCanvas();
          }
          frameSamples = slowFrames = 0;
        }
      }
      if (!reduced && (drag || idleFor <= 8)) frame = requestAnimationFrame(tick);
    }

    function requestFrame() {
      if (!visible || document.hidden || signal.aborted) {
        cancelAnimationFrame(frame);
        frame = prior = 0;
      } else if (!frame) {
        prior = 0;
        frame = requestAnimationFrame(tick);
      }
    }

    function resize() {
      ({width, height} = stage.getBoundingClientRect());
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      sizeCanvas();
      requestFrame();
    }

    function finish(event) {
      if (!drag || (event && drag.id !== event.pointerId)) return;
      const flick = event?.type === 'pointerup' && event.pointerType === 'mouse' && !reducedMotion.matches &&
        drag.sample && event.timeStamp - drag.sample.time < 85;
      motion.end(flick ? drag.sample.x : 0, flick ? drag.sample.y : 0);
      delete stage.dataset.dragging;
      drag = undefined;
    }

    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
      stage.setPointerCapture(event.pointerId);
      stage.dataset.dragging = 'true';
      motion.begin();
      idleFor = 0;
    }, {signal});

    stage.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      const scale = 4.4 / Math.max(240, width);
      motion.drag(dx * scale, dy * scale, reducedMotion.matches || event.pointerType !== 'mouse');
      const sampleTime = Math.max(.012, (event.timeStamp - (drag.sample?.time ?? event.timeStamp - 16)) / 1000);
      drag.sample = {time: event.timeStamp, x: dx * scale / sampleTime * .4, y: dy * scale / sampleTime * .4};
      drag.x = event.clientX;
      drag.y = event.clientY;
      idleFor = 0;
      requestFrame();
    }, {signal});
    for (const event of ['pointercancel', 'lostpointercapture', 'pointerup']) {
      stage.addEventListener(event, finish, {signal});
    }
    window.addEventListener('blur', () => finish(), {signal});

    stage.addEventListener('keydown', event => {
      const directions = {ArrowLeft: [-.44, 0], ArrowRight: [.44, 0], ArrowUp: [0, -.36], ArrowDown: [0, .36]};
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      // Keyboard nudges use the same arc axes, with an immediate, predictable increment.
      motion.drag(direction[0] / 2, direction[1] / 2, true);
      idleFor = 0;
      requestFrame();
    }, {signal});

    let detailLoading = false;
    async function loadDetail() {
      if (detailLoading || signal.aborted) return;
      detailLoading = true;
      try {
        const [detail, relief] = await Promise.all([
          load(lowQuality ? './moon-lroc-2k.webp' : './moon-lroc.webp'),
          load(lowQuality ? './moon-relief-2k.webp' : './moon-relief-4k.webp')
        ]);
        if (signal.aborted) return;
        configureColor(detail);
        relief.anisotropy = detail.anisotropy;
        moon.material.map = detail;
        moon.material.bumpMap = relief;
        moon.material.needsUpdate = true;
        color.dispose();
        resources.delete(color);
        requestFrame();
      } catch {
        // Keep the interactive preview if a detail image is unavailable.
        detailLoading = false;
      }
    }

    controls.addEventListener('click', event => {
      const action = event.target.closest('button')?.dataset.moonAction;
      if (!action) return;
      if (action === 'reset') {
        motion.reset();
        camera.position.z = 4.62;
        idleFor = 60;
      } else {
        if (action === 'in') loadDetail();
        camera.position.z = clamp(camera.position.z + (action === 'in' ? -.34 : .34), 3.25, 6.2);
      }
      requestFrame();
    }, {signal});
    document.addEventListener('visibilitychange', requestFrame, {signal});
    reducedMotion.addEventListener('change', requestFrame, {signal});

    stage.append(canvas);
    stage.tabIndex = 0;
    astronaut.pose(motion, 0, reducedMotion.matches, idleFor);
    moon.quaternion.copy(motion.orientation);
    resize();
    render();
    stage.dataset.ready = 'true';
    controls.hidden = false;
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      requestFrame();
    });
    intersectionObserver.observe(stage);
    if (!lowQuality && !software && matchMedia('(pointer: fine)').matches &&
        !navigator.connection?.saveData && !navigator.connection?.effectiveType?.endsWith('2g')) {
      const upgrade = setTimeout(loadDetail, 1400);
      signal.addEventListener('abort', () => clearTimeout(upgrade), {once: true});
    }
    return true;
  } catch {
    dispose();
    return false;
  }
}
