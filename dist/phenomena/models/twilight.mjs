import {n, clock, range, pick, scene, horizontal, altitudeClass} from '../phenomena-science.mjs';

export default {
  quick:true,diagramOnly:true,defaultView:'ground',timed:true,spinner:'solarAlt',
  controls:[
    pick('light','ลักษณะแสงรุ่ง',[['compare','เทียบสองลักษณะ'],['false','ฟัจญ์รุกาซิบ'],['true','ฟัจญ์รุศอดิก'],['natural','สนธยาตามมุมดวงอาทิตย์']]),
    range('solarAlt','มุมเงยดวงอาทิตย์ในฉากสนธยา (°)',-24,8,-9,.1),
    pick('mode','ข้อมูลฉากสนธยา',[['demo','เลือกมุมเงยดวงอาทิตย์'],['local','ตามวัน เวลา และตำแหน่ง']]),
    pick('direction','ขอบฟ้าในฉากสาธิต',[['dawn','เช้า · ตะวันออก'],['dusk','เย็น · ตะวันตก']]),
  ],
  guide:[
    ['เทียบแสงรุ่งสองแบบ',{light:'compare'}],
    ['ฟัจญ์รุกาซิบ',{light:'false'}],
    ['ฟัจญ์รุศอดิก',{light:'true'}],
    ['สนธยายามเย็น',{light:'natural', mode:'demo',direction:'dusk',solarAlt:-6}],
  ],
  build(s,state,A){
    const m=scene('เปรียบเทียบรูปทรงแสงก่อนรุ่งจากลักษณะที่อธิบายในหะดีษ การสังเกตและการกำหนดเวลาศาสนกิจอ้างอิงเกณฑ์ของแต่ละพื้นที่');
    if(s.light!=='natural'){
      m.diagram={kind:'dawn',light:s.light};
      m.metric('ฟัจญ์รุกาซิบ · الفجر الكاذب','แสงแคบพุ่งขึ้นจากขอบฟ้าในแนวตั้ง');
      m.metric('ฟัจญ์รุศอดิก · الفجر الصادق','แสงสว่างแผ่ออกตามแนวขอบฟ้าด้านตะวันออก เป็นสัญญาณเข้าสู่เวลาซุบฮฺตามหลักศาสนา');
      return m;
    }
    m.hint='สีและความเข้มของท้องฟ้าใช้สาธิตการกระเจิงของแสง สีที่สังเกตจริงขึ้นกับเมฆและสภาพบรรยากาศ';
    const h=s.mode==='local'?horizontal(A,'Sun',state.time,state.lat,state.lon):{altitude:s.solarAlt,azimuth:s.direction==='dawn'?90:270};
    m.diagram={kind:'twilight',altitude:h.altitude,direction:s.mode==='local'?`มุมทิศ ${n(h.azimuth,0)}°`:`ขอบฟ้าด้าน${s.direction==='dawn'?'ตะวันออก':'ตะวันตก'}`};
    m.metric('มุมเงยดวงอาทิตย์',n(h.altitude)+'°');
    m.metric('ช่วงแสง',altitudeClass(h.altitude));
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
