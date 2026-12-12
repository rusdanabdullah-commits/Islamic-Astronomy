import {createPhenomenaScene} from './scene.mjs';
import {createSurfaceLibrary} from './surfaces.mjs';
import {sunMaterial, atmosphereMaterial} from './phenomena-shaders.mjs';
import {AU, EARTH, MOON, eclipseAt, shadowGeometry, surfacePoint} from './eclipse-math.mjs';

export function createEclipseView(host,onLoss) {
  const view = createPhenomenaScene(host,{pinch:true,smooth:true});
  view.orient({center:[4.37,0,0],yaw:-.12,pitch:.33,halfWidth:6.48,halfHeight:2});
  const {T, scene, draw} = view;
  const earthScale = 1.25 / EARTH;


  function body(radius, color, unlit = false) {
    const Material = unlit ? T.MeshBasicMaterial : T.MeshStandardMaterial;
    const mesh = new T.Mesh(new T.SphereGeometry(radius, 88, 56), new Material({color}));
    scene.add(mesh);
    return mesh;
  }
  const earth = body(1.25, '#3e85be');
  const moonSurface = body(MOON * earthScale, '#a5a3a0');
  const sun = body(1.02, '#ffca70', true);
  sun.position.x=9.1;
  sun.material.dispose();
  sun.material=sunMaterial(T,null);
  const surfaces=createSurfaceLibrary(T,(key,texture)=>{
    if(key==='sun'){
      sun.material.uniforms.surfaceMap.value=texture;
      sun.material.uniforms.mapped.value=true;
    } else {
      const mesh=key==='earth'?earth:moonSurface;
      mesh.material.map=texture;
      mesh.material.color.set(0xffffff);
      mesh.material.needsUpdate=true;
    }
    draw();
  });
  for(const key of ['earth','moon','sun']) surfaces.get(key);
  const air=new T.Mesh(new T.SphereGeometry(1.295,52,32),atmosphereMaterial(T,[0,0,0],[1,0,0],.53));
  scene.add(air);
  const sightGeometry=new T.BufferGeometry();
  sightGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3).setUsage(T.DynamicDrawUsage));
  const sight=new T.Line(sightGeometry,new T.LineBasicMaterial({color:0x91cde4,transparent:true,opacity:.49}));
  sight.frustumCulled=false;
  scene.add(sight);
  const marker = body(.067, '#fff5dc', true);
  const worldX = (x, lunarX) => {
    if (x <= EARTH) return x * earthScale;
    if (x <= lunarX) return 1.25 + (x - EARTH) / (lunarX - EARTH) * 3.75;
    return 5 + (x - lunarX) / (AU - lunarX) * 4.1;
  };
  const toWorld = ([x, y, z], lunarX) => [worldX(x, lunarX), z * earthScale, y * earthScale];
  const coneMaterials = [
    new T.MeshBasicMaterial({color: 0xdca963, side: T.DoubleSide, transparent: true, opacity: .07, depthWrite: false}),
    new T.MeshBasicMaterial({color: 0x607fd1, side: T.DoubleSide, transparent: true, opacity: .24, depthWrite: false}),
    new T.MeshBasicMaterial({color: 0xe89c48, side: T.DoubleSide, transparent: true, opacity: .24, depthWrite: false}),
  ];
  const ring = 96;
  const coneIndices = [];
  for (let row = 0; row < 2; row++) {
    for (let p = 0; p < ring; p++) {
      const a = row * ring + p, b = row * ring + (p + 1) % ring;
      coneIndices.push(a, b, a + ring, b, b + ring, a + ring);
    }
  }
  const cones = coneMaterials.map(material => {
    const geometry = new T.BufferGeometry();
    geometry.setIndex(coneIndices);
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(ring * 3 * 3), 3).setUsage(T.DynamicDrawUsage));
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });

  function cone(mesh, lunar, axis, ranges) {
    const positions = mesh.geometry.attributes.position;
    let i = 0;
    for (const [d, radius] of ranges) {
      const center = lunar.map((value, j) => value + d * axis[j]);
      for (let p = 0; p < ring; p++) {
        const a = p / ring * 2 * Math.PI;
        positions.setXYZ(i++, ...toWorld([center[0], center[1] + Math.cos(a) * radius, center[2] + Math.sin(a) * radius], lunar[0]));
      }
    }
    positions.needsUpdate = true;
    mesh.geometry.setDrawRange(0, (ranges.length - 1) * ring * 6);
  }

  const fineFootprint = [];
  // Dense dayside sampling near the shadow axis. Computation is only triggered by model controls.
  for (let az = -1.53; az <= 1.53; az += .036) {
    for (let el = -1.15; el <= 1.15; el += .036) {
      fineFootprint.push([EARTH * Math.cos(el) * Math.cos(az), EARTH * Math.cos(el) * Math.sin(az), EARTH * Math.sin(el)]);
    }
  }

  const footprint = new T.Points(new T.BufferGeometry(),
    new T.PointsMaterial({vertexColors: true, size: .044, transparent: true, opacity: .86}));
  footprint.frustumCulled = false;
  for (const attr of ['position', 'color']) {
    footprint.geometry.setAttribute(attr, new T.BufferAttribute(new Float32Array((fineFootprint.length + 500) * 3), 3).setUsage(T.DynamicDrawUsage));
  }
  scene.add(footprint);

  function update(lunar, observerAngle, showShadow, showLabels) {
    moonSurface.position.set(...toWorld(lunar, lunar[0]));
    marker.position.set(...toWorld(surfacePoint(observerAngle), lunar[0]).map(v => v * 1.035));
    marker.visible=!!showLabels;
    sight.visible=!!showLabels&&Math.abs(observerAngle)<79;
    const line=sightGeometry.getAttribute('position');
    line.setXYZ(0,marker.position.x,marker.position.y,marker.position.z);
    line.setXYZ(1,sun.position.x,0,0);
    line.needsUpdate=true;
    for (const mesh of [...cones, footprint]) mesh.visible = showShadow;
    if (showShadow) {
      const {axis, inner, outer, tip} = shadowGeometry(lunar);
      const surfaceJoin = (lunar[0] - EARTH) / -axis[0];
      const end = (lunar[0] + EARTH * .55) / -axis[0];
      const joins = [0, surfaceJoin, end];
      cone(cones[0], lunar, axis, joins.map(d => [d, MOON + d * outer]));
      cone(cones[1], lunar, axis, [0, ...[surfaceJoin].filter(d => d < tip), Math.min(tip, end)].map(d => [d, Math.max(0, MOON - d * inner)]));
      cones[2].visible = tip < end;
      if (tip < end) cone(cones[2], lunar, axis, [tip, ...[surfaceJoin].filter(d => d > tip), end].map(d => [d, Math.max(0, d * inner - MOON)]));
      const {position, color} = footprint.geometry.attributes;
      let i = 0;
      for (const point of fineFootprint) {
        // Most of the hemisphere lies safely outside the lunar shadow.
        if (Math.hypot(point[1] - lunar[1], point[2] - lunar[2]) > 4100) continue;
        const {kind, covered} = eclipseAt(point, lunar);
        if (kind === 'none') continue;
        position.setXYZ(i, ...toWorld(point, lunar[0]).map(v => v * 1.009));
        color.setXYZ(i++, ...(kind === 'total' ? [.05, .10, .18] : kind === 'annular' ? [1, .57, .24] : [.11+.14*(1-covered), .13+.16*(1-covered), .18+.19*(1-covered)]));
      }
      // For very narrow central zones, sample along the axis as well as the grid.
      const projectedY = lunar[1] + axis[1] * surfaceJoin;
      const projectedZ = lunar[2] + axis[2] * surfaceJoin;
      for (let dy = -850; dy <= 850; dy += 80) {
        for (let dz = -850; dz <= 850; dz += 80) {
          const y = projectedY + dy, z = projectedZ + dz;
          const x = Math.sqrt(EARTH ** 2 - y ** 2 - z ** 2);
          if (!Number.isFinite(x)) continue;
          const {kind} = eclipseAt([x, y, z], lunar);
          if (kind !== 'total' && kind !== 'annular') continue;
          position.setXYZ(i, ...toWorld([x, y, z], lunar[0]).map(v => v * 1.012));
          color.setXYZ(i++, ...(kind === 'total' ? [.025, .06, .11] : [1, .65, .25]));
        }
      }
      position.needsUpdate = color.needsUpdate = true;
      footprint.geometry.setDrawRange(0, i);
    }
    draw();
  }
  function dispose(){
    view.canvas.removeEventListener('webglcontextlost',lost);
    surfaces.dispose();
    // The surface library owns the shared textures.
    earth.material.map=moonSurface.material.map=null;
    view.dispose();
  }
  function lost(){
    dispose();
    onLoss?.();
  }
  view.canvas.addEventListener('webglcontextlost',lost);
  return {update, zoom: view.changeZoom, reset: view.reset, dispose};
}
