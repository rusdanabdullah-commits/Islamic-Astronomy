import * as T from './vendor/three.module.min.js';

const rad = Math.PI / 180;
const brass = new T.MeshStandardMaterial({color: 0xb98b51, metalness: .62, roughness: .32});
const edge = new T.MeshStandardMaterial({color: 0xe6bc78, metalness: .51, roughness: .3});
const steel = new T.MeshStandardMaterial({color: 0x9cafb3, metalness: .6, roughness: .27});
const ink = new T.MeshStandardMaterial({color: 0x3a281d, roughness: .8});
const cord = new T.MeshStandardMaterial({color: 0xe5c698, roughness: .9});

function solid(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function rod(parent, a, b, radius, material) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b);
  const direction = to.clone().sub(from);
  const mid = from.clone().add(to).multiplyScalar(.5);
  const mesh = solid(parent, new T.CylinderGeometry(radius, radius, direction.length(), 12), material, ...mid.toArray());
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}

function rim(parent, radius, width, z, material = edge) {
  return solid(parent, new T.TorusGeometry(radius, width, 12, 128), material, 0, 0, z);
}

function disc(parent, radius, height, z, material = brass) {
  const mesh = solid(parent, new T.CylinderGeometry(radius, radius, height, 128), material, 0, 0, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function engraved(materialPainter, size = 1536) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(size / 512, size / 512);
  materialPainter(ctx);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return new T.MeshStandardMaterial({map: texture, roughness: .62, metalness: .17, transparent: true});
}

function panelColor(ctx) {
  const tone = ctx.createLinearGradient(0, 0, 510, 470);
  for (const [p, color] of [[0, '#7c512f'], [.27, '#dfb873'], [.55, '#c28e50'], [.75, '#eed098'], [1, '#865935']]) tone.addColorStop(p, color);
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 512, 512);
  // Fine circular machining marks stay attached to the engraved plate while it rotates.
  ctx.save();
  ctx.lineWidth=.28;
  for(let r=7;r<360;r+=1.72){
    ctx.strokeStyle=r%5<2?'rgba(255,233,179,.16)':'rgba(78,49,28,.10)';
    circle(ctx,r);
  }
  ctx.restore();
  ctx.strokeStyle = '#573924';
  ctx.fillStyle = '#38261a';
  ctx.lineWidth = 1;
}

