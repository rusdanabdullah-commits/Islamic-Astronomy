import {
  sin, cos, asin, rad, deg, add, vec, n, arc, range,
  pick, color, scene, views, haloMinimum,
} from '../phenomena-science.mjs';

export default {
  controls:[range('index','ดัชนีหักเหของผลึก',1.28,1.35,1.31,.001),pick('apex','มุมปริซึม',[['60','60° · วงทรงกลดทั่วไป'],['90','90° · ทางเดินผ่านหน้าผลึกอีกแบบ']]),range('incidence','มุมตกกระทบ (องศา)',24,83,41),views],
  guide:[['วง 22°',{apex:'60',index:1.31,view:'ground'}],['เปรียบเทียบทางเดินมุม 90°',{apex:'90',view:'space'}],['มุมตกกระทบที่ไม่ผ่านออกอีกด้าน',{incidence:24,view:'space'}]],
  build(s){
    const m=scene('ใช้การหักเหผ่านปริซึมสองหน้า ผลึกจริงมีหลายแนววาง วงที่เห็นเกิดจากผลึกจำนวนมาก');
    const apex=Number(s.apex), dmin=haloMinimum(s.index,apex);
    const internal=deg(asin(sin(rad(s.incidence))/s.index));
    const q=s.index*sin(rad(apex-internal));
    const exit=Math.abs(q)<=1?deg(asin(q)):NaN;
    if(s.view==='ground'){
      const r=2.25*Math.tan(rad(dmin))/.88;
      m.line(arc(r).map(([x,,z])=>[x,z,0]),color.gold,1);
      m.line(arc(r*1.013).map(([x,,z])=>[x,z,0]),0x97b8e9,.9);
      m.ball([0,0,0],.22,color.sun,'อาทิตย์',{unlit:true});
    }else{
      const face=[[-1,0,-.68],[1,0,-.68],[-1+2*cos(rad(apex)),0,-.68+2*sin(rad(apex))],[-1,0,-.68]];
      for(const y of [-.65,.65])m.line(face.map(([x,,z])=>[x,y,z]),color.axis,1);
      for(const [x,,z] of face.slice(0,3))m.line([[x,-.65,z],[x,.65,z]],color.axis,1);
      const midpoint=[-.12,0,-.20];
      m.line([[-3,0,-1.18],[-.88,0,-.32],midpoint],color.sun,1);
      if(Number.isFinite(exit))m.line([midpoint,add(midpoint,vec(90+s.incidence+exit-apex,0,2.8))],color.gold,1);
    }
    m.metric('มุมเบี่ยงเบนน้อยสุดจากสมการปริซึม',n(dmin)+'°');
    m.metric('มุมหักเหในหน้าแรก',n(internal)+'°');
    m.metric('เบี่ยงเบนเมื่อใช้มุมตกกระทบนี้',Number.isFinite(exit)?n(s.incidence+exit-apex)+'°':'ทางเดินที่เลือกสะท้อนกลับหมด');return m;
  },
};
