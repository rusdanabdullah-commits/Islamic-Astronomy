import * as T from '../vendor/three.module.min.js';
import {OrbitControls} from './orbit-controls.js';
import {bodies, landmarks, AU_KM} from './catalog.js';
import {relativePosition, visualPosition, spinAngle} from './ephemeris.js';

const DEG = Math.PI / 180;
const ZERO = new T.Vector3();
const textureURL = key => key === 'moon' ? '../moon-lroc.webp' : `textures/${key}.webp`;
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
  const sun = new T.PointLight(0xfff1d9, 4.4, 0, 0);
  const ambient = new T.AmbientLight(0x99b8ef,.11);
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
  const ringMap = loader.load('textures/saturn_ring_alpha.webp');
  ringMap.colorSpace = T.SRGBColorSpace;
  const entities = new Map();
  const textures = new Map();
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
  let dragStart;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const body of bodies) {
    const carrier = new T.Group();
    const pole = new T.Group();
    const globe = new T.Mesh(sphereHigh, body.id==='Sun'
      ? new T.MeshBasicMaterial({color:body.color})
      : new T.MeshStandardMaterial({color:body.color,roughness:1}));
    globe.userData.body = body.id;
    pole.rotation.z = body.tilt * DEG || 0;
    pole.add(globe);
    carrier.add(pole);
    world.add(carrier);
    const caption = document.createElement('button');
    caption.type = 'button';
    caption.className = 'world-label';
    caption.textContent = body.thai;
    caption.addEventListener('click',()=>onPick(body.id));
    caption.addEventListener('dblclick',()=>onFly(body.id));
    markerLayer.append(caption);
    const orbit = new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x687c9e,transparent:true,opacity:.42}));
    world.add(orbit);
    const axis = new T.ArrowHelper(new T.Vector3(0,1,0), ZERO, 1.65, 0x94c6f4, .22, .15);
    pole.add(axis);

    let atmosphere, ring;
    if (body.atmosphere) {
      atmosphere = new T.Mesh(atmosphereGeometry,new T.ShaderMaterial({
        uniforms:{tint:{value:new T.Color(body.atmosphere)}},
        vertexShader:`varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
        fragmentShader:`uniform vec3 tint; varying vec3 n; varying vec3 v; void main(){float edge=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(tint,edge*.34);}`,
        transparent:true,depthWrite:false
      }));
      pole.add(atmosphere);
    }
    if (body.ring) {
      const [inner,outer] = body.ring;
      const geometry = new T.RingGeometry(inner,outer,96,1);
      const pos = geometry.attributes.position, uv = geometry.attributes.uv;
      for (let i=0;i<pos.count;i++) uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-inner)/(outer-inner),.5);
      ring = new T.Mesh(geometry,new T.MeshStandardMaterial({
        color:body.id==='Saturn'?0xf4e0bb:0xaaa89f,map:body.id==='Saturn'?ringMap:null,
        transparent:true,opacity:body.id==='Saturn'?.83:.28,side:T.DoubleSide,depthWrite:false
      }));
      ring.rotation.x=-Math.PI/2;
      pole.add(ring);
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
    entities.set(body.id,{body,carrier,pole,globe,caption,orbit,axis,atmosphere,ring,features,position:new T.Vector3()});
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

  function loadTexture(entity) {
    const key=entity.body.texture;
    if (!key || textures.has(key)) return;
    textures.set(key,loader.load(textureURL(key),texture=>{
      texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      entity.globe.material.map=texture;
      entity.globe.material.color.set(0xffffff);
      entity.globe.material.needsUpdate=true;
    }));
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
      if (body.parent) position.add(entities.get(body.parent).position);
      globe.rotation.y = spinAngle(body,time);
    }
    const stamp = Math.floor(time/86400000);
    if (lastOrbitDay==null || Math.abs(stamp-lastOrbitDay)>30) {
      updateOrbits(date);
      lastOrbitDay=stamp;
    }
  }

  function applyScale(useReal) {
    real=useReal;
    lastTime=NaN;
    lastOrbitDay=null;
    for (const [id,entity] of entities) {
      const rad=displayRadius(entity.body,real);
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
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,ratio));
    renderer.setSize(viewport.clientWidth,viewport.clientHeight,false);
    grid.visible=next.grid;
    sky.visible=next.stars;
    ambient.intensity=next.shadows ? .10 : .85;
    sun.intensity=next.glow?4.4:3.1;
    for (const {globe,orbit,axis,atmosphere,body} of entities.values()) {
      globe.geometry=next.quality==='Low'?sphereLow:body.id==='Moon'&&level==='surface'?moonHigh:sphereHigh;
      orbit.visible=next.orbits&&!!body.period;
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
    if (detail && id==='Moon' && !textures.has('moon-elevation')) {
      textures.set('moon-elevation',loader.load('../moon-lola.jpg',texture=>{
        item.globe.material.bumpMap=texture;
        item.globe.material.bumpScale=.023;
        item.globe.material.needsUpdate=true;
      }));
    }
    const radius=displayRadius(item.body,real);
    const offset=camera.position.clone().sub(controls.target).normalize().multiplyScalar(radius*(detail?2.8:7.6));
    if (!offset.lengthSq()) offset.set(0,radius*2,radius*5);
    tour={id,offset,start:performance.now(),camera:camera.position.clone(),target:controls.target.clone()};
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
    camera.position.set(d*.76,d*.53,d);
    controls.target.set(0,0,0);
    controls.minDistance=1e-7;
    controls.update();
  }

  function frame(time) {
    updatePositions(time);
    originOffset.copy(origin);
    if (tour) {
      const {id,offset,start,camera:fromCamera,target:fromTarget}=tour;
      const end=entities.get(id).position.clone().sub(origin);
      const p=reducedMotion?1:Math.min(1,(performance.now()-start)/880);
      const easing=p*p*(3-2*p);
      camera.position.copy(fromCamera).lerp(end.clone().add(offset),easing);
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
    sun.position.copy(origin).negate();
    for (const {mesh} of belts) mesh.position.copy(sun.position);
    for (const entity of entities.values()) {
      const {carrier,orbit,body,position}=entity;
      carrier.position.copy(position).sub(origin);
      orbit.position.copy(body.parent?entities.get(body.parent).position:ZERO).sub(origin);
    }
    const distance=camera.position.distanceTo(controls.target);
    const minNear = Math.max(1e-9, distance*.00001);
    if (Math.abs(camera.near-minNear)>minNear*.05) {
      camera.near=minNear;
      camera.updateProjectionMatrix();
    }
    controls.update();
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const width=viewport.clientWidth,height=viewport.clientHeight;
    onScale(real&&height?2*distance*Math.tan(camera.fov*DEG/2)*56/height*AU_KM:null);
    const labelBoxes = [];
    const first=entities.get(focus);
    for (const entity of [first,...entities.values()].filter((item,i)=>i===0||item!==first)) {
      const {caption,carrier,features,body}=entity;
      const radius=displayRadius(body,real);
      const apparent=radius*height/Math.max(1e-9,camera.position.distanceTo(carrier.position));
      if (apparent>2.2) loadTexture(entity);
      projectLabel(caption,carrier.position,settings.labels&&(level==='solar'||body.id===focus)&&(!body.parent||apparent>.9||body.id===focus),Math.min(75,apparent*1.1),true);
      for (const {point,button} of features) {
        const position=point.getWorldPosition(new T.Vector3());
        const visible=position.clone().sub(carrier.position).dot(camera.position.clone().sub(position))>0;
        projectLabel(button,position,level==='surface'&&body.id===focus&&visible,0);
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

  function cancel() { if (tour) {tour=null;onArrival();} }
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
  return {setOptions,applyScale,reset,frame,flyTo,cameraMode,cancel,layout(open){infoOpen=open;resizeViewport();},select:id=>{focus=id;loadTexture(entities.get(id));},
    dispose(){
      resize.disconnect();
      controls.dispose();
      scene.traverse(object=>{
        object.geometry?.dispose();
        object.material?.dispose();
      });
      ringMap.dispose();
      textures.forEach(texture=>texture.dispose());
      renderer.dispose();
    }
  };
}
