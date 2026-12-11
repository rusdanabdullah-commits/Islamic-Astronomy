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
      color:{value:new T.Color(spec.c)},
      sunDir:{value:new T.Vector3(phaseSin*Math.cos(angle),phaseSin*Math.sin(angle),phaseCos)},
      darkFloor:{value:physical?.earthshine ?? .023},
      shadowCenter:{value:new T.Vector2(...(eclipse?.center??[0,0]))},
      shadowRadii:{value:new T.Vector2(...(eclipse?.radii??[0,0]))},
      discRadius:{value:spec.r},
    },
    fragmentShader:`
      varying vec3 surfacePoint;
      varying vec2 surfaceUv;
      uniform sampler2D surfaceMap;
      uniform bool mapped;
      uniform vec3 color;
      uniform vec3 sunDir;
      uniform float darkFloor;
      uniform vec2 shadowCenter;
      uniform vec2 shadowRadii;
      uniform float discRadius;
      void main(){
        vec3 normal=normalize(surfacePoint);
        vec3 base=mapped?texture2D(surfaceMap,surfaceUv).rgb*color:color;
        float incident=max(dot(normal,sunDir),0.0);
        vec3 light=vec3(darkFloor+0.92*pow(incident,0.43));
        if(shadowRadii.y>0.0){
          float r=length(shadowCenter+surfacePoint.xy*discRadius);
          float partial=smoothstep(shadowRadii.x,shadowRadii.y,r);
          float total=1.0-smoothstep(shadowRadii.x-0.035,shadowRadii.x+0.045,r);
          vec3 refracted=vec3(.44,.104,.057);
          light*=mix(mix(vec3(.27),vec3(1),partial),refracted,total);
        }
        gl_FragColor=vec4(base*light,1.0);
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
