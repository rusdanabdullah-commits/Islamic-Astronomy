import {
  DAY_MS, n, scene, labelTime, instant, horizontal, angularDisc, views, timeSlide, cached,
  projectedPlanet, planetaryView, AU,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'offset',controls:[timeSlide(-250,250),views],
  guide:[['ช่วงความสว่างสูงสุดจากแบบจำลอง',{},'venusPeak'],['ช่วงมุมห่างมากที่สุด',{},'venusElongation'],['เปรียบเทียบเฟสจากพื้นโลก',{view:'ground'}]],
  build(s,state,A){
    const t=instant(state,s),m=scene('ตำแหน่งจริงตามเวลา ความสว่างใช้สมการ photometry ของ Astronomy Engine ซึ่งรวมระยะและเฟส');
    planetaryView(m,A,t,'Venus');
    const d=projectedPlanet(A,t,'Venus');
    if(s.view==='ground') angularDisc(m,'เฟสดาวศุกร์',d.info.phase_fraction);
    labelTime(m,t);
    m.metric('อันดับความสว่างปรากฏ',n(d.info.mag,3));m.metric('ส่วนสว่าง',n(d.info.phase_fraction*100)+'%');
    m.metric('มุมห่าง / ขนาดเชิงมุม',`${n(d.elong)}° / ${n(d.arcsec)}″`);
    m.metric('ระยะโลก–ดาวศุกร์',n(d.info.geo_dist,4)+' AU');
    m.metric('มุมเงย ณ พิกัด',n(horizontal(A,'Venus',t,state.lat,state.lon).altitude)+'°');
    const trend=cached('venus'+state.time.toISOString().slice(0,10),()=>Array.from({length:52},(_,i)=>projectedPlanet(A,new Date(+state.time+(i-26)*10*DAY_MS),'Venus')));
    m.plot=[['mag',trend.map(x=>x.info.mag)],['ระยะ AU',trend.map(x=>x.info.geo_dist)],['ขนาด ″',trend.map(x=>x.arcsec)],['ส่วนสว่าง %',trend.map(x=>x.info.phase_fraction*100)]];
    return m;
  },
};
