const sphereVertex = `
varying vec3 surfacePoint;
varying vec2 surfaceUv;
void main(){
  surfacePoint=position;
  surfaceUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;

export function discMaterial(T, spec, map) {
  const physical=spec.illumination;
  const fraction=physical?.fraction ?? 1;
  const phaseCos=2*fraction-1;
  const phaseSin=Math.sqrt(Math.max(0,1-phaseCos**2));
  const angle=physical?.angle ?? 0;
  const eclipse=spec.eclipse;
  return new T.ShaderMaterial({
    vertexShader:sphereVertex,
    uniforms:{
      surfaceMap:{value:map},
      mapped:{value:Boolean(map)},
      projected:{value:Boolean(spec.disc)},
      color:{value:new T.Color(spec.c)},
      sunDir:{value:new T.Vector3(phaseSin*Math.cos(angle),phaseSin*Math.sin(angle),phaseCos)},
      darkFloor:{value:physical?.earthshine ?? .023},
      shadowCenter:{value:new T.Vector2(...(eclipse?.center??[0,0]))},
      shadowRadii:{value:new T.Vector2(...(eclipse?.radii??[0,0]))},
      discRadius:{value:spec.r},
    },
    transparent:Boolean(spec.disc),
    fragmentShader:`
      varying vec3 surfacePoint;
      varying vec2 surfaceUv;
      uniform sampler2D surfaceMap;
      uniform bool mapped;
      uniform bool projected;
      uniform vec3 color;
      uniform vec3 sunDir;
      uniform float darkFloor;
      uniform vec2 shadowCenter;
      uniform vec2 shadowRadii;
      uniform float discRadius;
      void main(){
        vec3 normal=normalize(surfacePoint);
        vec2 mapUV=surfaceUv;
        float coverage=1.0;
        if(projected){
          vec2 xy=surfaceUv*2.0-1.0;
          float radial=length(xy);
          if(radial>1.0) discard;
          normal=vec3(xy,sqrt(max(0.0,1.0-dot(xy,xy))));
          mapUV=vec2(.5+atan(normal.x,normal.z)/6.2831853,.5+asin(clamp(normal.y,-1.0,1.0))/3.14159265);
          coverage=1.0-smoothstep(.995,1.0,radial);
        }
        vec3 base=mapped?texture2D(surfaceMap,mapUV).rgb*color:color;
        float incident=max(dot(normal,sunDir),0.0);
        vec3 light=vec3(darkFloor+0.92*pow(incident,0.43));
        if(shadowRadii.y>0.0){
          float r=length(shadowCenter+normal.xy*discRadius);
          float partial=smoothstep(shadowRadii.x,shadowRadii.y,r);
          float total=1.0-smoothstep(shadowRadii.x-0.035,shadowRadii.x+0.045,r);
          vec3 refracted=vec3(.44,.104,.057);
          light*=mix(mix(vec3(.27),vec3(1),partial),refracted,total);
        }
        gl_FragColor=vec4(base*light,coverage);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function atmosphereMaterial(T, center, sunDir, density) {
  return new T.ShaderMaterial({
    uniforms:{bodyCenter:{value:new T.Vector3(...center)},sunDir:{value:new T.Vector3(...sunDir).normalize()},density:{value:density}},
    vertexShader:`
      varying vec3 positionInWorld;
      void main(){
        positionInWorld=(modelMatrix*vec4(position,1.0)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`
      varying vec3 positionInWorld;
      uniform vec3 bodyCenter;
      uniform vec3 sunDir;
      uniform float density;
      void main(){
        vec3 radial=normalize(positionInWorld-bodyCenter);
        vec3 view=normalize(cameraPosition-positionInWorld);
        float facing=max(dot(radial,view),0.0);
        float graze=pow(1.0-facing,2.35);
        float solar=dot(radial,sunDir);
        float daylight=smoothstep(-0.22,0.24,solar);
        float redBand=1.0-smoothstep(0.03,0.45,abs(solar));
        float rayleighPhase=0.75*(1.0+pow(dot(view,sunDir),2.0));
        vec3 tint=mix(vec3(.13,.38,.92),vec3(.98,.42,.15),redBand*.8);
        gl_FragColor=vec4(tint,clamp(graze*daylight*rayleighPhase*density,0.0,.78));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}

export function sunMaterial(T, map) {
  return new T.ShaderMaterial({
    vertexShader:`
      varying vec2 surfaceUv; varying float incidence;
      void main(){
        vec4 vertex=modelViewMatrix*vec4(position,1.0);
        surfaceUv=uv;
        incidence=max(.0,dot(normalize(normalMatrix*normal),normalize(-vertex.xyz)));
        gl_Position=projectionMatrix*vertex;
      }`,
    uniforms:{surfaceMap:{value:map},mapped:{value:Boolean(map)}},
    fragmentShader:`
      varying float incidence;
      varying vec2 surfaceUv;
      uniform sampler2D surfaceMap;
      uniform bool mapped;
      void main(){
        float mu=clamp(incidence,0.0,1.0);
        vec3 detail=mapped?texture2D(surfaceMap,surfaceUv).rgb:vec3(.94,.52,.20);
        vec3 solarColor=mix(vec3(.99,.48,.13),vec3(1.0,.84,.49),pow(mu,.48));
        gl_FragColor=vec4(solarColor*(.54+.48*detail.r),1.0);
        #include <colorspace_fragment>
      }`,
  });
}
