import {
  DAY_MS, unit, dot, n, vector, clock, pick, planets, color, scene, bodyNames,
  labelTime, instant, horizontal, views, timeSlide, cached, projectedPlanet, planetaryView, AU,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'offset',controls:[pick('body','ดาวเคราะห์วงนอก',planets),timeSlide(-75,75),views],
  guide:[['ค้นตำแหน่งตรงข้ามครั้งถัดไป',{},'opposition'],['ดูเส้นถอยหลังปรากฏ',{view:'ground'}]],
  build(s,state,A) {
    const t=instant(state,s),m=scene('วงอ้างอิงในอวกาศใช้ระยะเฉลี่ย ตำแหน่งและการถอยหลังปรากฏคำนวณจาก ephemeris');
    const d=projectedPlanet(A,t,s.body);
    if(s.view==='ground') {
      const ref=unit(vector(A.GeoVector(s.body,state.time,true)));
      const right=unit([-ref[2],0,ref[0]]);
      const up=unit([right[2]*ref[1],right[0]*ref[2]-right[2]*ref[0],-right[0]*ref[1]]);
      const projection=v=>{
        const dir=unit(vector(v));
        return [dot(dir,right)*2.55,-dot(dir,up)*2.28,0];
      };
      const path=cached(['opposition-track',s.body,+state.time].join(':'),()=>Array.from({length:61},(_,i)=>projection(A.GeoVector(s.body,new Date(+state.time+(i-30)*2.5*DAY_MS),true))));
      m.line([[-2.25,0,0],[2.25,0,0]],color.guide,.32);
      m.line([[0,-1.6,0],[0,1.6,0]],color.guide,.32);
      const extent=Math.max(.001,...path.map(([x,y])=>Math.max(Math.abs(x)/2,Math.abs(y)/1.35)));
      const fit=([x,y,z])=>[x/extent,y/extent,z];
      m.line(path.map(fit),color.axis,.93);
      for(let i=0;i<path.length;i+=6)m.ball(fit(path[i]),.027,color.guide,'',{unlit:true});
      m.ball(fit(projection(d.geo)),.077,color.gold,bodyNames[s.body],{unlit:true,texture:s.body.toLowerCase()});
      m.hint='จุดดาวฉายเทียบทิศจากศูนย์กลางโลกเมื่อวันอ้างอิง จุดเล็กห่างกัน 15 วันตามแนวเดินของดาว ลองเลื่อนเวลาแล้วตามจุดดาวผ่านช่วงที่ย้อนทิศ';
    }else planetaryView(m,A,t,s.body);
    labelTime(m,t);m.metric('มุมห่างจากดวงอาทิตย์',n(d.elong)+'°');
    m.metric('ระยะจากโลก / ขนาดเชิงมุม',`${n(d.info.geo_dist,4)} AU / ${n(d.arcsec)}″`);
    m.metric('อันดับความสว่างจากแบบจำลอง',n(d.info.mag));
    m.metric('มุมเงย ณ พิกัด',n(horizontal(A,s.body,t,state.lat,state.lon).altitude)+'°');
    const site=new A.Observer(state.lat,state.lon,0);
    const rising=A.SearchRiseSet(s.body,site,1,t,1.1), setting=A.SearchRiseSet(s.body,site,-1,t,1.1);
    m.metric('ขึ้น / ตกครั้งถัดไป',`${rising?clock(rising.date):'—'} / ${setting?clock(setting.date):'—'}`);
    return m;
  },
};
