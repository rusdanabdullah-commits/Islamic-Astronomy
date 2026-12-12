import {sin, cos, asin, rad, deg, add, n, arc, range, pick, color, scene, views, haloMinimum} from '../phenomena-science.mjs';

const types=pick('type','ปรากฏการณ์บนฟ้า',[
  ['circle','ทรงกลดอาทิตย์'],['moon','ทรงกลดจันทร์'],['sundog','ซันด็อก'],['pillar','เสาแสง'],
]);
const paths=pick('apex','คู่หน้าผลึก',[['60','60° · ผ่านผิวด้านข้าง'],['90','90° · ผิวฐานกับด้านข้าง']]);
const colorBands=[0xe7765e,0xf6be5f,0xdce79b,0x80cadf];
const platePoints=(slope,height)=>Array.from({length:7},(_,i)=>{
  const az=i*Math.PI/3;
  return [Math.cos(az)*1.25,height+sin(az)*slope,Math.sin(az)*1.25];
});

function drawSky(model,s,min) {
  model.front=true;
  model.skyStyle='horizon';
  model.sky=s.type==='moon'?.06:.78;
  const point=[0,0,.06];
  const radius=2.30*Math.tan(rad(Math.min(52,min)));
  const moon=s.type==='moon';
  model.ball(point,.23,moon?0xe4edf6:color.sun,moon?'ดวงจันทร์':'ดวงอาทิตย์',{unlit:true,texture:moon?'moon':'sun'});
  if(s.type==='pillar'){
    for(const dir of [-1,1])for(let i=0;i<21;i++){
      const y=dir*i/29, r=.12*(1-i/33);
      model.line([[-r,y,.06],[r,y,.06]],colorBands[i%2],.75-i*.025);
    }
    model.marks.push([[.45,.68,0],'แนวสะท้อนจากผลึกแผ่น']);
    return;
  }
  if(s.type==='sundog'){
    const size=2.30*Math.tan(rad(Math.min(52,min)));
    for(const side of [-1,1]){
      for(let i=0;i<colorBands.length;i++){
        const x=side*(size+i*.07);
        model.line([[x,-.12,0],[x,.16,0]],colorBands[i],.86-i*.14);
      }
      model.ball([side*size,0,0],.047,color.gold,'ซันด็อก',{unlit:true});
    }
    return;
  }
  for(let i=0;i<colorBands.length;i++){
    const r=radius*(1+i*.013);
    model.line(arc(r).map(([x,,z])=>[x,z,0]),moon?0xdce7f5:colorBands[i],.9-i*.16);
  }
  const edge=[radius*.69,radius*.69,.01];
  model.line([[0,0,0],edge],0xf4d49f,.45);
  model.marks.push([edge,n(min,1)+'° จากศูนย์กลาง']);
}

function drawCrystal(model,s,apex,inside,exit){
  const tilt=rad(s.orientation);
  const rotate=([x,y,z])=>[x*cos(tilt)-z*sin(tilt),y,x*sin(tilt)+z*cos(tilt)];
  if(s.type==='pillar'){
    for(const height of [-.14,.14]) model.line(platePoints(.42*sin(tilt),height),color.axis,1);
    const ray=rotate([-2,.5,-.35]);
    model.line([ray,[0,0,0],[-ray[0],ray[1],-ray[2]]],color.gold,1);
    model.marks.push([[0,.15,0],'ผิวสะท้อนแนวราบ']);
    return;
  }
  const inclination=rad(apex);
  const contact=[-1,0,-.20];
  const q=[1.35,0,1-2.35*cos(inclination)/sin(inclination)];
  const outline=[[-1,0,-1],[q[0],0,-1],q,[-1,0,1],[-1,0,-1]];
  for(const height of [-.62,.62]){
    const rim=outline.map(([x,,z])=>rotate([x,height,z]));
    model.line(rim,color.axis,.85);
    (model.patches??=[]).push({vertices:rim.slice(0,4),color:0x42748a, opacity:.16});
  }
  for(const [x,,z] of outline.slice(0,4)) model.line([rotate([x,-.62,z]),rotate([x,.62,z])],color.axis,.8);
  const incoming=rad(s.incidence);
  const inc=rotate(add(contact,[-1.9*cos(incoming),0,-1.9*sin(incoming)]));
  model.line([inc,rotate(contact)],colorBands[1],1);
  const refDir=rad(inside);
  const edgeDistance=1.2*sin(inclination)/Math.max(.01,cos(inclination-refDir));
  const path=Math.min(edgeDistance,2.35/Math.max(.01,cos(refDir)));
  const end=add(contact,[path*cos(refDir),0,path*sin(refDir)]);
  model.line([rotate(contact),rotate(end)],colorBands[1],1);
  if(Number.isFinite(exit)&&edgeDistance<=path+.001){
    const outgoing=rad(apex-exit);
    model.line([rotate(end),rotate(add(end,[1.45*cos(outgoing),0,1.45*sin(outgoing)]))],colorBands[1],1);
  }
  model.marks.push([rotate(contact),'ผิวรับแสง'],[rotate(end),'เส้นทางภายในผลึก']);
}

