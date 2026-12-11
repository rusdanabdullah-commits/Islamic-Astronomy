import {relativeLongitude} from '../event-geometry.mjs';
import {
  unit, scale, vec, n, vector, pick, bodyNames, color, scene, labelTime,
  instant, horizontal, views, timeSlide, planets,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'offset',controls:[pick('body','วัตถุแรก',[['Moon','ดวงจันทร์'],['Venus','ดาวศุกร์'],...planets]),pick('other','วัตถุที่สอง',[['Venus','ดาวศุกร์'],['Sun','ดวงอาทิตย์'],['Jupiter','ดาวพฤหัสบดี'],['Moon','ดวงจันทร์'],['Mars','ดาวอังคาร'],['Saturn','ดาวเสาร์']]),timeSlide(-30,30),pick('rays','แนวสายตา',[['show','แสดง'],['hide','ซ่อน']]),views],
  guide:[['ค้นช่วงเข้าใกล้ปรากฏของคู่ที่เลือก',{},'closest'],['ดวงจันทร์ร่วมทิศกับดวงอาทิตย์',{body:'Moon',other:'Sun'},'newMoon'],['ดูทิศจากโลก',{view:'space'}],['เทียบขนาดมุมและขอบฟ้า',{view:'ground'}]],
  build(s,state,A){
    const t=instant(state,s),m=scene('ระยะบนฉากอวกาศย่อแยกตามวัตถุ ใช้ค่ามุมจากทิศทางจริง ณ วันที่เลือก');
    const a=A.GeoVector(s.body,t,true), b=A.GeoVector(s.other,t,true);
    const obs=[horizontal(A,s.body,t,state.lat,state.lon),horizontal(A,s.other,t,state.lat,state.lon)];
    const directions=obs.map(h=>vec(h.azimuth,h.altitude));
    const asVector=([x,y,z])=>({x,y,z});
    const separation=A.AngleBetween(...directions.map(asVector));
    const names=[s.body,s.other];
    if(s.view==='space'){
      const [x,,z]=vector(a), rotation=Math.atan2(-z,x);
      const twist=([x,y,z])=>[x*Math.cos(rotation)-z*Math.sin(rotation),y,x*Math.sin(rotation)+z*Math.cos(rotation)];
      m.light=twist(unit(vector(A.GeoVector('Sun',t,true))));
      m.ball([0,0,0],.5,color.earth,'โลก',{texture:'earth'});
      for(const [i,value] of [a,b].entries()){
        const p=scale(twist(unit(vector(value))),i?3.25:1.96), name=names[i];
        m.ball(p,name==='Sun'?.27:.19,i?color.gold:color.axis,bodyNames[name],{unlit:true,texture:name.toLowerCase()});
        if(s.rays==='show')m.line([[0,0,0],p],i?color.gold:color.axis,.85);
      }
    } else {
      const offset=Math.min(2.05,Math.max(0.04,separation*.043));
      m.skyStyle='horizon';
      m.sky=0;
      m.line([[-2.35,-.65,0],[2.35,-.65,0]],color.guide,.56);
      const spots=obs.map((h,i)=>[(i===0?-1:1)*offset,Math.max(-.81,Math.min(1.28,h.altitude/55)),.04]);
      for(const [i,spot] of spots.entries()){
        const texture=names[i].toLowerCase();
        m.ball(spot,names[i]==='Sun'?.16:.085,i?color.gold:color.axis,bodyNames[names[i]],{unlit:true,texture});
      }
      if(s.rays==='show'&&s.body!==s.other)m.line(spots,color.guide,.67);
      m.marks.push([[0,-1.12,0],`มุมห่าง ${n(separation,3)}°`]);
      m.hint='ตำแหน่งบนภาพฉายขยายมุมเพื่อแยกวัตถุ อ่านมุมห่างจริงจากตัวเลขใต้ฉาก';
    }
    labelTime(m,t);
    m.metric('มุมห่างที่ศูนย์กลางโลก',s.body===s.other?'เลือกวัตถุสองชนิดเพื่อเปรียบเทียบ':n(A.AngleBetween(a,b))+'°');
    m.metric('มุมห่างจากตำแหน่งผู้สังเกต',n(separation)+'°');
    m.metric('ผลต่างลองจิจูดสุริยวิถี',n(relativeLongitude(A,s.body,s.other,t))+'°');
    m.metric(`${bodyNames[s.body]} · มุมเงย / มุมทิศ`,`${n(obs[0].altitude)}° / ${n(obs[0].azimuth)}°`);
    m.metric(`${bodyNames[s.other]} · มุมเงย / มุมทิศ`,`${n(obs[1].altitude)}° / ${n(obs[1].azimuth)}°`);
    return m;
  },
};
