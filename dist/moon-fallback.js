// Project the same LROC texture onto a sphere in Canvas 2D when WebGL is unavailable.
export function mountMoonFallback(stage, controls) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  canvas.setAttribute('aria-hidden', 'true');
  const pixels = 256;
  const sphere = ctx.createImageData(pixels, pixels);
  const points = [];
  for (let y = 0; y < pixels; y++) {
    for (let x = 0; x < pixels; x++) {
      const u = (2 * x + 1) / pixels - 1;
      const v = 1 - (2 * y + 1) / pixels;
      const r = 1 - u * u - v * v;
      if (r <= 0) continue;
      const z = Math.sqrt(r);
      points.push([4 * (y * pixels + x), u, v, z, .29 + .71 * Math.max(0, -.55 * u + .35 * v + .76 * z)]);
    }
  }

  let texture;
  let yaw = Math.PI;
  let pitch = 0;
  let zoom = 1;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let targetZoom = zoom;
  let frame = 0;
  let lastFrame = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let drag;
  const map = document.createElement('canvas');
  map.width = pixels;
  map.height = pixels;
  const mapContext = map.getContext('2d');

  function draw(now) {
    frame = 0;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 1 / 60;
    lastFrame = now;
    const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-22 * dt);
    yaw = approach(yaw, targetYaw);
    pitch = approach(pitch, targetPitch);
    zoom = approach(zoom, targetZoom);
    const {width, height} = canvas;
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);

    function approach(current, target) {
      return Math.abs(target - current) <= .001 ? target : current + (target - current) * blend;
    }
    const sin = Math.sin(pitch);
    const cos = Math.cos(pitch);
    for (const [i, x, y, z, light] of points) {
      const lat = Math.asin(y * cos + z * sin) / Math.PI + .5;
      const lon = (Math.atan2(x, z * cos - y * sin) + yaw) / (2 * Math.PI);
      if (texture) {
        const tx = Math.floor((lon - Math.floor(lon)) * texture.width);
        const ty = Math.min(texture.height - 1, Math.floor((1 - lat) * texture.height));
        const j = 4 * (ty * texture.width + tx);
        for (let k = 0; k < 3; k++) sphere.data[i + k] = texture.data[j + k] * light;
      } else {
        const shade = 166 * light;
        sphere.data[i] = shade;
        sphere.data[i + 1] = shade;
        sphere.data[i + 2] = shade;
      }
      sphere.data[i + 3] = 255;
    }
    mapContext.putImageData(sphere, 0, 0);
    const size = Math.min(width, height) * .74 * zoom;
    const top = Math.max(height * .15, (height - size) * .5 + height * .055);
    ctx.drawImage(map, (width - size) / 2, top, size, size);
    drawAstronaut(ctx, width / 2, top + size * .012, Math.min(size * .21, top * .84));
    if (yaw !== targetYaw || pitch !== targetPitch || zoom !== targetZoom) requestFrame();
    else lastFrame = 0;
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const box = stage.getBoundingClientRect();
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const width = Math.round(box.width * dpr);
    const height = Math.round(box.height * dpr);
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    requestFrame();
  }
  function rotate(dx, dy) {
    targetYaw += dx;
    targetPitch = Math.max(-1.35, Math.min(1.35, targetPitch + dy));
    requestFrame();
  }

  stage.append(canvas);
  stage.dataset.ready = 'true';
  stage.tabIndex = 0;
  controls.hidden = false;
  new ResizeObserver(resize).observe(stage);
  resize();
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    stage.setPointerCapture(drag.id);
    stage.dataset.dragging = 'true';
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const sensitivity = 4 / stage.clientWidth;
    rotate((drag.x - event.clientX) * sensitivity, (event.clientY - drag.y) * sensitivity);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(name, event => {
      if (drag?.id !== event.pointerId) return;
      drag = undefined;
      delete stage.dataset.dragging;
    });
  }
  const arrows = {ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2]};
  stage.addEventListener('keydown', event => {
    if (!Object.hasOwn(arrows, event.key)) return;
    event.preventDefault();
    rotate(...arrows[event.key]);
  });
  controls.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.moonAction;
    if (action === 'reset') {
      targetYaw = Math.PI;
      targetPitch = 0;
      targetZoom = 1;
    } else if (action) {
      targetZoom = Math.max(.75, Math.min(1.45, targetZoom + (action === 'in' ? .14 : -.14)));
    }
    requestFrame();
  });

  const image = new Image();
  image.onload = () => {
    const source = document.createElement('canvas');
    source.width = image.naturalWidth;
    source.height = image.naturalHeight;
    const reader = source.getContext('2d');
    reader.drawImage(image, 0, 0);
    texture = reader.getImageData(0, 0, source.width, source.height);
    requestFrame();
  };
  image.src = new URL('./moon-lroc-1k.webp', import.meta.url);
}

function drawAstronaut(ctx, x, ground, size) {
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, ground - size);
  ctx.scale(size, size);
  const oval = (x, y, rx, ry, fill) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  oval(0, .98, .28, .035, '#0b10187a');
  for (const side of [-1, 1]) {
    oval(side * .15, .78, .075, .17, '#acb4be');
    oval(side * .16, .94, .10, .055, '#e3e6e8');
    oval(side * .24, .54, .07, .155, '#a5adb8');
    oval(side * .26, .68, .068, .068, '#e3e6e8');
  }
  oval(0, .52, .20, .225, '#e1e5eb');
  oval(0, .52, .085, .088, '#495a70');
  oval(.02, .52, .022, .027, '#e7a267');
  oval(0, .24, .24, .24, '#ebedf2');
  oval(.01, .24, .205, .158, '#182538');
  oval(-.051, .17, .091, .026, '#bcdcff');
  ctx.restore();
}
