import {
  DAY_MS, n, scene, labelTime, instant, horizontal, angularDisc, views, timeSlide, cached,
  projectedPlanet, brightLimbAngle, planetaryView, AU,
} from '../phenomena-science.mjs';

export default {
  defaultView:'ground',
  timed:true,spinner:'offset',controls:[timeSlide(-250,250),views],
  guide:[['ช่วงความสว่างสูงสุดจากแบบจำลอง',{},'venusPeak'],['ช่วงมุมห่างมากที่สุด',{},'venusElongation'],['เปรียบเทียบเฟสจากพื้นโลก',{view:'ground'}]],
  build(s,state,A){
    const t=instant(state,s),m=scene('ตำแหน่งจริงตามเวลา ความสว่างใช้สมการ photometry ของ Astronomy Engine ซึ่งรวมระยะและเฟส');
    const d=projectedPlanet(A,t,'Venus');
    const observer=horizontal(A,'Venus',t,state.lat,state.lon);
    const sun=horizontal(A,'Sun',t,state.lat,state.lon);
    const phase=A.PairLongitude('Venus','Sun',t);
    if(s.view==='ground'){
      m.front=true;m.skyStyle='horizon';
      angularDisc(m,'ภาพขยายเฟสดาวศุกร์',d.info.phase_fraction,brightLimbAngle(observer,sun),'venus',.014,[1.45,.57,.04],.83);
      const height=Math.max(-2,Math.min(2,observer.altitude/30));
      m.line([[-2.65,0,0],[.12,0,0]]);
      m.line([[.25,-1.43,0],[.25,1.72,0]],0x678196,.32);
      m.ball([-1.3,height,0],.063,observer.altitude>=0?0xfff0ce:0x8d9aab,observer.altitude>=0?'ดาวศุกร์':'ดาวศุกร์ใต้ขอบฟ้า',{unlit:true});
      m.sky=Math.max(0,Math.min(.8,(sun.altitude+18)/45));
    }else planetaryView(m,A,t,'Venus');
    labelTime(m,t);
    m.metric('อันดับความสว่างปรากฏ',n(d.info.mag,3));m.metric('ส่วนสว่าง',n(d.info.phase_fraction*100)+'%');
    m.metric('มุมห่าง / ขนาดเชิงมุม',`${n(d.elong)}° / ${n(d.arcsec)}″`);
    m.metric('ระยะโลก–ดาวศุกร์',n(d.info.geo_dist,4)+' AU');
    m.metric('มุมเงย / มุมทิศ ณ พิกัด',`${n(observer.altitude)}° / ${n(observer.azimuth)}°`);
    m.metric('ตำแหน่งเทียบดวงอาทิตย์',phase<180?'ทางตะวันออกของดวงอาทิตย์ · ดาวเย็น':'ทางตะวันตกของดวงอาทิตย์ · ดาวรุ่ง');
    m.metric('ขอบฟ้า',observer.altitude>=0?'ตำแหน่งดาวศุกร์':'ดาวศุกร์ใต้ขอบฟ้า');
    const trend=cached('venus'+state.time.toISOString().slice(0,10),()=>Array.from({length:52},(_,i)=>projectedPlanet(A,new Date(+state.time+(i-26)*10*DAY_MS),'Venus')));
    m.plot=[['mag',trend.map(x=>x.info.mag)],['ระยะ AU',trend.map(x=>x.info.geo_dist)],['ขนาด ″',trend.map(x=>x.arcsec)],['ส่วนสว่าง %',trend.map(x=>x.info.phase_fraction*100)]];
    return m;
  },
};
