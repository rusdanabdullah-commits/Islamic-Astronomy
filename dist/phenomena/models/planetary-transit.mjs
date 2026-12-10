import {
  hypot, n, clock, range, pick, color, scene, views, cached, planetaryView,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'position',controls:[pick('body','ดาวเคราะห์',[['Mercury','ดาวพุธ'],['Venus','ดาวศุกร์']]),range('position','แนวข้ามจานดวงอาทิตย์',-1.45,1.45,0,.01),range('impact','ระยะเยื้องศูนย์กลางจาน',0,1.5,.41,.01),views],
  guide:[['แนวการผ่านเห็นจากอวกาศ',{view:'space',position:-1.12}],['ดาวเคราะห์ปรากฏบนจาน',{view:'ground',position:0}],['ร่วมทิศวงในที่พลาดจานอาทิตย์',{view:'ground',impact:1.4}]],
  build(s,state,A){
    const m=scene('มุมมองพื้นโลกเป็นแนวผ่านสมมติ ส่วนวันจริงด้านล่างมาจาก Astronomy Engine ขนาดจุดดาวเคราะห์ขยายเพื่ออ่านง่าย');
    const radius=s.body==='Mercury'?.012:.055;
    if(s.view==='ground'){
      m.front=true;
      m.ball([0,1.38,0],1,color.sun,'จานดวงอาทิตย์',{unlit:true,depth:.04});
      m.ball([s.position,1.38+s.impact,.12],Math.max(.04,radius),0x111827,s.body,{unlit:true,depth:.12});
    } else planetaryView(m,A,state.time,s.body);
    const r=hypot(s.position,s.impact);
    m.metric('สถานะจาน',r>1+radius?'นอกจาน':r>1-radius?'กำลังสัมผัสขอบ':'อยู่บนจาน');
    const crossing=level=>level>s.impact?n(Math.sqrt(level**2-s.impact**2),4):'—';
    m.metric('สัมผัส I / IV · |x|',crossing(1+radius));m.metric('สัมผัส II / III · |x|',crossing(1-radius));
    const event=cached(['transit',s.body,+state.time].join(':'),()=>A.SearchTransit(s.body,state.time));
    m.metric('เหตุการณ์จริงถัดไป · เริ่ม / สูงสุด / สิ้นสุด',[event.start,event.peak,event.finish].map(t=>clock(t.date)).join(' / '));return m;
  },
};
