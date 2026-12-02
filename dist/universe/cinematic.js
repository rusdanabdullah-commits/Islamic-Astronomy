import * as T from '../vendor/three.module.min.js';

const vertex = `
  varying vec3 p; varying vec3 n; varying vec3 v; varying vec2 u;
  void main() {
    p=position; u=uv; n=normalize(normalMatrix*normal);
    vec4 view=modelViewMatrix*vec4(position,1.);
    v=normalize(-view.xyz); gl_Position=projectionMatrix*view;
  }
`;
const noise = `
  float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float grain(vec3 p){
    vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
                   mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                   mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
`;

export function solarMaterial() {
  return new T.ShaderMaterial({
    uniforms:{ clock:{value:0}, detail:{value:1}, solarMap:{value:null} }, vertexShader:vertex,
    fragmentShader:`
      uniform float clock,detail; uniform sampler2D solarMap;
      varying vec3 p,n,v; varying vec2 u;
      ${noise}
      void main(){
        vec3 s=normalize(p);
        float turbulent=detail>0.5 ? grain(s*10.+vec3(0.,clock*.07,0.)) : sin(s.z*42.+clock*.16)*.5+.5;
        float cells=detail>0.5 ? grain(s*145.+turbulent*2.+vec3(clock*.23,0.,0.)) : .5;
        float folds=detail>0.5 ? grain(s*36.+vec3(turbulent*4.,0.,clock*.17)) : .5;
        float recorded=texture2D(solarMap,u).g;
        float surface=clamp(.12+folds*.20+cells*.22+recorded*.48,0.,1.);
        vec3 flame=mix(vec3(.86,.10,.012),vec3(2.55,1.07,.27),smoothstep(.24,.88,surface));
        float limb=.55+.45*pow(max(0.,dot(normalize(n),normalize(v))),.39);
        gl_FragColor=vec4(flame*limb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

export function solarEffects() {
  const material=new T.ShaderMaterial({
    uniforms:{clock:{value:0},strength:{value:1}},
    vertexShader:vertex,
    fragmentShader:`
      varying vec2 u; uniform float clock,strength;
      void main(){
        vec2 q=(u-.5)*3.9; float r=length(q);
        float a=atan(q.y,q.x);
        float ripple=.88+.12*sin(a*21.+sin(a*7.+clock*.14)*4.);
        float rays=pow(.5+.5*sin(a*11.+sin(a*7.)*3.+clock*.22),3.);
        float halo=exp(-max(r-1.,0.)*6.6)*smoothstep(.86,1.06,r);
        float glow=(halo*ripple*.54+rays*pow(max(0.,1.-r*.5),3.)*.43)*
          (1.-smoothstep(1.35,1.94,r))*strength;
        gl_FragColor=vec4(vec3(1.,.34+.23*exp(-abs(r-1.)*12.),.10),glow);
        #include <colorspace_fragment>
      }`,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false
  });
  const corona=new T.Mesh(new T.PlaneGeometry(3.9,3.9),material);
  const arcs=new T.Group();
  for(const [angle,extent,height,incline] of [[.40,.28,.17,.28],[2.30,.32,.24,.23],[-1.08,.2,.14,-.23],[-2.67,.18,.11,.4]]) {
    const vertices=[];
    for(let i=0;i<=34;i++){
      const u=i/34, a=angle+(u-.5)*extent, arch=Math.sin(Math.PI*u), r=1+height*arch;
      vertices.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,arch*incline));
    }
    arcs.add(new T.Line(new T.BufferGeometry().setFromPoints(vertices),new T.LineBasicMaterial({
      color:0xff9148,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
    })));
  }
  return {corona,arcs};
}

export function atmosphereMaterial(color, density) {
  return new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(color)},sunDir:{value:new T.Vector3(1,0,0)},density:{value:density}},
    vertexShader:vertex,
    fragmentShader:`
      uniform vec3 tint,sunDir; uniform float density; varying vec3 n,v;
      void main(){
        float limb=pow(1.-abs(dot(normalize(n),normalize(v))),3.3);
        float daylight=smoothstep(-.19,.47,dot(normalize(n),normalize(sunDir)));
        gl_FragColor=vec4(tint*(.28+.72*daylight),limb*density*(.055+.945*daylight));
        #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  });
}

export const roughnessByBody = {
  Mercury:.99, Venus:.96, Earth:.82, Mars:.93, Jupiter:.88, Saturn:.93,
  Uranus:.95, Neptune:.9, Moon:1, Pluto:.92
};

export function addRingShadows(material, {ring, globe, sunDir, strength}) {
  material.onBeforeCompile = shader=>{
    shader.uniforms.falakSunDir=sunDir;
    shader.uniforms.falakRingStrength=strength;
    shader.vertexShader='varying vec3 falakLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n falakLocal=position;');
    const functions=`
      varying vec3 falakLocal; uniform vec3 falakSunDir; uniform float falakRingStrength;
      float falakShadow(){
        vec3 pos=${globe ? 'falakLocal' : 'vec3(falakLocal.x,0.,-falakLocal.y)'};
        vec3 ray=normalize(falakSunDir);
        ${globe ? `
          float t=-pos.y/(ray.y+sign(ray.y)*.00001+.000001);
          float r=length((pos+t*ray).xz);
          float belt=smoothstep(${ring[0]-.045},${ring[0]+.035},r)*(1.-smoothstep(${ring[1]-.03},${ring[1]+.04},r));
          float gap=smoothstep(1.93,1.96,r)*(1.-smoothstep(2.01,2.045,r));
          return t>0. ? belt*(1.-gap*.87)*falakRingStrength : 0.;
        ` : `
          float t=dot(-pos,ray);
          float r=length(pos+max(0.,t)*ray);
          return t>0. ? (1.-smoothstep(.985,1.025,r))*falakRingStrength : 0.;
        `}
      }
    `;
    shader.fragmentShader=functions+shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight*=1.-falakShadow();\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey=()=>globe?'falak-saturn-surface':'falak-saturn-ring';
}


export function animateJupiter(material, clock) {
  material.onBeforeCompile = shader => {
    shader.uniforms.falakClock=clock;
    shader.fragmentShader='uniform float falakClock;\n'+shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 slip=vec2(sin(vMapUv.y*34.)*falakClock*.00045,0.);
        diffuseColor*=texture2D(map,vec2(fract(vMapUv.x+slip.x),vMapUv.y));
      #endif
    `);
  };
  material.customProgramCacheKey=()=> 'falak-jovian-bands';
}

export function shadeEarth(material, {night, sunDir}) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.falakNight=night;
    shader.uniforms.falakSunDir=sunDir;
    shader.vertexShader='varying vec3 falakSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n falakSurface=position;');
    shader.fragmentShader=`
      varying vec3 falakSurface; uniform sampler2D falakNight; uniform vec3 falakSunDir;
    `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float ocean=smoothstep(.02,.15,diffuseColor.b-diffuseColor.r)*(1.-smoothstep(.09,.32,diffuseColor.r));
      roughnessFactor=mix(roughnessFactor,.26,ocean*.82);
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      #ifdef USE_MAP
        float nightSide=1.-smoothstep(-.20,.08,dot(normalize(falakSurface),normalize(falakSunDir)));
        vec3 lights=texture2D(falakNight,vMapUv).rgb;
        totalEmissiveRadiance+=lights*vec3(1.15,.74,.31)*nightSide*.72;
      #endif
    `);
  };
  material.customProgramCacheKey=()=> 'falak-earth-surface';
}
