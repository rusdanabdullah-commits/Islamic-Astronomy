import {relativeLongitude} from '../event-geometry.mjs';
import {
  unit, scale, vec, n, arc, vector, pick, color, scene, labelTime,
  instant, horizontal, views, timeSlide, planets,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'offset',controls:[pick('body','วัตถุแรก',[['Moon','ดวงจันทร์'],['Venus','ดาวศุกร์'],...planets]),pick('other','วัตถุที่สอง',[['Venus','ดาวศุกร์'],['Sun','ดวงอาทิตย์'],['Jupiter','ดาวพฤหัสบดี'],['Moon','ดวงจันทร์'],['Mars','ดาวอังคาร'],['Saturn','ดาวเสาร์']]),timeSlide(-30,30),pick('rays','แนวสายตา',[['show','แสดง'],['hide','ซ่อน']]),views],
  guide:[['ค้นช่วงเข้าใกล้ปรากฏของคู่ที่เลือก',{},'closest'],['ดวงจันทร์ร่วมทิศกับดวงอาทิตย์',{body:'Moon',other:'Sun'},'newMoon'],['ดูทิศจากโลก',{view:'space'}],['เทียบขนาดมุมและขอบฟ้า',{view:'ground'}]],
  build(s,state,A){
    const t=instant(state,s),m=scene('ระยะบนฉากอวกาศย่อแยกตามวัตถุ ใช้ค่ามุมจากทิศทางจริง ณ วันที่เลือก');
    const a=A.GeoVector(s.body,t,true), b=A.GeoVector(s.other,t,true);
    const obs=[horizontal(A,s.body,t,state.lat,state.lon),horizontal(A,s.other,t,state.lat,state.lon)];
    if(s.view==='space') m.ball([0,0,0],.54,color.earth,'โลก');else m.line(arc(2.42));
    for(const [i,value] of [a,b].entries()) {
      const p=s.view==='space'?scale(unit(vector(value)),i?3.25:2.32):vec(obs[i].azimuth,obs[i].altitude,2.45);
      m.ball(p,.17,i?color.gold:color.axis,i?s.other:s.body,{unlit:true});if(s.rays==='show')m.line([[0,0,0],p],i?color.gold:color.axis);
    }
    labelTime(m,t);
    m.metric('มุมห่างที่ศูนย์กลางโลก',s.body===s.other?'เลือกวัตถุสองชนิดเพื่อเปรียบเทียบ':n(A.AngleBetween(a,b))+'°');
    const [first,second]=obs.map(h=>{const [x,y,z]=vec(h.azimuth,h.altitude);return {x,y,z};});
    const site=A.AngleBetween(first,second);
    m.metric('มุมห่างจากตำแหน่งผู้สังเกต',n(site)+'°');
    m.metric('ผลต่างลองจิจูดสุริยวิถี',n(relativeLongitude(A,s.body,s.other,t))+'°');
    m.metric(`${s.body} · มุมเงย / มุมทิศ`,`${n(obs[0].altitude)}° / ${n(obs[0].azimuth)}°`);
    m.metric(`${s.other} · มุมเงย / มุมทิศ`,`${n(obs[1].altitude)}° / ${n(obs[1].azimuth)}°`);
    return m;
  },
};
