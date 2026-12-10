import {
  sin, rad, unit, vec, n, arc, clock, range, pick, color,
  scene, floorPlane, horizontal, earthGlobe, views, altitudeClass,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'solarAlt',
  controls:[range('solarAlt','มุมเงยดวงอาทิตย์ในการสาธิต',-24,8,-9,.1),pick('mode','ข้อมูล',[['demo','เลือกมุมเงย'],['local','ตามวัน เวลา และตำแหน่ง']]),pick('direction','ขอบฟ้าในฉากสาธิต',[['dusk','เย็น · ตะวันตก'],['dawn','เช้า · ตะวันออก']]),views],
  guide:[['สนธยาพลเรือน',{solarAlt:-4}],['สนธยาเดินเรือ',{solarAlt:-9}],['สนธยาดาราศาสตร์',{solarAlt:-15}],['กลางคืนทางดาราศาสตร์',{solarAlt:-19}],['แสงก่อนรุ่งที่ทิศตะวันออก',{solarAlt:-8,view:'ground',direction:'dawn'}]],
  build(s,state,A) {
    const m=scene('สีเป็นการสื่อความต่างของการกระเจิง ท้องฟ้าจริงขึ้นกับเมฆ ละออง และสภาพขอบฟ้า');
    const h=s.mode==='local'?horizontal(A,'Sun',state.time,state.lat,state.lon):{altitude:s.solarAlt,azimuth:s.direction==='dawn'?90:270};
    const brightness=Math.max(0,Math.min(1,(h.altitude+20)/23));
    m.sky=brightness;
    if(s.view==='space'){
      const sun=vec(h.azimuth,h.altitude,3.8);
      earthGlobe(m,unit(sun),[0,1,0]);
      for(let i=0;i<7;i++) m.line(arc(1.19+i*.019),color.gold,brightness*.56);
    }else{
      floorPlane(m);m.line([[-3,0,0],[3,0,0]],color.axis,1);
      m.ball(vec(h.azimuth,h.altitude,2.9),.19,color.sun,'ดวงอาทิตย์',{unlit:true});
      for(const a of [-6,-12,-18])m.line(arc(2.4,2.4*sin(rad(a))),0x9e7ba7,.36);
    }
    m.metric('มุมเงยดวงอาทิตย์',n(h.altitude)+'°');m.metric('ช่วงแสง',altitudeClass(h.altitude));
    if(s.mode==='local'){
      const observer=new A.Observer(state.lat,state.lon,0);
      for(const [label,a] of [['พลเรือน',-6],['เดินเรือ',-12],['ดาราศาสตร์',-18]]){
        const sunset=A.SearchAltitude('Sun',observer,-1,state.time,1.1,a);
        const dawn=A.SearchAltitude('Sun',observer,1,state.time,1.1,a);
        m.metric(`${label} · เช้า / เย็น ถัดจากเวลาที่เลือก`,`${dawn?clock(dawn.date):'—'} / ${sunset?clock(sunset.date):'—'}`);
      }
    }
    return m;
  },
};
