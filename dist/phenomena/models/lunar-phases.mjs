import {
  n, clock, DAY_MS, horizontal, brightLimbAngle, range, color, scene, labelTime, instant, lunarPhases, equatorialBody, angularDisc, lunarTrack,
  views,
} from '../phenomena-science.mjs';

export default {
  defaultView:'ground',
  timed:true,spinner:'offset',controls:[range('offset','วันจากวันเริ่มต้น',0,29.6,0,.1),views],
  guide:[['จันทร์ดับ',{},'newMoon'],['เสี้ยวข้างขึ้น',{offset:3.7,view:'ground'}],['ครึ่งดวงข้างขึ้น',{offset:7.4,view:'ground'}],['ค่อนดวงข้างขึ้น',{offset:11.1,view:'ground'}],['เต็มดวง',{offset:14.8,view:'ground'}],['ค่อนดวงข้างแรม',{offset:18.5,view:'ground'}],['ครึ่งดวงข้างแรม',{offset:22.1,view:'ground'}],['เสี้ยวข้างแรม',{offset:26,view:'ground'}]],
  build(s,state,A) {
    const t=instant(state,s),m=scene('แสงของดวงอาทิตย์ส่องครึ่งดวงจันทร์เสมอในแบบจำลอง ส่วนสว่างที่เห็นขึ้นกับมุมมองจากโลก');
    const {info,sun,site}=equatorialBody(A,m,t,state);
    m.light=sun;
    const phase=A.MoonPhase(t);
    if(s.view==='ground'){
      m.front=true;
      const sunAtSite=horizontal(A,'Sun',t,state.lat,state.lon);
      m.spheres.length=0;m.lines.length=0;m.marks.length=0;
      angularDisc(m,'ส่วนสว่างที่เห็นจากโลก',info.phase_fraction,brightLimbAngle(site,sunAtSite),'moon',.011,[0,0,0],.99);
    } else {
      m.line(lunarTrack(A,t),color.axis,.53);
    }
    labelTime(m,t);
    m.metric('ดิถีตามมุมเฟส',lunarPhases[Math.round(phase/45)%8]);m.metric('มุมเฟส',n(phase)+'°');
    m.metric('ส่วนที่สว่าง',n(info.phase_fraction*100)+'%');m.metric('มุมเงย / มุมทิศ',`${n(site.altitude)}° / ${n(site.azimuth)}°`);
    const observer=new A.Observer(state.lat,state.lon,0);
    const since=A.SearchMoonPhase(0,t,-31);
    const rises=A.SearchRiseSet('Moon',observer,1,t,2);
    const sets=A.SearchRiseSet('Moon',observer,-1,t,2);
    const civilDate=new Date(+t+7*3600000).toISOString().slice(0,10);
    const dayStart=new Date(civilDate+'T00:00:00+07:00');
    const sunset=A.SearchRiseSet('Sun',observer,-1,dayStart,1);
    const moonset=A.SearchRiseSet('Moon',observer,-1,dayStart,1);
    if(sunset){
      const sky=horizontal(A,'Moon',sunset.date,state.lat,state.lon);
      m.metric('ขณะดวงอาทิตย์ตก · มุมเงยจันทร์ / มุมห่าง',`${n(sky.altitude)}° / ${n(A.AngleFromSun('Moon',sunset))}°`);
      if(moonset)m.metric('เวลาจันทร์ตก − เวลาดวงอาทิตย์ตกในวันเดียวกัน',n((moonset.date-sunset.date)/60000,1)+' นาที');
    }
    m.metric('มุมห่างดวงอาทิตย์',n(A.AngleFromSun('Moon',t))+'°');
    m.metric('อายุจันทร์จากการร่วมทิศ',since?n((+t-+since.date)/DAY_MS)+' วัน':'—');
    m.metric('จันทร์ขึ้น / ตกถัดไป',`${rises?clock(rises.date):'—'} / ${sets?clock(sets.date):'—'}`);
    return m;
  },
};
