import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from './orbit-controls.js';
import {bodies, landmarks, AU_KM} from './catalog.js';
import {relativePosition, visualPosition, spinAngle} from './ephemeris.js';
import {solarMaterial, solarEffects, atmosphereMaterial, roughnessByBody, addRingShadows, animateJupiter, shadeEarth} from './cinematic.js';

const DEG = Math.PI / 180;
const ZERO = new T.Vector3();
const staging = {
  Sun:[-5.15,0,0,1.62],Mercury:[-3.05,-.04,.14,.12],Venus:[-2.35,.05,0,.20],
  Earth:[-1.54,.10,.08,.23],Mars:[-.76,-.03,.14,.15],Jupiter:[.58,.03,-.04,.52],
  Saturn:[2.13,.01,-.17,.43],Uranus:[3.54,.09,-.17,.26],Neptune:[4.54,.08,-.24,.25],
  Pluto:[5.28,.15,-.35,.075],Halley:[1.5,-3.35,-2.2,.035]
};
const DETAIL_MAPS={Mercury:'mercury-detail',Earth:'earth-detail',Mars:'mars-detail',Jupiter:'jupiter-detail',Saturn:'saturn-detail'};
const textureURL = key => key === 'moon' ? '../moon-lroc.webp' : `textures/${key}.webp`;
const liteBodies = new Set(['Sun','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Moon']);
const vector = values => new T.Vector3(...values);
const displayRadius = (body, real) => real
  ? (body.radius ?? 5.5) / AU_KM
  : body.id === 'Sun' ? .26 : body.parent ? .011 : body.id === 'Halley' ? .015 : .028 + .066 * Math.sqrt(body.radius / 69911);

