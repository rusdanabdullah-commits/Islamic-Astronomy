// Local ground coordinates are east (+x), up (+y), and north (-z).
const radians = Math.PI / 180;
const direction = (az, alt, distance) => [
  distance*Math.cos(alt*radians)*Math.sin(az*radians),
  distance*Math.sin(alt*radians),
  -distance*Math.cos(alt*radians)*Math.cos(az*radians),
];
const patch = (m, vertices, color, opacity=1) => m.patches.push({vertices,color,opacity});
function platform(m,x,y,z,w,d,color){
  patch(m,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],color);
}
function block(m,x,y,z,w,h,d,color){
  m.blocks.push({position:[x,y+h/2,z],size:[w,h,d],color});
}
function sun(m,x,alt,az,r){
  if(alt<=0)return;
  const [dx,y,z]=direction(az,alt,r);
  m.ball([x+dx,y,z],.095,0xffdf8c,'',{unlit:true,texture:'sun'});
}
function shadow(m,data){
  const {local,remote}=data;
  const x=remote?1.65:0;
  platform(m,x,0,0,3,3.4,0xb69d77);
  for(let i=-2;i<=2;i++){
    m.line([[x+i*.5,.002,-1.7],[x+i*.5,.002,1.7]],0x8d7c62,.35);
    m.line([[x-1.5,.002,i*.5],[x+1.5,.002,i*.5]],0x8d7c62,.35);
  }
  const h=local.pole*.63;
  block(m,x,0,0,.045,h,.045,0x7b5532);
  m.marks.push([[x,h,0],'แท่งวัด ณ จุดสังเกต']);
  const az=local.azimuth, alt=local.altitude;
  m.light=direction(az,alt,1);
  sun(m,x,alt,az,2.1);
  if(local.length!==null){
    const [dx,,dz]=direction(local.direction,0,Math.min(1.48,local.length*.63));
    const nx=Math.cos(local.direction*radians)*.026,nz=Math.sin(local.direction*radians)*.026;
    patch(m,[[x-nx,.008,-nz],[x+nx,.008,nz],[x+dx+nx,.008,dz+nz],[x+dx-nx,.008,dz-nz]],0x514744);
  }
  m.marks.push([[x,0,-1.5],'เหนือ']);
  if(remote){
    const k=-1.65;
    platform(m,k,0,0,2.8,3.4,0xd3c3a2);
    const reach=Math.min(.95,.88/Math.tan(remote.altitude*radians));
    if(remote.altitude>0){
      const [sx,,sz]=direction(remote.azimuth+180,0,reach);
      for(const [cx,cz,wx,wz] of [[-.39,-.335,.78,0],[-.39,.335,.78,0],[-.39,-.335,0,.67],[.39,-.335,0,.67]]){
        const a=k+cx,b=cz;
        patch(m,[[a,.006,b],[a+wx,.006,b+wz],[a+wx+sx,.006,b+wz+sz],[a+sx,.006,b+sz]],0x685d50);
      }
    }
    for(let i=-2;i<=2;i++){
      m.line([[k+i*.5,.003,-1.66],[k+i*.5,.003,1.66]],0xa99d8b,.55);
      m.line([[k-1.4,.003,i*.5],[k+1.4,.003,i*.5]],0xa99d8b,.55);
    }
    block(m,k,0,0,.78,.88,.67,0x272728);
    block(m,k,.71,0,.79,.065,.68,0xc7a558);
    block(m,k+.20,.13,.34,.14,.36,.016,0xae8948);
    sun(m,k,remote.altitude,remote.azimuth,2.1);
    m.marks.push([[k,.9,0],'มักกะฮ์']);
    const [qx,,qz]=direction(local.q,0,1.35);
    m.line([[x,.02,0],[x+qx,.02,qz]],0x246a57,1);
    m.marks.push([[x+qx,.04,qz],'กิบลัต']);
  }else{
    m.ball([-.88,.9,.24],.105,0xab795b);
    block(m,-.88,.29,.24,.26,.5,.14,0x536977);
    for(const dx of [-.08,.08])block(m,-.88+dx,0,.24,.075,.31,.09,0x414449);
  }
}
function tides(m,data){
  const y=.58+data.level*.22;
  // The horizontal water plane intersects the sloping beach at its true level.
  patch(m,[[-3,-.45,-1.7],[3,1.3,-1.7],[3,1.3,1.7],[-3,-.45,1.7]],0xcdb78e);
  m.patches.at(-1).surface='sand';
  const edge=(y+.45)*6/1.75-3;
  platform(m,(edge-3)/2,y,0,edge+3,3.4,0x4b9d9f);
  Object.assign(m.patches.at(-1),{surface:'water',shore:edge,hour:data.hour});
  // Side faces reveal the depth of water against the inclined beach.
  for(const z of [-1.7,1.7]){
    patch(m,[[-3,-.45,z],[edge,y,z],[edge,y+.002,z],[-3,y,z]],0x28727c);
    patch(m,[[-3,-.46,z],[3,1.3,z],[3,-.58,z],[-3,-.58,z]],0xb18e63);
  }
  patch(m,[[-3,-.46,-1.7],[-3,y,-1.7],[-3,y,1.7],[-3,-.46,1.7]],0x246271);
  for(const z of [-.85,-.55]){
    for(const x of [-1.9,-1.1])block(m,x,-.2,z,.065,1.5,.065,0x785a3c);
  }
  for(let i=0;i<10;i++)block(m,-2.05+i*.12,1.30,-.70,.115,.055,.48,0xa48258);
  m.line([[edge,y+.014,-1.7],[edge,y+.014,1.7]],0xf1efde,1);
  block(m,-1.6,-.15,.7,.085,1.65,.085,0x816443);
  for(let i=0;i<7;i++)block(m,-1.6,.23+i*.18,.7,.09,.04,.09,0xf3ebd3);
  m.marks.push([[-1.6,1.5,.7],'หลักวัดระดับ'],[[edge,y,0],data.status]);
}
function horizon(m,data){
  const bands=data.kind==='dawn'&&data.light==='compare'?['false','true']:[data.light||data.kind];
  bands.forEach((band,index)=>{
    const x=bands.length===2?(index?1.55:-1.55):0;
    const width=bands.length===2?2.9:5.6;
    m.skies.push({x,width,kind:band,altitude:data.altitude??-13});
    const ridge=[];
    for(let i=0;i<=32;i++){
      const left=x-width/2+width*i/32, y=.17+.05*Math.sin(i*.4)+.04*Math.sin(i*.87);
      ridge.push([left,y,-.08]);
      if(i)patch(m,[ridge[i-1],ridge[i],[left,-.52,-.08],[ridge[i-1][0],-.52,-.08]],0x1c303b);
    }
    platform(m,x,-.50,.55,width,1.3,0x23383c);
    m.marks.push([[x,.18,0],band==='false'?'แสงแคบก่อนรุ่ง':band==='true'?'แสงรุ่งตามขอบฟ้า':data.direction]);
  });
}
export const groundCamera={halfWidth:3.65,halfHeight:1.68,center:[0,.8,0],yaw:-.21,pitch:.34};
export const horizonCamera={halfWidth:3.18,halfHeight:1.52,center:[0,.9,0],yaw:0,pitch:.04};
export function addGroundScene(model){
  const d=model.diagram;
  if(!d)return;
  model.patches=[];model.blocks=[];model.skies=[];model.skyStyle='horizon';
  if(d.kind==='shadow')shadow(model,d);
  else if(d.kind==='tides')tides(model,d);
  else if(d.kind==='seasons'){
    platform(model,0,0,0,3.9,3.9,0x958865);
    const points=d.trajectory.filter(p=>p.altitude>=0).map(p=>direction(p.azimuth,p.altitude,1.82));
    if(points.length){model.line(points,0xf2bd65,1); model.ball(points.reduce((a,b)=>a[1]>b[1]?a:b),.1,0xffe49b,'เที่ยงสุริยะ',{unlit:true,texture:'sun'});}
    for(const [a,name] of [[0,'เหนือ'],[90,'ตะวันออก'],[180,'ใต้'],[270,'ตะวันตก']])model.marks.push([direction(a,0,1.85),name]);
  }else horizon(model,d);
}
