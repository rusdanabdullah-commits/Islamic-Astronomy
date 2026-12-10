import {createPhenomenaScene} from './scene.mjs';

export function mountModelView(stage, onLoss) {
  let labels=[];
  const annotations=document.createElement('div');
  annotations.className='phen-scene-labels';
  annotations.setAttribute('aria-hidden','true');
  const engine = createPhenomenaScene(stage, {center:[0,.3,0], radius:11, portraitScale:12, pinch:true,
    onRender(camera){
      for(const [point,label] of labels){
        const mark=point.clone().project(camera);
        label.hidden=Math.abs(mark.x)>.94||Math.abs(mark.y)>.9||Math.abs(mark.z)>1;
        label.style.left=((1+mark.x)*50)+'%';
        label.style.top=((1-mark.y)*50)+'%';
      }
    },
  });
  const {T, scene, lighting, canvas} = engine;
  stage.append(annotations);
  const root = new T.Group();
  scene.add(root);
  const globe = new T.SphereGeometry(1, 56, 32);
  const textures = new Map();
  const loader = new T.TextureLoader();
  const mapUrl = key => new URL(key === 'earth' ? './assets/earth.webp' : '../moon-lroc-2k.webp', import.meta.url).href;
  let objects = [];
  let current;
  let disposed = false;

  function surface(key) {
    if (key!=='earth' && key!=='moon') return null;
    if (!textures.has(key)) {
      textures.set(key, null);
      loader.load(mapUrl(key), map => {
        if (disposed) {map.dispose();return;}
        map.colorSpace = T.SRGBColorSpace;
        textures.set(key,map);
        if (current) render(current);
      });
    }
    return textures.get(key);
  }

  function clear() {
    for (const item of objects) {
      root.remove(item);
      item.material.dispose();
      if (item.geometry !== globe) item.geometry.dispose();
    }
    objects = [];
  }

  function render(model) {
    if(current?.front!==model.front) engine.orient(model.front?{yaw:0,pitch:0}:{yaw:-.22,pitch:.48});
    current = model;
    if(model.marks.length!==labels.length || model.marks.some((mark,index)=>mark[1]!==labels[index][1].textContent)){
      annotations.replaceChildren();
      labels=model.marks.map(([point,text])=>{
        const label=document.createElement('span');
        label.textContent=text;
        annotations.append(label);
        return [new T.Vector3(...point),label];
      });
    }else model.marks.forEach(([point],index)=>labels[index][0].set(...point));
    clear();
    if (model.light?.some(value => value !== 0)) lighting.position.set(...model.light).normalize().multiplyScalar(10);
    else lighting.position.set(3,4,8);
    for (const spec of model.spheres) {
      const map = surface(spec.texture);
      const Material = spec.unlit ? T.MeshBasicMaterial : T.MeshStandardMaterial;
      const material = new Material({color:map ? 0xffffff : spec.c, map});
      const ball = new T.Mesh(globe,material);
      ball.position.set(...spec.p);
      ball.rotation.y=spec.rotation || 0;
      ball.scale.set(spec.r,spec.r,spec.r*(spec.depth??1));
      objects.push(ball);
      root.add(ball);
    }
    for (const line of model.lines) {
      if (line.points.length < 2) continue;
      const geometry = new T.BufferGeometry().setFromPoints(line.points.map(point=>new T.Vector3(...point)));
      const stroke = new T.Line(geometry,new T.LineBasicMaterial({color:line.c,transparent:line.alpha<1,opacity:line.alpha}));
      objects.push(stroke);
      root.add(stroke);
    }
    for(const layer of model.particles || []){
      const geometry=new T.BufferGeometry().setFromPoints(layer.points.map(point=>new T.Vector3(...point)));
      const material=new T.PointsMaterial({color:layer.color,size:layer.size,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});
      const particles=new T.Points(geometry,material);
      objects.push(particles);root.add(particles);
    }
    engine.draw();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener('webglcontextlost',lost);
    clear();
    globe.dispose();
    for (const map of textures.values()) map?.dispose();
    engine.dispose();
    annotations.remove();
  }

  function lost() {
    dispose();
    onLoss();
  }

  canvas.addEventListener('webglcontextlost',lost);
  return {render,dispose,changeZoom:engine.changeZoom,reset:engine.reset};
}
