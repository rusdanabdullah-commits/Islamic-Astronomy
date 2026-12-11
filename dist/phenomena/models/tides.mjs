import {n, range, scene, rad} from '../phenomena-science.mjs';

const lunarPeriod=12.4206;
const solarPeriod=12;
const lunarRate=2*Math.PI/lunarPeriod;
const solarRate=2*Math.PI/solarPeriod;

export function tideAt(hour,phase,distance){
  const moon=.76*(384/distance)**3, sun=.35;
  const a=lunarRate*hour, b=solarRate*hour+2*rad(phase);
  return {
    level:moon*Math.cos(a)+sun*Math.cos(b),
    rate:-moon*lunarRate*Math.sin(a)-sun*solarRate*Math.sin(b),
  };
}

export default {
  quick:true, diagramOnly:true,defaultView:'ground', spinner:'hour',
  controls:[
    range('hour','เวลาในฉาก (ชั่วโมง)',0,24,0,.05),
    range('phase','มุมระหว่างดวงอาทิตย์กับดวงจันทร์ (°)',0,360,0,1),
    range('distance','ระยะโลก–จันทร์ (พัน กม.)',356,407,384),
  ],
  guide:[
    ['น้ำขึ้นสูง · น้ำเกิด',{hour:0,phase:0,distance:384}],
    ['น้ำกำลังลง',{hour:3.1,phase:0,distance:384}],
    ['น้ำลงต่ำ · น้ำเกิด',{hour:6.2,phase:0,distance:384}],
    ['น้ำขึ้นสูง · น้ำตาย',{hour:0,phase:90,distance:384}],
  ],
  build(s){
    const m=scene('ชายฝั่งสมมติใช้คาบองค์ประกอบดวงจันทร์และดวงอาทิตย์เพื่อเทียบช่วงน้ำสูง–ต่ำ ตัวเลขเป็นหน่วยสาธิตและครอบคลุม 24 ชั่วโมงจำลอง');
    const {level,rate}=tideAt(s.hour,s.phase,s.distance);
    const samples=Array.from({length:193},(_,i)=>tideAt(i/8,s.phase,s.distance).level);
    const low=Math.min(...samples), high=Math.max(...samples);
    const status=Math.abs(rate)<.065?(level>0?'ใกล้ระดับสูงสุด':'ใกล้ระดับต่ำสุด'):rate>0?'น้ำกำลังขึ้น':'น้ำกำลังลง';
    m.diagram={kind:'tides',level,hour:s.hour,samples,status,phase:s.phase};
    m.metric('สภาพ ณ เวลาที่เลือก',status);
    m.metric('ระดับเทียบเส้นอ้างอิง',`${level>=0?'+':''}${n(level)} หน่วยสาธิต`);
    m.metric('ช่วงห่างระดับสูงสุด–ต่ำสุดใน 24 ชม.',`${n(high-low)} หน่วยสาธิต`);
    m.metric('แนวแรงไทดัล',Math.abs(Math.cos(rad(s.phase)))>.707?'ใกล้น้ำเกิด · ช่วงระดับน้ำกว้าง':'ใกล้น้ำตาย · ช่วงระดับน้ำแคบ');
    return m;
  },
};
