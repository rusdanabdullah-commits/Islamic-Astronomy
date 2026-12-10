import {
  asin, deg, n, arc, clock, range, color, scene, labelTime, views,
  fullMoons, MOON,
} from '../phenomena-science.mjs';

export default {
  timed:true,controls:[range('month','ลำดับวันเพ็ญในปี',1,13,1),views],
  guide:[['เปรียบเทียบวันเพ็ญที่ไกลที่สุด',{},'farFull'],['เปรียบเทียบวันเพ็ญที่ใกล้ที่สุด',{},'nearFull']],
  build(s,state,A) {
    const m=scene('เปรียบเทียบวันเพ็ญจริงในปีเดียวกัน ขนาดจานแสดงสัมพันธ์กับมุมปรากฏ ระยะในอวกาศถูกย่อ');
    const full=fullMoons(A,state.time.getUTCFullYear());
    const selected=full[Math.min(s.month-1,full.length-1)], far=full.reduce((a,b)=>a.km>b.km?a:b), near=full.reduce((a,b)=>a.km<b.km?a:b);
    const size=e=>deg(2*asin(MOON/e.km))*60;
    if(s.view==='ground'){
      m.front=true;
      m.ball([-1.35,0,0],.85*size(near)/size(far),0xe5dece,'ใกล้ที่สุด',{unlit:true,texture:'moon'});
      m.ball([1.35,0,0],.85,0xc1c4cf,'ไกลที่สุด',{unlit:true,texture:'moon'});
    }else{
      m.ball([0,0,0],.55,color.earth,'โลก',{texture:'earth'});
      m.line(arc(2.6));m.ball([2.5*(selected.km/400000),0,0],.26,color.moon,'จันทร์วันเพ็ญ',{unlit:true,texture:'moon'});
    }
    labelTime(m,selected.time.date);m.metric('ระยะของวันเพ็ญที่เลือก',n(selected.km,0)+' กม.');
    m.metric('เส้นผ่านศูนย์กลางปรากฏ',n(size(selected))+'′');
    m.metric('เพ็ญใกล้ / ไกลที่สุด',`${clock(near.time.date)} · ${n(near.km,0)} กม. / ${clock(far.time.date)} · ${n(far.km,0)} กม.`);
    m.metric('ขนาดเพ็ญใกล้มากกว่าเพ็ญไกล',n((size(near)/size(far)-1)*100)+'%');
    m.plot=[['ระยะวันเพ็ญ กม.',full.map(f=>f.km)]];
    return m;
  },
};
