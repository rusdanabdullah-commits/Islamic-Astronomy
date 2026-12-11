import {
  sin, cos, hypot, rad, vec, n, range, pick, add, scale, color, scene,
} from '../phenomena-science.mjs';

export default {
  spinner:'phase',controls:[range('phase','มุมห่างจันทร์กับดวงอาทิตย์',0,360,0),range('distance','ระยะจันทร์ (พัน กม.)',356,407,384),range('solarDirection','มุมดวงอาทิตย์เทียบฉาก (°)',0,359,0),range('rotation','หมุนโลกเพื่อเทียบตำแหน่งชายฝั่ง (°)',0,359,0),pick('vectors','เวกเตอร์แรงไทดัล',[['hide','ซ่อน'],['show','แสดง']])],
  guide:[['น้ำเกิดใกล้แนวร่วมทิศ',{phase:0}],['น้ำตายใกล้แนวตั้งฉาก',{phase:90}],['ผลของระยะที่น้อยลง',{distance:356}]],
  build(s) {
    const m=scene('นี่คือไทด์สมดุลตามแรงโน้มถ่วง รูปร่างขยายให้เห็นง่าย ไม่มีเส้นชายฝั่งหรือการทำนายระดับน้ำท้องถิ่น');
    const moon=vec(s.phase+s.solarDirection,0,2.45), sun=vec(s.solarDirection,0,3.85);
    m.ball([0,0,0],.85,color.earth,'โลก',{texture:'earth',rotation:rad(s.rotation)});
    m.ball(moon,.25,color.moon,'ดวงจันทร์',{texture:'moon'});m.ball(sun,.43,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
    m.light=sun;
    const weight=(384/s.distance)**3;
    m.tidalSurface={base:1.02,amplitude:.16,moonWeight:weight,sunWeight:.46,moon:vec(s.phase+s.solarDirection),sun:vec(s.solarDirection)};
    const harmonic=angle=>(3*cos(rad(angle))**2-1)/2;
    const displacement=theta=>weight*harmonic(theta-s.phase-s.solarDirection)+.46*harmonic(theta-s.solarDirection);
    const points=Array.from({length:100},(_,i)=>{
      const theta=i*360/99;
      const r=m.tidalSurface.base+m.tidalSurface.amplitude*displacement(theta);
      return vec(theta,0,r);
    });
    m.line(points,color.axis,.9);
    m.marks.push([[0,.56,1.01],'ผิวน้ำสมดุลที่ขยาย']);
    if(s.vectors==='show')for(let i=0;i<12;i++){
      const theta=i*30, value=displacement(theta);
      const start=vec(theta,0,.92), end=vec(theta,0,.92+.29*value);
      m.line([start,end],value>=0?color.gold:color.guide,1);
      const wing=vec(theta+90,0,.045);
      m.line([add(scale(add(end,start),.5),wing),end,add(scale(add(end,start),.5),scale(wing,-1))],value>=0?color.gold:color.guide,1);
    }
    m.metric('ผลไทดัลดวงอาทิตย์เทียบจันทร์ ณ ระยะนี้',n(.46/weight*100)+'%');
    m.metric('แรงไทดัลจันทร์เทียบระยะ 384,000 กม.',n(weight,3)+' เท่า');
    m.metric('แอมพลิจูดไทด์สมดุลสัมพัทธ์',n(hypot(weight*cos(2*rad(s.phase))+.46,weight*sin(2*rad(s.phase))),3));
    m.metric('ใกล้ลักษณะ',Math.abs(cos(rad(s.phase)))>Math.SQRT1_2?'น้ำเกิด':'น้ำตาย');
    return m;
  },
};
