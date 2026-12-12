import {transitContacts} from '../event-geometry.mjs';
import {
  hypot, n, clock, range, pick, color, scene, views, cached, planetaryView, vec, sin, rad, bodyNames,
} from '../phenomena-science.mjs';

export default {
  defaultView:'ground',
  timed:true,spinner:'position',controls:[pick('body','ดาวเคราะห์',[['Mercury','ดาวพุธ'],['Venus','ดาวศุกร์']]),range('position','แนวข้ามจานดวงอาทิตย์',-1.45,1.45,0,.01),range('impact','ระยะเยื้องศูนย์กลางจาน',0,1.5,.41,.01),views],
  guide:[['แนวการผ่านเห็นจากอวกาศ',{view:'space',position:-1.12}],['ดาวเคราะห์ปรากฏบนจาน',{view:'ground',position:0}],['ร่วมทิศวงในที่พลาดจานอาทิตย์',{view:'ground',impact:1.4}]],
  build(s,state,A){
    const m=scene('มุมมองพื้นโลกเป็นแนวผ่านสมมติ ส่วนวันจริงด้านล่างมาจาก Astronomy Engine ขนาดจุดดาวเคราะห์ขยายเพื่ออ่านง่าย');
    const radius=s.body==='Mercury'?.012:.055;
    if(s.view==='ground'){
      m.front=true;
      m.ball([0,0,0],1,color.sun,'จานดวงอาทิตย์',{unlit:true,texture:'sun',depth:.11});
      m.ball([s.position,s.impact,.22],radius,0x050910,bodyNames[s.body],{unlit:true});
      m.line([[-1.55,s.impact,.13],[1.55,s.impact,.13]],0xa7b0c1,.36);
      if(s.impact<1-radius)for(const x of [-1,1]){
        const internal=x*Math.sqrt((1-radius)**2-s.impact**2);
        const external=x*Math.sqrt((1+radius)**2-s.impact**2);
        m.line([[internal,s.impact-.055,.14],[internal,s.impact+.055,.14]],color.axis,.75);
        m.line([[external,s.impact-.075,.14],[external,s.impact+.075,.14]],color.guide,.82);
      }
    } else {
      planetaryView(m,A,state.time,s.body);
      const tilt=s.body==='Mercury'?7.005:3.395;
      const ring=s.body==='Mercury'?.76:1.42;
      const node=s.body==='Mercury'?48.3:76.7;
      const path=Array.from({length:87},(_,index)=>{
        const argument=index*360/86;
        return vec(90-(argument+node),tilt*sin(rad(argument)),ring);
      });
      m.line(path,color.gold,.82);
      for(const bearing of [node,node+180])m.ball(vec(90-bearing,0,ring),.048,color.axis,'จุดตัดระนาบ',{unlit:true});
      m.metric('วงโคจรเชิงสาธิต · ความเอียงโดยประมาณ',n(tilt,3)+'°');
    }
    const r=hypot(s.position,s.impact);
    m.metric('สถานะจาน',r>1+radius?'นอกจาน':r>1-radius?'กำลังสัมผัสขอบ':'อยู่บนจาน');
    const crossing=(level,sign)=>level>=s.impact?n(sign*Math.sqrt(level**2-s.impact**2),4):'—';
    for(const [name,level,sign] of [['I',1+radius,-1],['II',1-radius,-1],['III',1-radius,1],['IV',1+radius,1]]){
      m.metric(`สัมผัส ${name} · พิกัด x จำลอง`,crossing(level,sign));
    }
    m.metric('ระยะเยื้องที่ใกล้ศูนย์สุด · x = 0',n(s.impact,3));
    const event=cached(['transit',s.body,+state.time].join(':'),()=>A.SearchTransit(s.body,state.time));
    m.metric('เหตุการณ์จริงถัดไป · ศูนย์โลก เริ่ม / สูงสุด / สิ้นสุด',[event.start,event.peak,event.finish].map(t=>clock(t.date)).join(' / '));
    const local=cached(['topotransit',s.body,+event.peak.date,state.lat,state.lon].join(':'),()=>transitContacts(A,s.body,event,state));
    for(const row of local) m.metric(`ตามพิกัด · ${row.name}`,`${clock(row.time)} · มุมเงย ${n(row.altitude,1)}°${row.altitude<0?' · ใต้ขอบฟ้า':''}`);
    if(!local.length) m.metric('ตามพิกัด','ไม่พบการซ้อนทับของจานจากค่าที่เลือก');
    return m;
  },
};
