import {
  DAY_MS, unit, dot, n, vector, clock, pick, planets, color, scene,
  labelTime, instant, horizontal, views, timeSlide, cached, projectedPlanet, planetaryView, AU,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'offset',controls:[pick('body','ดาวเคราะห์วงนอก',planets),timeSlide(-75,75),views],
  guide:[['ค้นตำแหน่งตรงข้ามครั้งถัดไป',{},'opposition'],['ดูเส้นถอยหลังปรากฏ',{view:'ground'}]],
  build(s,state,A) {
    const t=instant(state,s),m=scene('วงอ้างอิงในอวกาศใช้ระยะเฉลี่ย ตำแหน่งและการถอยหลังปรากฏคำนวณจาก ephemeris');
    const d=projectedPlanet(A,t,s.body);
    planetaryView(m,A,t,s.body);
    if(s.view==='ground') {
      const ref=unit(vector(d.geo)), right=unit([-ref[2],0,ref[0]]);
      const path=cached(['opposition',s.body,+state.time].join(':'),()=>Array.from({length:40},(_,i)=>unit(vector(A.GeoVector(s.body,new Date(+state.time+(i-20)*3*DAY_MS),true)))));
      m.line(path.map(v=>[dot(v,right)*4, (v[1]-ref[1])*4+1.5,0]),color.axis,1);
      m.ball([0,1.5,0],.11,color.gold,'ตำแหน่งเทียบพื้นหลัง',{unlit:true});
    }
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
