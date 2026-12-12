import {
  DAY_MS, vec, n, range, pick, color, scene, labelTime,
  horizonDome, traceHorizon, horizontalCourse, views, cached,
} from '../phenomena-science.mjs';

export default {
  timed:true, spinner:'offset', controls:[range('offset','วันในปี',0,364,0),range('hour','เวลาไทย (ชั่วโมงทศนิยม)',5,18,12,.25),pick('factor','ปัจจัย',[['both','แกนเอียงและวงโคจรรี'],['tilt','แกนเอียงอย่างเดียว'],['orbit','วงโคจรรีอย่างเดียว'],['none','ปิดทั้งสอง']]),pick('track','เส้นแอนาเล็มมา',[['show','แสดง'],['hide','ซ่อน']]),views],
  guide:[['เปิดทั้งสองปัจจัย',{factor:'both'}],['แยกผลของแกนเอียง',{factor:'tilt'}],['แยกผลของวงโคจรรี',{factor:'orbit'}]],
  build(s,state,A) {
    const m=scene('เส้นลากผ่านจุดสังเกตเวลาไทยเดิมตลอดปี ตำแหน่งผู้สังเกตและเวลาเลือกได้');
    const year=state.time.getUTCFullYear(), start=Date.UTC(year,0,1)+(s.hour-7)*3600000;
    const track=cached(['analemma',year,s.hour,s.factor,state.lat,state.lon].join(':'),()=>Array.from({length:74},(_,i)=>horizontalCourse(A,new Date(start+i*5*DAY_MS),state.lat,state.lon,['both','tilt'].includes(s.factor),['both','orbit'].includes(s.factor))));
    const eot=f=>{const hrs=(s.hour-7)*15;return ((f.hour-(hrs+state.lon-180)+540)%360-180)*4;};
    const path=h=>s.view==='space'?vec(h.azimuth,h.altitude,2.6):[eot(h)*.105,h.dec*.066,0];
    if(s.view==='space'){
      horizonDome(m,2.6);
      if(s.track==='show')traceHorizon(m,track,2.6);
    } else {
      for(const minutes of [-20,-10,0,10,20]){
        const x=minutes*.105;
        m.line([[x,-1.75,0],[x,1.75,0]],color.guide,minutes===0?.74:.24);
      }
      for(const dec of [-20,-10,0,10,20]){
        const y=dec*.066;
        m.line([[-2.1,y,0],[2.1,y,0]],color.guide,dec===0?.74:.24);
      }
      m.marks.push([[1.52,-1.55,0],'สมการเวลา (นาที)'],[[-1.53,1.56,0],'เดคลิเนชัน (°)']);
      if(s.track==='show')m.line(track.map(path),color.axis,1);
    }
    const t=new Date(start+s.offset*DAY_MS), h=horizontalCourse(A,t,state.lat,state.lon,['both','tilt'].includes(s.factor),['both','orbit'].includes(s.factor));
    m.ball(path(h),.105,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
    labelTime(m,t);
    m.metric('มุมเงย / มุมทิศ',`${n(h.altitude)}° / ${n(h.azimuth)}°`);
    m.metric('เดคลิเนชัน',n(h.dec)+'°');
    m.metric('สมการเวลา · เวลาจริงลบเวลาเฉลี่ย',n(eot(h))+' นาที');
    m.plot=[['เดคลิเนชัน °',track.map(x=>x.dec)],['สมการเวลา นาที',track.map(eot)],['มุมเงย °',track.map(x=>x.altitude)],['มุมทิศ °',track.map(x=>x.azimuth)]];
    return m;
  },
};