export default {
  defaultView:'ground',
  controls:[types,paths,range('index','ดัชนีหักเหของผลึก',1.28,1.35,1.31,.001),range('incidence','มุมตกกระทบบนผิวผลึก (°)',24,83,41),range('orientation','หมุนฉากผลึก (°)',-90,90,0),range('altitude','มุมเงยดวงอาทิตย์สำหรับซันด็อก (°)',0,35,8),views],
  spinner:'orientation',
  guide:[
    ['วงทรงกลดประมาณ 22°',{type:'circle',apex:'60',index:1.31,view:'ground'}],
    ['เปรียบเทียบวงประมาณ 46°',{type:'circle',apex:'90',index:1.31,view:'ground'}],
    ['ซันด็อกเมื่อดวงอาทิตย์อยู่ต่ำ',{type:'sundog',altitude:4,view:'ground'}],
    ['เสาแสงจากการสะท้อนบนผิวผลึก',{type:'pillar',view:'space'}],
  ],
  build(s){
    const isSundog=s.type==='sundog',isPillar=s.type==='pillar';
    const model=scene(isPillar?'เสาแสงในฉากเกิดจากการสะท้อนบนผลึกแผ่นที่เอียงเล็กน้อย ความยาวเสาเป็นภาพสาธิต':
      'ฉากบนฟ้าใช้ขนาดมุมเบี่ยงเบนน้อยสุด ฉากผลึกแสดงหน้าผลึกสองหน้า โดยมุมตกกระทบวัดจากเส้นตั้งฉากกับผิว');
    const apex=isSundog?60:Number(s.apex);
    const internal=deg(asin(sin(rad(s.incidence))/s.index));
    const q=s.index*sin(rad(apex-internal));
    const exit=Math.abs(q)<=1?deg(asin(q)):NaN;
    const h=rad(s.altitude);
    const effective=isSundog?Math.sqrt(s.index**2-sin(h)**2)/cos(h):s.index;
    const dmin=haloMinimum(effective,apex);
    if(s.view==='ground') drawSky(model,s,dmin);
    else drawCrystal(model,s,apex,internal,exit);
    model.metric('กลไก',isPillar?'การสะท้อนจากผิวผลึก':isSundog?'การหักเหของผลึกแผ่นแนวนอน':'การหักเหจากการกระจายตัวของผลึกหลายแนว');
    model.metric('มุมเบี่ยงเบนน้อยสุด',isPillar?'ใช้กฎมุมสะท้อนเท่ากับมุมตกกระทบ':n(dmin)+'°');
    if(!isPillar){
      model.metric('มุมหักเหในหน้าแรก',n(internal)+'°');
      model.metric('ทางเดินตัวอย่าง',Number.isFinite(exit)?`เบี่ยงเบน ${n(s.incidence+exit-apex)}°`:'เกิดการสะท้อนกลับหมดที่ผิวออก');
    }
    return model;
  },
};
