import * as T from '../vendor/three.module.min.js';

export function createPhenomenaScene(host, {center = [4.15, 0, 0], radius = 11, portraitScale = 18.5, onRender, pinch = false} = {}) {
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'});
  const gl = renderer.getContext();
  const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const software = rendererInfo && /swiftshader|llvmpipe|software/i.test(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL));
  renderer.setPixelRatio(software ? .8 : Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, .1, 90);
  const focus = new T.Vector3(...center);
  const lighting = new T.DirectionalLight(0xfff1d4, 2.1);
  lighting.position.set(10, 0, 0);
  scene.add(lighting, new T.AmbientLight(0xb7d1ed, .52));
  host.prepend(renderer.domElement);
  let yaw = -.22, pitch = .48, zoom = 1;
  let defaultYaw = yaw, defaultPitch = pitch;
  let active;
  let frame = 0;
  let alive = true;
  let canvasWidth = 0, canvasHeight = 0;

  function draw() {
    if (!alive || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const width = host.clientWidth, height = host.clientHeight;
      if (!width || !height) return;
      const ratio = width / height;
      camera.aspect = ratio;
      camera.updateProjectionMatrix();
      const distance = Math.max(radius, portraitScale / ratio) * zoom;
      camera.position.set(
        focus.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        focus.y + Math.sin(pitch) * distance,
        focus.z + Math.cos(yaw) * Math.cos(pitch) * distance,
      );
      camera.lookAt(focus);
      if (canvasWidth !== width || canvasHeight !== height) {
        renderer.setSize(width, height, false);
        canvasWidth = width;
        canvasHeight = height;
      }
      renderer.render(scene, camera);
      onRender?.(camera);
    });
  }

  const observer = new ResizeObserver(draw);
  observer.observe(host);
  const input = new AbortController();
  const {signal} = input;
  host.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    host.setPointerCapture(event.pointerId);
    active = [event.clientX, event.clientY];
  }, {signal});
  host.addEventListener('pointermove', event => {
    if (!active || !host.hasPointerCapture(event.pointerId)) return;
    yaw -= (event.clientX - active[0]) * .009;
    pitch = Math.max(-1.3, Math.min(1.3, pitch + (event.clientY - active[1]) * .009));
    active = [event.clientX, event.clientY];
    draw();
  }, {signal});
  host.addEventListener('lostpointercapture', () => { active = undefined; }, {signal});
  if (pinch) {
    let gap = 0;
    const distance = touches => Math.hypot(touches[0].clientX-touches[1].clientX, touches[0].clientY-touches[1].clientY);
    host.addEventListener('touchstart', event => {
      if(event.touches.length===2) gap=distance(event.touches);
    }, {signal, passive: true});
    host.addEventListener('touchmove', event => {
      if(event.touches.length!==2) return;
      if(event.cancelable) event.preventDefault();
      const next=distance(event.touches);
      if(gap && next) changeZoom(gap/next);
      gap=next;
    }, {signal, passive: false});
    host.addEventListener('touchend', () => {gap=0;}, {signal});
    host.addEventListener('touchcancel', () => {gap=0;}, {signal});
  }
  host.addEventListener('keydown', event => {
    const moves = {ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .14], ArrowDown: [0, -.14]};
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    yaw += move[0];
    pitch = Math.max(-1.3, Math.min(1.3, pitch + move[1]));
    draw();
  }, {signal});
  function changeZoom(factor) {
    zoom = Math.max(.54, Math.min(1.8, zoom * factor));
    draw();
  }
  function reset() {
    yaw = defaultYaw;
    pitch = defaultPitch;
    zoom = 1;
    draw();
  }
  function orient({yaw: nextYaw, pitch: nextPitch}) {
    defaultYaw = nextYaw; defaultPitch = nextPitch;
    reset();
  }
  function dispose() {
    alive = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    input.abort();
    scene.traverse(mesh => {
      mesh.geometry?.dispose();
      mesh.material?.map?.dispose();
      mesh.material?.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  return {T, scene, lighting, canvas:renderer.domElement, draw, changeZoom, reset, orient, dispose, get alive() {return alive;}};
}