function paintText(ctx, value, x, y, size = 15) {
  ctx.font = `600 ${size}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function mark(ctx, a, b) {
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.stroke();
}

const point = (radius, angle) => [256 + radius * Math.sin(angle), 256 - radius * Math.cos(angle)];

function circle(ctx, radius, x = 256, y = 256) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function sundialPlate(ctx, latitude) {
  panelColor(ctx);
  for (const radius of [205, 218, 236, 248]) circle(ctx, radius);
  for (let degree = 0; degree < 360; degree += 2) mark(ctx, point(248, degree * rad), point(degree % 10 ? 244 : 237, degree * rad));
  const phi = latitude * rad;
  for (let step = 0; step <= 24; step += 1) {
    const hour = 6 + step / 2;
    const H = (hour - 12) * 15 * rad;
    const direction = Math.atan2(Math.sin(phi) * Math.sin(H), Math.cos(H));
    ctx.strokeStyle = hour === 12 ? '#391d10' : step % 2 ? '#744c35' : '#543524';
    ctx.lineWidth = hour === 12 ? 2.6 : step % 2 ? .7 : 1.35;
    mark(ctx, point(step % 2 ? 128 : 23, direction), point(205, direction));
    if (step % 2) continue;
    // The engraved rays use the true hour angles. The outer key spaces digits evenly.
    const key = (hour - 12) * 12.5 * rad;
    ctx.strokeStyle = '#684631';
    ctx.lineWidth = .85;
    mark(ctx, point(205, direction), point(224, key));
    paintText(ctx, hour, ...point(230, key), 15);
  }
  paintText(ctx, 'N', 256, 43, 16);
  paintText(ctx, 'S', 256, 469, 14);
  paintText(ctx, 'W', 42, 266, 14);
  paintText(ctx, 'E', 470, 266, 14);
  paintText(ctx, latitude.toFixed(2) + '° N', 256, 419, 19);
}

function altitudeOnPlate(H, declination) {
  const r = 131 * Math.tan((90 - declination) * rad / 2);
  return [256 + r * Math.sin(H * rad), 256 + r * Math.cos(H * rad)];
}

function astrolabePlate(ctx, latitude, back) {
  panelColor(ctx);
  for (const radius of [175, 204, 219, 238, 249]) circle(ctx, radius);
  for (let degree = 0; degree < 360; degree += 1) {
    const a = degree * rad;
    mark(ctx, point(249, a), point(degree % 5 ? 245 : degree % 15 ? 241 : 232, a));
    if (degree % 15 === 0) {
      const label = back ? (90 - degree % 180 + 180) % 180 : ((degree + 180) % 360) / 15;
      const backLabel = Math.min(label, 180 - label);
      paintText(ctx, back ? backLabel : label, ...point(219, a), 12);
    }
  }
  if (back) {
    for (const r of [65, 90, 118, 142, 163]) circle(ctx, r);
    for (let tick = 0; tick < 12; tick += 1) mark(ctx, point(65, tick * Math.PI / 6), point(163, tick * Math.PI / 6));
    ctx.strokeRect(179, 257, 154, 75);
    for (let i = 1; i < 12; i += 1) mark(ctx, [179 + i * 154 / 12, 257], [179 + i * 154 / 12, 332]);
    paintText(ctx, '0°', 425, 255);
    paintText(ctx, '90°', 256, 93);
    return;
  }
  const phi = latitude * rad;
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, 201, 0, Math.PI * 2);
  ctx.clip();
  for (const h of [0, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80]) {
    ctx.lineWidth = h === 0 ? 2 : .85;
    ctx.strokeStyle = h === 0 ? '#492b19' : '#755237';
    let previous;
    for (let az = 0; az <= 360; az += 2) {
      const a = az * rad, alt = h * rad;
      const d = Math.asin(Math.sin(phi) * Math.sin(alt) + Math.cos(phi) * Math.cos(alt) * Math.cos(a));
      const H = Math.atan2(-Math.cos(alt) * Math.sin(a), Math.sin(alt) * Math.cos(phi) - Math.cos(alt) * Math.sin(phi) * Math.cos(a));
      const xy = altitudeOnPlate(H / rad, d / rad);
      if (previous) mark(ctx, previous, xy);
      previous = xy;
    }
  }
  // Lines of constant azimuth intersect the altitude circles on the tympan.
  ctx.strokeStyle='#775c40';
  ctx.lineWidth=.55;
  for(let az=0;az<360;az+=15){
    const a=az*rad;
    ctx.beginPath();
    for(let altitude=0;altitude<=90;altitude+=2){
      const h=altitude*rad;
      const dec=Math.asin(Math.sin(phi)*Math.sin(h)+Math.cos(phi)*Math.cos(h)*Math.cos(a));
      const hour=Math.atan2(-Math.cos(h)*Math.sin(a),Math.sin(h)*Math.cos(phi)-Math.cos(h)*Math.sin(phi)*Math.cos(a));
      const xy=altitudeOnPlate(hour/rad,dec/rad);
      if(altitude===0)ctx.moveTo(...xy);else ctx.lineTo(...xy);
    }
    ctx.stroke();
  }
  ctx.restore();
  paintText(ctx, latitude.toFixed(2) + '° N', 256, 164, 12);
}

function quadrantPlate(ctx) {
  panelColor(ctx);
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(15, 15);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 480, 0, Math.PI / 2);
  ctx.closePath();
  ctx.clip();
  panelColor(ctx);
  for (let i = 0; i <= 60; i += 1) {
    const p = i * 7.5;
    ctx.strokeStyle = i % 5 ? '#80593a' : '#4c301e';
    ctx.lineWidth = i % 5 ? .45 : 1.25;
    mark(ctx, [p, 0], [p, 450]);
    mark(ctx, [0, p], [450, p]);
  }
  for (let i = 0; i <= 90; i += 1) {
    const a = (90 - i) * rad;
    const at = r => [r * Math.cos(a), r * Math.sin(a)];
    mark(ctx, at(478), at(i % 5 ? 471 : 462));
    if (i % 10 === 0) paintText(ctx, i, ...at(451), 13);
  }
}

// An open sight vane leaves the line of sight visible when reading the alidade.
function sightVane(parent,x,y,z){
  for(const side of [-1,1]){
    solid(parent,new T.BoxGeometry(.053,.12,.023),edge,x,y,z+side*.065);
    solid(parent,new T.BoxGeometry(.053,.022,.15),edge,x,y+side*.052,z);
  }
}

function makeQuadrant(scene) {
  const group = new T.Group();
  group.position.set(-.6, 2.18, 0);
  scene.add(group);
  const shape = new T.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.85, 0);
  shape.absarc(0, 0, 1.85, 0, -Math.PI / 2, true);
  shape.closePath();
  solid(group, new T.ExtrudeGeometry(shape, {depth: .075, steps: 1, bevelThickness: .015, bevelSize: .012, bevelSegments: 2, curveSegments: 80}), brass);
  solid(group, new T.PlaneGeometry(1.973, 1.973), engraved(quadrantPlate), .929, -.929, .093);
  for (const x of [.31,1.18]) sightVane(group,x,.09,.07);
  disc(group,.055,.055,.13,edge);
  const drop = rod(scene, [-.6, 2.18, .16], [-.6, .18, .16], .009, cord);
  const weight = solid(scene, new T.OctahedronGeometry(.09), edge, -.6, .14, .16);
  return {change(state) {
    group.rotation.z = -state.angle * rad;
    drop.visible = weight.visible = true;
  }};
}

function makeAstrolabe(scene) {
  const group = new T.Group();
  group.position.y = 1.37;
  scene.add(group);
  disc(group, 1.22, .14, 0);
  rim(group, 1.20, .022, .086);
  rim(group, 1.20, .022, -.086);
  solid(group, new T.BoxGeometry(.42, .32, .13), brass, 0, 1.30);
  rim(group, .14, .032, 0).position.y = 1.53;
  const front = solid(group, new T.CircleGeometry(1.17, 128), brass, 0, 0, .083);
  const back = solid(group, new T.CircleGeometry(1.17, 128), engraved(ctx => astrolabePlate(ctx, 0, true)), 0, 0, -.083);
  back.rotation.y = Math.PI;
  const rete = new T.Group();
  rete.position.z = .17;
  group.add(rete);
  rim(rete, .9, .025, 0);
  rim(rete, .50, .017, 0).position.y = -.10;
  for (const angle of [-2.6, -1.4, -.3, .8, 2.15]) {
    const x = Math.cos(angle), y = Math.sin(angle);
    rod(rete, [0, 0, 0], [x * .91, y * .91, 0], .018, edge);
    solid(rete, new T.ConeGeometry(.047, .16, 5), edge, x * .66, y * .66, 0).rotation.z = angle - Math.PI / 2;
  }
  const marker = solid(rete, new T.SphereGeometry(.036, 18, 12), new T.MeshBasicMaterial({color: 0xffed9c}));
  const alidade = new T.Group();
  alidade.position.z = -.14;
  group.add(alidade);
  rod(alidade, [-1.12, 0, 0], [1.12, 0, 0], .038, steel);
  for (const x of [-.7, .7]) sightVane(alidade,x,0,-.09);
  disc(group, .08, .065, .20, edge);
  disc(group, .08, .065, -.21, edge);
  let lastLatitude;
  return {change(state) {
    if (lastLatitude !== state.place.lat) {
      if (lastLatitude !== undefined) {
        front.material.map.dispose();
        front.material.dispose();
      }
      front.material = engraved(ctx => astrolabePlate(ctx, state.place.lat, false));
      lastLatitude = state.place.lat;
    }
    rete.rotation.z = state.rete * rad;
    marker.position.set(0, -0.62 * Math.tan((90 - state.sun.dec) * rad / 2), .035);
    alidade.rotation.z = Math.PI - state.angle * rad;
    group.rotation.y = state.side === 'back' ? Math.PI : 0;
  }};
}

function makeSundial(scene) {
  const group = new T.Group();
  scene.add(group);
  const base = solid(group, new T.CylinderGeometry(1.45, 1.49, .12, 128), brass, 0, .065);
  const plate = solid(group, new T.CircleGeometry(1.44, 128), brass, 0, .128);
  plate.rotation.x = -Math.PI / 2;
  const needle = solid(group, new T.BoxGeometry(.035, 1, .035), steel);
  const projection = solid(scene, new T.PlaneGeometry(1, .028), new T.MeshBasicMaterial({color: 0xffce83}));
  projection.rotation.x = -Math.PI / 2;
  let lastLatitude;
  return {change(state) {
    const phi = state.place.lat * rad;
    if (state.place.lat !== lastLatitude) {
      if (lastLatitude !== undefined) {
        plate.material.map.dispose();
        plate.material.dispose();
      }
      plate.material = engraved(ctx => sundialPlate(ctx, state.place.lat));
      lastLatitude = state.place.lat;
      needle.position.set(0, .134 + .42 * Math.sin(phi), -.42 * Math.cos(phi));
      needle.rotation.x = phi - Math.PI / 2;
      needle.scale.y = .84;
    }
    group.rotation.y = -state.angle * rad;
    const shadow = window.dialShadow(state.sun, state.place.lat, state.angle);
    projection.visible = Boolean(shadow);
    if (!shadow) return;
    const length = Math.min(1.4, Math.hypot(shadow.east, shadow.north) * .84);
    const direction = Math.atan2(-shadow.north, shadow.east);
    projection.position.set(Math.cos(direction) * length / 2, .131, Math.sin(direction) * length / 2);
    projection.rotation.set(-Math.PI / 2, 0, -direction);
    projection.scale.x = length;
  }};
}

export function createInstrumentScene(host) {
  const renderer = new T.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'แบบจำลองสามมิติ ลากหรือใช้ปุ่มลูกศรเพื่อหมุน และกด + หรือ − เพื่อซูม');
  host.append(canvas);
  const scene = new T.Scene();
  scene.background = new T.Color(0x172b36);
  const camera = new T.PerspectiveCamera(37, 1, .1, 60);
  let center = new T.Vector3(0, 1.2, 0);
  let azimuth = 0.35, elevation = 0.30, distance = 6.3;
  const sky = new T.HemisphereLight(0xcfe6ff, 0x776054, 2.0);
  scene.add(sky);
  const sunlight = new T.DirectionalLight(0xffe1ac, 3.15);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunlight.shadow.camera, {left:-5, right:5, top:5, bottom:-5, near:.4, far:28});
  sunlight.shadow.camera.updateProjectionMatrix();
  sunlight.shadow.normalBias = .025;
  scene.add(sunlight);
  const sunDisc = solid(scene, new T.SphereGeometry(.12, 24, 16), new T.MeshBasicMaterial({color: 0xffdf89}));
  sunDisc.castShadow = false;
  const beam = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineDashedMaterial({color: 0xffd68f, dashSize: .09, gapSize: .06, transparent: true, opacity: .8}));
  scene.add(beam);
  const floor = solid(scene, new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({color: 0x65777b, roughness: .91}), 0, -.012, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  const grid = new T.GridHelper(12, 24, 0x9fafb3, 0x738489);
  grid.position.y = .001;
  scene.add(grid);
  let model;
  let mode;
  let state;
  let disposed = false;
  let frame;
  let lastWidth, lastHeight;
  const staticObjects = new Set(scene.children);

  function paint() {
    if (disposed || !host.isConnected || host.hidden) return;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      if (disposed || !host.isConnected || host.hidden) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      if (lastWidth !== w || lastHeight !== h) {
        lastWidth = w;
        lastHeight = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      const fitted=distance/Math.min(1,camera.aspect);
      camera.position.set(
        center.x + Math.sin(azimuth) * Math.cos(elevation) * fitted,
        center.y + Math.sin(elevation) * fitted,
        center.z + Math.cos(azimuth) * Math.cos(elevation) * fitted
      );
      camera.lookAt(center);
      renderer.render(scene, camera);
    });
  }

  function disposeObjects(objects) {
    for (const object of objects) {
      object.traverse(item => {
        item.geometry?.dispose();
        for (const m of [item.material].flat()) {
          if (!m || [brass, edge, steel, ink, cord].includes(m)) continue;
          m.map?.dispose();
          m.dispose();
        }
      });
      object.removeFromParent();
    }
  }

  function preset(view) {
    const reading=view==='top';
    azimuth = reading ? 0 : .26;
    elevation = reading ? (mode==='sundial'?1.565:0) : mode === 'sundial' ? .75 : .23;
    center = new T.Vector3(0, mode === 'sundial' ? .05 : mode==='quadrant'?1.26:1.39, 0);
    distance = reading ? 5.1 : 6.1;
    paint();
  }

  function update(next) {
    state = next;
    if (!state?.sun) return;
    if (state.mode !== mode) {
      disposeObjects(scene.children.filter(item => !staticObjects.has(item)));
      mode = state.mode;
      model = {quadrant: makeQuadrant, astrolabe: makeAstrolabe, sundial: makeSundial}[mode](scene);
      preset(mode === 'sundial' ? 'top' : 'orbit');
    }
    model.change(state);
    const lightAlt = state.sun.alt * rad;
    const lightAz = state.sun.az * rad;
    const direction = mode === 'quadrant'
      ? new T.Vector3(-Math.cos(lightAlt), Math.sin(lightAlt), 0)
      : new T.Vector3(Math.sin(lightAz) * Math.cos(lightAlt), Math.sin(lightAlt), -Math.cos(lightAz) * Math.cos(lightAlt));
    const lit = state.sun.alt > 0;
    sunlight.visible = sunDisc.visible = beam.visible = lit;
    sky.intensity = lit ? 1.72 : 1.28;
    sunlight.position.copy(direction).multiplyScalar(10);
    const target = mode === 'quadrant' ? new T.Vector3(-.6, 2.18, 0) : mode === 'astrolabe' ? new T.Vector3(0, 1.37, 0) : new T.Vector3(0, .16, 0);
    sunDisc.position.copy(target).addScaledVector(direction, 2.10);
    beam.geometry.setFromPoints([sunDisc.position, target]);
    beam.computeLineDistances();
    paint();
  }

  function zoom(delta) {
    distance = Math.min(10, Math.max(2.4, distance * Math.exp(delta)));
    paint();
  }
  function orbit(dx, dy) {
    azimuth += dx;
    elevation = Math.max(-.16, Math.min(1.565, elevation + dy));
    paint();
  }
  const contacts=new Map();
  const gap=()=>{const [a,b]=contacts.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.addEventListener('pointerdown', event => {
    if(event.button!==0||contacts.size===2)return;
    contacts.set(event.pointerId,{x:event.clientX,y:event.clientY});
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const prev=contacts.get(event.pointerId);
    if(!prev)return;
    const before=contacts.size===2?gap():0;
    contacts.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(contacts.size===1)orbit((prev.x-event.clientX)*.008,(event.clientY-prev.y)*.008);
    else if(before>0&&gap()>0)zoom(Math.log(before/gap()));
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(event,e=>contacts.delete(e.pointerId));
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    zoom(event.deltaY * .0014);
  }, {passive: false});
  canvas.addEventListener('keydown', event => {
    const moves = {ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12]};
    if (moves[event.key]) orbit(...moves[event.key]);
    else if (['+', '=', '-'].includes(event.key)) zoom(event.key === '-' ? .14 : -.14);
    else return;
    event.preventDefault();
  });
  const resize = new ResizeObserver(paint);
  resize.observe(host);
  function release() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    resize.disconnect();
    if (frame) cancelAnimationFrame(frame);
    disposeObjects([...scene.children]);
    sunlight.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  const observer = new MutationObserver(() => { if (!host.isConnected) release(); });
  host.addEventListener('instrument-close', release, {once: true});
  observer.observe(host.closest('.modal-body'), {childList: true});
  return {update, zoom, preset, paint};
}