export function createUniverse(viewport, overlay, {onPick, onFly, onLandmark, onArrival, onScale}) {
  const scene = new T.Scene();
  scene.background = new T.Color('#030508');
  const camera = new T.PerspectiveCamera(47, 1, 1e-7, 160);
  const renderer = new T.WebGLRenderer({antialias:true, logarithmicDepthBuffer:true});
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.91;
  const gl=renderer.getContext();
  const rendererInfo=gl.getExtension('WEBGL_debug_renderer_info');
  const software=!!rendererInfo&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL));
  renderer.domElement.setAttribute('aria-label','แบบจำลองระบบสุริยะสามมิติ');
  renderer.domElement.tabIndex = 0;
  viewport.prepend(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .13;
  controls.maxDistance = 85;
  controls.listenToKeyEvents(renderer.domElement);
  const world = new T.Group();
  scene.add(world);
  const sun = new T.PointLight(0xffefd5, 3.65, 0, 0);
  const ambient = new T.AmbientLight(0x8fa9d8,.045);
  world.add(sun);
  scene.add(ambient);
  const grid = new T.GridHelper(115, 30, 0x536078, 0x242f40);
  world.add(grid);

  let seed = 8061;
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const stars = new T.BufferGeometry();
  const points = [];
  for (let i=0; i<2500; i++) {
    const y = random()*2-1, a = random()*2*Math.PI, ring = Math.sqrt(1-y*y);
    points.push(Math.cos(a)*ring*110,y*110,Math.sin(a)*ring*110);
  }
  stars.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const sky = new T.Points(stars,new T.PointsMaterial({color:0x9db7d5,size:1.15,sizeAttenuation:false,transparent:true,opacity:.62}));
  scene.add(sky);
  const sphereLow = new T.SphereGeometry(1,24,16);
  const sphereHigh = new T.SphereGeometry(1,64,40);
  const moonHigh = new T.SphereGeometry(1,128,72);
  const atmosphereGeometry = new T.SphereGeometry(1.038,40,24);
  const loader = new T.TextureLoader();
  const skyMaterial=new T.MeshBasicMaterial({color:0x48464d,side:T.BackSide,depthWrite:false,toneMapped:false});
  const panorama=new T.Mesh(new T.SphereGeometry(95,40,24),skyMaterial);
  panorama.rotation.set(.32,2.35,-.37);
  panorama.renderOrder=-10;
  panorama.frustumCulled=false;
  panorama.visible=false;
  scene.add(panorama);
  let skyMap, skyTier;
  function loadSky(quality) {
    const tier=quality==='Low'?'milky-way-lite':'milky-way';
    if(tier===skyTier) return;
    skyTier=tier;
    loader.load(`textures/${tier}.webp`,map=>{
    if(tier!==skyTier){map.dispose();return;}
    skyMap?.dispose();
    skyMap=map;
    map.colorSpace=T.SRGBColorSpace;
    skyMaterial.map=map;
    skyMaterial.needsUpdate=true;
    panorama.visible=settings.stars;
    sky.visible=false;
    });
  }
  const {corona,arcs}=solarEffects();
  world.add(corona,arcs);
  const ringMap = loader.load('textures/saturn_ring_alpha.webp');
  ringMap.colorSpace = T.SRGBColorSpace;
  const entities = new Map();
  const textures = new Map();
  const nightMap={value:new T.DataTexture(new Uint8Array([0,0,0,255]),1,1)};
  nightMap.value.needsUpdate=true;
  const jupiterClock={value:0};
  const cloudMaterial=new T.MeshStandardMaterial({color:0xc7dbec,transparent:true,depthWrite:false,
    roughness:1,opacity:.71});
  const clouds=new T.Mesh(atmosphereGeometry,cloudMaterial);
  clouds.visible=false;
  let earthLayersRequested=false;
  const markerLayer = document.createElement('div');
  markerLayer.className = 'world-markers';
  overlay.append(markerLayer);
  const coordinates = document.createElement('div');
  coordinates.className = 'world-coordinate';
  markerLayer.append(coordinates);

  let settings = {};
  let infoOpen = false;
  let focus = 'Sun', mode = 'free', level = 'solar', real = false, tour, tracking;
  const origin = new T.Vector3();
  const originOffset = new T.Vector3();
  let lastOrbitDay;
  let lastTime = NaN;
  let presentation = true, hovered, picked;
  let measuredFrames=0, elapsedFrames=0, stamp=0, adaptive=software?.68:1, appliedRatio=0;
  const viewQuaternion = new T.Quaternion();
  const targetQuaternion = new T.Quaternion();
  const cameraMatrix = new T.Matrix4();
  const shadowStrength={value:.68};
  let dragStart;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function radiusFor(body) {
    return presentation&&!real ? staging[body.id]?.[3] ?? .032 : displayRadius(body,real);
  }

  for (const body of bodies) {
    const carrier = new T.Group();
    const pole = new T.Group();
    const globe = new T.Mesh(sphereHigh, body.id==='Sun'
      ? solarMaterial()
      : new T.MeshStandardMaterial({color:body.color,roughness:roughnessByBody[body.id]??.94}));
    globe.userData.body = body.id;
    pole.rotation.z = body.tilt * DEG || 0;
    pole.add(globe);
    carrier.add(pole);
    world.add(carrier);
    const caption = document.createElement('button');
    caption.type = 'button';
    caption.className = 'world-label';
    caption.textContent = body.thai;
    caption.hidden=true;
    caption.addEventListener('click',()=>onPick(body.id));
    caption.addEventListener('dblclick',()=>onFly(body.id));
    markerLayer.append(caption);
    const orbit = new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x687c9e,transparent:true,opacity:0}));
    world.add(orbit);
    const axis = new T.ArrowHelper(new T.Vector3(0,1,0), ZERO, 1.65, 0x94c6f4, .22, .15);
    pole.add(axis);

    let atmosphere, ring;
    const sunInPole={value:new T.Vector3(1,0,0)}, sunInGlobe={value:new T.Vector3(1,0,0)};
    if(body.id==='Earth'){
      shadeEarth(globe.material,{night:nightMap,sunDir:sunInGlobe});
      pole.add(clouds);
    }
    if(body.id==='Jupiter') animateJupiter(globe.material,jupiterClock);
    if (body.atmosphere) {
      atmosphere = new T.Mesh(atmosphereGeometry,atmosphereMaterial(body.atmosphere,body.id==='Earth'?.62:.39));
      pole.add(atmosphere);
    }
    if (body.ring) {
      const [inner,outer] = body.ring;
      const geometry = new T.RingGeometry(inner,outer,96,1);
      const pos = geometry.attributes.position, uv = geometry.attributes.uv;
      for (let i=0;i<pos.count;i++) uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-inner)/(outer-inner),.5);
      ring = new T.Mesh(geometry,new T.MeshStandardMaterial({
        color:body.id==='Saturn'?0xf4e0bb:0xaaa89f,map:body.id==='Saturn'?ringMap:null,
        transparent:true,opacity:body.id==='Saturn'?.83:.13,side:T.DoubleSide,depthWrite:false
      }));
      ring.rotation.x=-Math.PI/2;
      pole.add(ring);
      if (body.id==='Saturn') {
        addRingShadows(ring.material,{ring:body.ring,sunDir:sunInPole,strength:shadowStrength});
        addRingShadows(globe.material,{ring:body.ring,globe:true,sunDir:sunInGlobe,strength:shadowStrength});
      }
    }
    const features = (landmarks[body.id] ?? []).map((entry,index)=>{
      const [name,lat,lon] = entry;
      const point = new T.Object3D();
      point.position.set(Math.cos(lat*DEG)*Math.cos(lon*DEG),Math.sin(lat*DEG),-Math.cos(lat*DEG)*Math.sin(lon*DEG));
      globe.add(point);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'world-label landmark-label';
      button.textContent = name;
      button.addEventListener('click',()=>onLandmark(body.id,index));
      markerLayer.append(button);
      return {point,button};
    });
    entities.set(body.id,{body,carrier,pole,globe,caption,orbit,axis,atmosphere,ring,features,sunInPole,sunInGlobe,position:new T.Vector3()});
  }

  const belts = [[2.1,3.3,460],[30,50,580]].map(([inner,outer,count])=>{
    const mesh = new T.InstancedMesh(new T.TetrahedronGeometry(.006),new T.MeshBasicMaterial({color:0x68768a,transparent:true,opacity:.58}),count);
    const raw = [];
    for(let i=0;i<count;i++) {
      const radius = inner+(outer-inner)*random(), angle=random()*2*Math.PI;
      raw.push([Math.cos(angle)*radius,(random()-.5)*radius*.075,Math.sin(angle)*radius]);
    }
    world.add(mesh);
    return {mesh,raw};
  });

  function loadEarthLayers() {
    if(earthLayersRequested) return;
    earthLayersRequested=true;
    textures.set('earth-clouds',loader.load('textures/earth-clouds.webp',texture=>{
      cloudMaterial.alphaMap=texture;
      cloudMaterial.needsUpdate=true;
    }));
    textures.set('earth-night',loader.load('textures/earth-night.webp',texture=>{
      texture.colorSpace=T.SRGBColorSpace;
      nightMap.value.dispose();
      nightMap.value=texture;
    }));
  }

  function showLunarRelief(entity) {
    if (textures.has('moon-elevation')) return;
    textures.set('moon-elevation',loader.load('../moon-lola.jpg',texture=>{
      entity.globe.material.bumpMap=texture;
      entity.globe.material.bumpScale=.017;
      entity.globe.material.needsUpdate=true;
    }));
  }

  function loadTexture(entity, apparent=0) {
    const {body,globe}=entity;
    if (!body.texture) return;
    const high=['High','Ultra'].includes(settings.quality);
    const base=body.id==='Venus'?'venus-clouds':body.texture;
    const close=high&&apparent>125&&renderer.capabilities.maxTextureSize>=4096;
    const ultra=body.id==='Earth'&&close&&settings.quality==='Ultra'&&apparent>360&&
      renderer.capabilities.maxTextureSize>=8192&&(navigator.deviceMemory??4)>=8;
    const key=ultra?'earth-ultra':close&&DETAIL_MAPS[body.id] ? DETAIL_MAPS[body.id]
      : settings.quality==='Low'&&liteBodies.has(body.id) ? 'lite/'+base : base;
    if(body.id==='Earth'&&apparent>22&&settings.quality!=='Low') loadEarthLayers();
    if(body.id==='Moon'&&apparent>64&&settings.quality!=='Low') showLunarRelief(entity);
    if(entity.mapRequest===key) return;
    entity.mapRequest=key;
    loader.load(textureURL(key),texture=>{
      if(entity.mapRequest!==key){texture.dispose();return;}
      texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=Math.min(high?12:4,renderer.capabilities.getMaxAnisotropy());
      const previous=textures.get(body.id);
      if (body.id==='Sun') globe.material.uniforms.solarMap.value=texture;
      else {
        globe.material.map=texture;
        globe.material.color.set(0xffffff);
        globe.material.needsUpdate=true;
      }
      textures.set(body.id,texture);
      previous?.dispose();
    },undefined,()=>{ if(!textures.has(body.id)) entity.mapRequest=key; });
  }

  function updateOrbits(date) {
    for (const {body,orbit} of entities.values()) {
      if (!body.period) continue;
      const samples = body.id==='Halley'?192:100;
      const epoch = date.getTime();
      const path = Array.from({length:samples+1},(_,i)=>vector(visualPosition(
        relativePosition(body.id,new Date(epoch+body.period*86400000*i/samples)),real,body.parent
      )));
      orbit.geometry.dispose();
      orbit.geometry=new T.BufferGeometry().setFromPoints(path);
    }
  }

  function updatePositions(time) {
    if (time===lastTime) return;
    lastTime=time;
    const date = new Date(time);
    for (const {body,position,globe} of entities.values()) {
      position.set(...visualPosition(relativePosition(body.id,date),real,body.parent));
      if (presentation&&!real&&staging[body.id]) position.set(...staging[body.id].slice(0,3));
      if (body.parent) position.add(entities.get(body.parent).position);
      if (presentation&&!real&&!staging[body.id]&&body.parent) {
        const parent=entities.get(body.parent).position;
        position.sub(parent).multiplyScalar(3.8).add(parent);
      }
      globe.rotation.y = spinAngle(body,time);
    }
    const stamp = Math.floor(time/86400000);
    if (!presentation&&settings.orbits!=='hidden'&&(lastOrbitDay==null || Math.abs(stamp-lastOrbitDay)>30)) {
      updateOrbits(date);
      lastOrbitDay=stamp;
    }
  }

  function applyScale(useReal) {
    real=useReal;
    lastTime=NaN;
    lastOrbitDay=null;
    for (const [id,entity] of entities) {
      const rad=radiusFor(entity.body);
      entity.globe.scale.setScalar(rad);
      entity.axis.scale.setScalar(rad);
      entity.atmosphere?.scale.setScalar(rad);
      entity.ring?.scale.setScalar(rad);
      entity.caption.title=id;
    }
    const matrix=new T.Matrix4();
    for (const {mesh,raw} of belts) {
      raw.forEach((pos,i)=>{
        matrix.makeTranslation(...visualPosition(pos,real,false));
        mesh.setMatrixAt(i,matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  }

  function setOptions(next) {
    settings=next;
    const ratio={Low:1,Medium:1.35,High:1.8,Ultra:2.5}[next.quality];
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,ratio)*adaptive);
    appliedRatio=renderer.getPixelRatio();
    renderer.setSize(viewport.clientWidth,viewport.clientHeight,false);
    if(next.stars) loadSky(next.quality);
    grid.visible=next.grid;
    panorama.visible=next.stars&&!!skyMaterial.map;
    sky.visible=next.stars&&!skyMaterial.map;
    ambient.intensity=next.shadows ? .045 : .34;
    sun.intensity=next.glow?3.65:3.05;
    shadowStrength.value=next.shadows?.68:0;
    lastTime=NaN;
    lastOrbitDay=null;
    for (const {globe,orbit,axis,atmosphere,body} of entities.values()) {
      globe.geometry=next.quality==='Low'?sphereLow:body.id==='Moon'&&level==='surface'?moonHigh:sphereHigh;
      if (body.id==='Sun') globe.material.uniforms.detail.value=next.quality==='Low'?0:1;
      orbit.visible=false;
      axis.visible=next.axes;
      if (atmosphere) atmosphere.visible=next.air;
    }
  }

  function flyTo(id, detail = false) {
    const item=entities.get(id);
    if (!item) return;
    focus=id;
    level=detail?'surface':'solar';
    coordinates.textContent='';
    if (detail) item.globe.geometry=settings.quality==='Low'?sphereLow:id==='Moon'?moonHigh:sphereHigh;
    const radius=radiusFor(item.body);
    const incoming=camera.position.clone().sub(controls.target).normalize();
    const solar=entities.get('Sun').position.clone().sub(item.position).normalize();
    const facing=incoming.multiplyScalar(.46).addScaledVector(solar,.91);
    facing.y+=.31;
    const offset=facing.normalize().multiplyScalar(radius*(detail?2.8:5.4));
    if (!offset.lengthSq()) offset.set(0,radius*2,radius*5);
    tour={id,offset,start:performance.now(),camera:camera.position.clone(),target:controls.target.clone(),orientation:camera.quaternion.clone()};
    controls.minDistance=radius*1.16;
    loadTexture(item);
  }

  function cameraMode(next) {
    mode=next;
    tracking=null;
    if (next!=='free') flyTo(focus,level==='surface');
    if (next==='free') controls.minDistance=1e-7;
  }

  function reset() {
    tour=tracking=null;
    origin.set(0,0,0);
    focus='Sun';
    mode='free';
    level='solar';
    const d=real?48:14;
    if (presentation&&!real) {
      const aspect=Math.max(.4,viewport.clientWidth/Math.max(1,viewport.clientHeight));
      const range=Math.max(9.35,7.12/(aspect*Math.tan(camera.fov*DEG/2)));
      camera.position.set(1.2,range*.24,range);
    } else camera.position.set(d*.76,d*.53,d);
    controls.target.set(0,0,0);
    controls.minDistance=1e-7;
    controls.update();
  }

  function frame(time) {
    const now=performance.now();
    if(stamp&&now-stamp<250){elapsedFrames+=now-stamp;measuredFrames++;}
    stamp=now;
    if(measuredFrames>=19){
      const average=elapsedFrames/measuredFrames;
      const next=average>39?Math.max(.56,adaptive-.09):average<19?Math.min(software?.8:1,adaptive+.06):adaptive;
      measuredFrames=elapsedFrames=0;
      if(next!==adaptive){
        renderer.setPixelRatio(appliedRatio*next/adaptive);
        appliedRatio=renderer.getPixelRatio();
        adaptive=next;
        renderer.setSize(viewport.clientWidth,viewport.clientHeight,false);
      }
    }
    updatePositions(time);
    originOffset.copy(origin);
    if (tour) {
      const {id,offset,start,camera:fromCamera,target:fromTarget,orientation}=tour;
      const end=entities.get(id).position.clone().sub(origin);
      const p=reducedMotion?1:Math.min(1,(now-start)/1250);
      const easing=p*p*p*(10+p*(-15+6*p));
      const destination=end.clone().add(offset);
      const bend=Math.min(destination.distanceTo(fromCamera)*.16,4);
      camera.position.copy(fromCamera).lerp(destination,easing);
      camera.position.y+=bend*Math.sin(Math.PI*easing);
      controls.target.copy(fromTarget).lerp(end,easing);
      if(p===1){
        tracking=mode==='follow'?id:null;
        origin.copy(entities.get(id).position);
        const delta=originOffset.sub(origin);
        camera.position.add(delta);
        controls.target.add(delta);
        tour=null;
        onArrival();
      }
    } else if (tracking) {
      origin.copy(entities.get(tracking).position);
    }
    grid.position.copy(origin).negate();
    sun.position.copy(entities.get('Sun').position).sub(origin);
    const solarRadius=radiusFor(entities.get('Sun').body);
    for(const effect of [corona,arcs]){
      effect.position.copy(sun.position);
      effect.scale.setScalar(solarRadius);
      effect.visible=settings.glow&&(effect===corona||['High','Ultra'].includes(settings.quality));
    }
    corona.material.uniforms.clock.value=reducedMotion?0:now*.001;
    corona.material.uniforms.strength.value=settings.quality==='Low'?.59:1;
    arcs.rotation.y=reducedMotion?0:now*.000035;
    jupiterClock.value=reducedMotion?0:now*.001;
    clouds.rotation.y=entities.get('Earth').globe.rotation.y+(reducedMotion?0:now*.000018);
    clouds.scale.setScalar(radiusFor(entities.get('Earth').body)*.9776);
    entities.get('Sun').globe.material.uniforms.clock.value=reducedMotion?0:now*.001;
    renderer.toneMappingExposure=.91+(Math.min(1,camera.position.distanceTo(sun.position)/12)*.13);
    for (const {mesh} of belts) {mesh.visible=!presentation;mesh.position.copy(sun.position);}
    for (const entity of entities.values()) {
      const {carrier,orbit,body,position}=entity;
      carrier.position.copy(position).sub(origin);
      const gap=camera.position.clone().sub(carrier.position);
      const minimum=radiusFor(body)*1.075;
      if(gap.lengthSq()<minimum*minimum) {
        if(gap.lengthSq()<1e-18) gap.set(0,0,1);
        camera.position.copy(carrier.position).add(gap.setLength(minimum));
      }
      orbit.position.copy(body.parent?entities.get(body.parent).position:ZERO).sub(origin);
      const show=!presentation&&body.period&&(settings.orbits==='subtle'||settings.orbits==='scientific'||settings.orbits==='selected'&&body.id===picked);
      const rangeFade=T.MathUtils.clamp(camera.position.distanceTo(carrier.position)/(radiusFor(body)*16),.08,1);
      const opacity=(show?settings.orbits==='scientific'?.52:.25:0)*rangeFade;
      orbit.material.opacity=T.MathUtils.lerp(orbit.material.opacity,opacity,.15);
      orbit.visible=orbit.material.opacity>.009;
      orbit.material.color.set(settings.orbits==='scientific'?0x95a9c2:0x67829c);
    }
    const distance=camera.position.distanceTo(controls.target);
    const minNear = Math.max(1e-9, distance*.00001);
    if (Math.abs(camera.near-minNear)>minNear*.05) {
      camera.near=minNear;
      camera.updateProjectionMatrix();
    }
    controls.zoomSpeed=T.MathUtils.clamp(.55+Math.log10(1+distance)*.52,.55,1.25);
    controls.update();
    if(tour) {
      const p=Math.min(1,(now-tour.start)/1250);
      cameraMatrix.lookAt(camera.position,controls.target,camera.up);
      targetQuaternion.setFromRotationMatrix(cameraMatrix);
      viewQuaternion.copy(tour.orientation).slerp(targetQuaternion,p*p*(3-2*p));
      camera.quaternion.copy(viewQuaternion);
    }
    corona.quaternion.copy(camera.quaternion);
    panorama.position.copy(camera.position);
    for(const entity of entities.values()){
      const solar = sun.position.clone().sub(entity.carrier.position).normalize();
      const inverse=entity.pole.quaternion.clone().invert();
      entity.sunInPole.value.copy(solar).applyQuaternion(inverse);
      entity.sunInGlobe.value.copy(entity.sunInPole.value).applyQuaternion(entity.globe.quaternion.clone().invert());
      if(entity.atmosphere) entity.atmosphere.material.uniforms.sunDir.value.copy(solar).applyQuaternion(camera.quaternion.clone().invert());
    }
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const width=viewport.clientWidth,height=viewport.clientHeight;
    onScale(real&&height?2*distance*Math.tan(camera.fov*DEG/2)*56/height*AU_KM:null);
    const labelBoxes = [];
    const first=entities.get(focus);
    for (const entity of [first,...entities.values()].filter((item,i)=>i===0||item!==first)) {
      const {caption,carrier,features,body}=entity;
      const radius=radiusFor(body);
      const apparent=radius*height/Math.max(1e-9,camera.position.distanceTo(carrier.position));
      if (apparent>1.1) loadTexture(entity,apparent);
      const fine=['High','Ultra'].includes(settings.quality)&&apparent>100;
      entity.globe.geometry=fine?moonHigh:settings.quality==='Low'||apparent<20?sphereLow:sphereHigh;
      if (body.id==='Earth') clouds.visible=settings.air&&settings.quality!=='Low'&&apparent>21&&!!cloudMaterial.alphaMap;
      if (entity.ring && body.id!=='Saturn') entity.ring.visible=apparent>24;
      projectLabel(caption,carrier.position,!settings.immersive&&(settings.labels||body.id===hovered||body.id===picked)&&(level==='solar'||body.id===focus)&&(!body.parent||apparent>.9||body.id===picked),Math.min(75,apparent*1.1),true);
      for (const {point,button} of features) {
        const position=point.getWorldPosition(new T.Vector3());
        const visible=position.clone().sub(carrier.position).dot(camera.position.clone().sub(position))>0;
        projectLabel(button,position,!settings.immersive&&level==='surface'&&body.id===focus&&visible,0);
      }
    }
    renderer.render(scene,camera);

    function projectLabel(label, position, show, offset, avoidOverlap = false) {
      if (show) {
        const p=position.clone().project(camera);
        show=p.z>-1&&p.z<1&&Math.abs(p.x)<.97&&Math.abs(p.y)<.9;
        if (show && avoidOverlap) {
          const x=(p.x+1)*width/2, y=(1-p.y)*height/2-offset;
          const r=label.textContent.length*3.7+8;
          show=!labelBoxes.some(box=>Math.abs(box.x-x)<box.r+r&&Math.abs(box.y-y)<21);
          if(show) labelBoxes.push({x,y,r});
        }
        if (show) label.style.transform=`translate(${(p.x+1)*width/2}px,${(1-p.y)*height/2-offset}px) translate(-50%,-100%)`;
      }
      label.hidden=!show;
    }
  }

  function cancel() { if (tour) {tour=null;onArrival(true);} }
  function surfaceCoordinates(hit) {
    const local=hit.object.worldToLocal(hit.point.clone()).normalize();
    return [Math.asin(local.y)/DEG,-Math.atan2(local.z,local.x)/DEG];
  }
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',event=>{dragStart=[event.clientX,event.clientY];cancel();});
  const ray=new T.Raycaster();
  function pick(event) {
    const {left,top,width,height}=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((event.clientX-left)/width*2-1,1-(event.clientY-top)/height*2),camera);
    return ray.intersectObjects([...entities.values()].map(entity=>entity.globe),false)[0];
  }
  canvas.addEventListener('pointermove',event=>{
    if(event.buttons) return;
    hovered=pick(event)?.object.userData.body;
  });
  canvas.addEventListener('pointerleave',()=>{hovered=undefined;});
  canvas.addEventListener('pointerup',event=>{
    if(!dragStart||Math.hypot(event.clientX-dragStart[0],event.clientY-dragStart[1])>6) return;
    const hit=pick(event);
    if (!hit) return;
    const id=hit.object.userData.body;
    onPick(id);
    if(level==='surface'&&landmarks[id]) {
      const [lat,lon]=surfaceCoordinates(hit);
      coordinates.textContent=`ละติจูด ${lat.toFixed(2)}° · ลองจิจูด ${lon.toFixed(2)}°`;
    }
  });
  canvas.addEventListener('dblclick',event=>{
    const hit=pick(event);
    if(hit) onFly(hit.object.userData.body);
  });
  function resizeViewport(){
    if(!viewport.clientWidth||!viewport.clientHeight)return;
    camera.aspect=viewport.clientWidth/viewport.clientHeight;
    if(infoOpen&&viewport.clientWidth<=840) {
      camera.setViewOffset(viewport.clientWidth,viewport.clientHeight,0,Math.round(viewport.clientHeight*.15),viewport.clientWidth,viewport.clientHeight);
    } else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    renderer.setSize(viewport.clientWidth,viewport.clientHeight,false);
  }
  const resize=new ResizeObserver(resizeViewport);
  resize.observe(viewport);

  return {setOptions,applyScale,reset,frame,flyTo,cameraMode,cancel,software,
    setComposition(value){presentation=value;applyScale(real);reset();},
    layout(open){infoOpen=open;resizeViewport();},select:id=>{focus=picked=id;loadTexture(entities.get(id));},
    dispose(){
      resize.disconnect();
      controls.dispose();
      scene.traverse(object=>{
        object.geometry?.dispose();
        object.material?.dispose();
      });
      ringMap.dispose();
      skyMap?.dispose();
      nightMap.value.dispose();
      textures.forEach(texture=>texture.dispose());
      renderer.dispose();
    }
  };
}
