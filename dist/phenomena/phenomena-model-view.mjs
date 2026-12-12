import {createPhenomenaScene} from './scene.mjs';
import {discMaterial, atmosphereMaterial, sunMaterial} from './phenomena-shaders.mjs';
import {createSurfaceLibrary} from './surfaces.mjs';

// Textures are generated in scene coordinates, so shoreline detail stays attached to the beach.
function coastMaterial(T,patch){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{water:{value:patch.surface==='water'},shore:{value:patch.shore??0},hour:{value:patch.hour??0}},
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 p;uniform bool water;uniform float shore;uniform float hour;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float noise2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float grain=noise2(p.xz*72.),slow=noise2(p.xz*3.);
        vec3 sand=mix(vec3(.48,.32,.16),vec3(.81,.64,.40),.26+.30*grain+.44*slow);
        vec3 col=sand;
        if(water){
          float depth=max(0.,shore-p.x),wave=sin(19.*p.x+3.*sin(2.9*p.z+hour)+1.6*slow+hour*2.);
          col=mix(vec3(.22,.52,.45),vec3(.018,.17,.23),smoothstep(0.,3.4,depth));
          col+=vec3(.18,.27,.25)*smoothstep(.76,.99,wave)*(.12+.52*slow);
          float foam=1.-smoothstep(.012,.085,depth-.045*slow);
          col=mix(col,vec3(.83,.91,.84),foam);
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function mountModelView(stage, onLoss) {
  let labels=[];
  const retiredMaterials=[];
  const annotations=document.createElement('div');
  annotations.className='phen-scene-labels';
  annotations.setAttribute('aria-hidden','true');
  const leaders=document.createElementNS('http://www.w3.org/2000/svg','svg');
  leaders.setAttribute('focusable','false');
  leaders.classList.add('phen-label-leaders');
  annotations.append(leaders);
  const projectPoint=new Float32Array(2);
  const engine = createPhenomenaScene(stage, {center:[0,.3,0], radius:11, portraitScale:12, pinch:true, smooth:true,
    onRender(camera,width,height){
      for(const material of retiredMaterials.splice(0)) material.dispose();
      const boxes=[];
      for(const {point,label,leader,extent} of labels){
        const mark=point.clone().project(camera);
        const x=(1+mark.x)*width/2, y=(1-mark.y)*height/2;
        const center=Math.max(extent+4, Math.min(width-extent-4,x));
        const box=[center-extent,0,center+extent,0];
        const offscreen=x<0||x>width||y<0||y>height||Math.abs(mark.z)>1;
        let placed=false;
        if(!offscreen)for(const offset of [-32,17,-56,39]){
          box[1]=y+offset;box[3]=box[1]+19;
          if(box[1]<2||box[3]>height-2||boxes.some(b=>b[0]<box[2]&&b[2]>box[0]&&b[1]<box[3]&&b[3]>box[1]))continue;
          boxes.push(box);
          label.style.left=center+'px';
          label.style.top=box[1]+'px';
          projectPoint[0]=Math.max(box[0]+7,Math.min(box[2]-7,x));
          projectPoint[1]=offset<0?box[3]:box[1];
          leader.setAttribute('d',`M ${x.toFixed(1)} ${y.toFixed(1)} L ${projectPoint[0].toFixed(1)} ${projectPoint[1].toFixed(1)}`);
          placed=true;
          break;
        }
        label.hidden=!placed;
        leader.style.display=placed?'':'none';
      }
    },
  });
  const {T, scene, lighting, canvas} = engine;
  stage.append(annotations);
  const root = new T.Group();
  scene.add(root);
  const globe = new T.SphereGeometry(1, 88, 56);
  const quad = new T.PlaneGeometry(2,2);
  const ring = new T.RingGeometry(1.28,2.32,96);
  const ringUv=ring.getAttribute('uv'), ringPosition=ring.getAttribute('position');
  for(let i=0;i<ringUv.count;i++)ringUv.setXY(i,(Math.hypot(ringPosition.getX(i),ringPosition.getY(i))-1.28)/1.04,.5);
  let objects = [];
  let current, currentFrame;
  let disposed = false;
  const textures=createSurfaceLibrary(T,()=>{if(current)render(current,currentFrame);});

  function clear() {
    for (const item of objects) {
      root.remove(item);
      retiredMaterials.push(item.material);
      if (item.geometry !== globe && item.geometry !== ring && item.geometry !== quad) item.geometry.dispose();
    }
    objects = [];
    if(retiredMaterials.length>256)for(const material of retiredMaterials.splice(0)) material.dispose();
  }

  function render(model, frame) {
    engine.setFixedDirection(Boolean(model.front));
    if(frame!==currentFrame) engine.orient(frame);
    current = model;
    currentFrame = frame;
    if(model.marks.length!==labels.length || model.marks.some((mark,index)=>mark[1]!==labels[index].label.textContent)){
      annotations.replaceChildren(leaders);
      leaders.replaceChildren();
      labels=model.marks.map(([point,text])=>{
        const label=document.createElement('span');
        label.textContent=text;
        const leader=document.createElementNS(leaders.namespaceURI,'path');
        leaders.append(leader);
        annotations.append(label);
        return {point:new T.Vector3(...point),label,leader,extent:Math.max(20,(label.getBoundingClientRect().width||Array.from(text).length*6+14)/2)};
      });
    }else model.marks.forEach(([point],index)=>labels[index].point.set(...point));
    clear();
    if (model.light?.some(value => value !== 0)) lighting.position.set(...model.light).normalize().multiplyScalar(10);
    else lighting.position.set(3,4,8);
    for (const spec of model.spheres) {
      const map = textures.get(spec.texture);
      const Material = spec.unlit ? T.MeshBasicMaterial : T.MeshStandardMaterial;
      const material = spec.texture==='sun' ? sunMaterial(T,map)
        : spec.illumination||spec.eclipse ? discMaterial(T,spec,map)
        : new Material({color:map ? spec.shade??0xffffff : spec.c,map});
      if(spec.light&&material.isMeshStandardMaterial){
        const vector=new T.Vector3(...spec.light);
        material.onBeforeCompile=shader=>{
          shader.uniforms.phenBodySun={value:vector};
          shader.vertexShader='varying vec3 globeNormal;\n'+shader.vertexShader.replace('#include <defaultnormal_vertex>',
            '#include <defaultnormal_vertex>\nglobeNormal=mat3(modelMatrix)*objectNormal;');
          shader.fragmentShader='uniform vec3 phenBodySun; varying vec3 globeNormal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
            'outgoingLight=diffuseColor.rgb*(.075+1.27*max(0.0,dot(normalize(globeNormal),phenBodySun)));\n#include <opaque_fragment>');
        };
        material.customProgramCacheKey=()=> 'phenomena-local-sun';
      }
      if(material.isMeshStandardMaterial) material.roughness=.85;
      const ball = new T.Mesh(spec.disc?quad:globe,material);
      ball.position.set(...spec.p);
      ball.rotation.set(0,(spec.texture==='earth'?-Math.PI/2:0)+(spec.rotation||0),spec.tilt||0,'ZYX');
      ball.scale.set(spec.r,spec.r,spec.r*(spec.depth??1));
      objects.push(ball);
      root.add(ball);
      if(spec.texture==='saturn'){
        const ringMap=textures.get('rings');
        const bands=new T.Mesh(ring,new T.MeshBasicMaterial({map:ringMap,color:ringMap?0xffffff:0xcbba9c,transparent:true,opacity:ringMap ? .82 : .27,side:T.DoubleSide,depthWrite:false}));
        bands.position.set(...spec.p);
        bands.rotation.set(-Math.PI/2+.41,0,.18);
        bands.scale.setScalar(spec.r);
        objects.push(bands);root.add(bands);
      }
    }
    for(const {position,size,color} of model.blocks||[]){
      const mesh=new T.Mesh(new T.BoxGeometry(...size),new T.MeshStandardMaterial({color,roughness:.78}));
      mesh.position.set(...position);
      objects.push(mesh);root.add(mesh);
    }
    for(const sky of model.skies||[]){
      const material=new T.ShaderMaterial({
        side:T.DoubleSide,
        uniforms:{type:{value:sky.kind==='false'?0:sky.kind==='true'?1:2},alt:{value:sky.altitude}},
        vertexShader:'varying vec2 pos;void main(){pos=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`
          varying vec2 pos; uniform int type; uniform float alt;
          void main(){
            float h=pos.y, x=pos.x-.5;
            float daylight=smoothstep(-18.,4.,alt);
            vec3 base=mix(vec3(.006,.011,.032),vec3(.09,.28,.53),type==2?daylight:0.);
            float band=exp(-12.*h*h-3.*x*x);
            float pillar=exp(-x*x/(.003+.012*(1.-h))-2.7*h);
            vec3 col=base+(type==0?vec3(.34,.38,.42)*pillar:type==1?vec3(.80,.44,.17)*band:vec3(.98,.46,.16)*band*daylight);
            gl_FragColor=vec4(col,1.);
            #include <colorspace_fragment>
          }`,
      });
      const mesh=new T.Mesh(new T.PlaneGeometry(sky.width,2.65),material);
      mesh.position.set(sky.x,1.32,-.15);objects.push(mesh);root.add(mesh);
    }
    for(const patch of model.patches||[]){
      const [a,b,c,d]=patch.vertices;
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));
      const mesh=new T.Mesh(geometry,patch.surface?coastMaterial(T,patch):new T.MeshBasicMaterial({color:patch.color,side:T.DoubleSide,transparent:true,opacity:patch.opacity??.82}));
      objects.push(mesh);root.add(mesh);
    }
    for(const ribbon of model.ribbons || []){
      const positions=[], opacity=[], indices=[];
      const rows=17;
      for(let i=0;i<ribbon.bottom.length;i++){
        const a=ribbon.bottom[i], b=ribbon.top[i];
        for(let j=0;j<rows;j++){
          const t=j/(rows-1);
          positions.push(...a.map((v,k)=>v+(b[k]-v)*t));
          opacity.push((1-t)**1.75*ribbon.strength[i]*Math.min(1,t*11+.15));
          if(i&&j){
            const id=i*rows+j;
            indices.push(id-rows-1,id-1,id,id-rows-1,id,id-rows);
          }
        }
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('strength',new T.Float32BufferAttribute(opacity,1));
      geometry.setIndex(indices);
      const material=new T.ShaderMaterial({
        transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
        uniforms:{tint:{value:new T.Color(ribbon.color)}},
        vertexShader:'attribute float strength; varying float s; void main(){s=strength; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader:'uniform vec3 tint; varying float s; void main(){gl_FragColor=vec4(tint,s);}',
      });
      const mesh=new T.Mesh(geometry,material);
      objects.push(mesh);root.add(mesh);
    }
    if(model.atmosphere){
      const {center,radius,density}=model.atmosphere;
      const shell = new T.Mesh(globe,atmosphereMaterial(T,center,model.light??[0,0,1],density));
      shell.position.set(...center);
      shell.scale.setScalar(radius);
      objects.push(shell);
      root.add(shell);
    }
    const segments=new Map();
    for(const {c,alpha,points,fallback} of model.lines){
      if(fallback||points.length<2) continue;
      const opacity=Math.round(alpha*20)/20;
      const bucket=segments.get(`${c}/${opacity}`)??{points:[],c,opacity};
      for(let i=1;i<points.length;i++) bucket.points.push(...points[i-1],...points[i]);
      segments.set(`${c}/${opacity}`,bucket);
    }
    for(const {points,c,opacity} of segments.values()){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
      const stroke=new T.LineSegments(geometry,new T.LineBasicMaterial({color:c,transparent:opacity<1,opacity}));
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
    for(const material of retiredMaterials.splice(0))material.dispose();
    globe.dispose();
    ring.dispose();
    quad.dispose();
    textures.dispose();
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
