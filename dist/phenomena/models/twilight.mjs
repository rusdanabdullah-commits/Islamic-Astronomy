import {
  unit, vec, n, clock, range, pick, color, add, scale,
  scene, horizontal, earthGlobe, views, altitudeClass,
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
      const sun=vec(h.azimuth,h.altitude,3.28);
      const direction=unit(sun);
      earthGlobe(m,direction,[0,1,0]);
      for(const height of [0,.12,.24]){
        const center=[0,1.175+height,0];
        m.line([add(center,scale(direction,2.58)),center],height?color.gold:color.axis,height?.54:.78);
      }
      m.marks.push([[0,1.52,0],'ชั้นอากาศที่รับแสง']);
    }else{
      m.skyStyle='twilight';
      const y=.36+h.altitude*.057;
      const westOrEast=h.azimuth<180?'ขอบฟ้าด้านตะวันออก':'ขอบฟ้าด้านตะวันตก';
      m.line([[-3,.363,.012],[3,.363,.012]],color.axis,.7);
      m.marks.push([[-1.65,.47,0],s.mode==='local'?`มุมทิศ ${n(h.azimuth,0)}° ณ ขอบฟ้า`:westOrEast]);
      for(const tick of [0,-6,-12,-18]){
        const lineY=.36+tick*.057;
        m.line([[.75,lineY,0],[2.83,lineY,0]],color.guide,tick===0?.6:.33);
        if(tick) m.marks.push([[2.66,lineY,.02],`${tick}°`]);
      }
      m.ball([.82,y,.03],.105,h.altitude>=0?color.sun:0x987963,
        h.altitude>=0?'ดวงอาทิตย์':'ตำแหน่งดวงอาทิตย์ใต้ขอบฟ้า',{unlit:true,texture:h.altitude>=0?'sun':undefined});
      m.line([[.82,.36,0],[.82,y,0]],color.gold,.42);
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
