import {
  asin, deg, n, clock, range, color, scene, labelTime, views, cached,
  fullMoons, MOON,
} from '../phenomena-science.mjs';

export default {
  defaultView:'ground',
  timed:true,controls:[range('month','ลำดับวันเพ็ญในปี',1,13,1),views],
  guide:[['เปรียบเทียบวันเพ็ญที่ไกลที่สุด',{},'farFull'],['เปรียบเทียบวันเพ็ญที่ใกล้ที่สุด',{},'nearFull']],
  build(s,state,A) {
    const m=scene('เปรียบเทียบวันเพ็ญจริงในปีเดียวกัน ขนาดจานแสดงสัมพันธ์กับมุมปรากฏ ระยะในอวกาศถูกย่อ');
    const full=fullMoons(A,state.time.getUTCFullYear());
    const selected=full[Math.min(s.month-1,full.length-1)], far=full.reduce((a,b)=>a.km>b.km?a:b), near=full.reduce((a,b)=>a.km<b.km?a:b);
    const apsides=cached('apsides:'+selected.time.date.toISOString().slice(0,10),()=>{
      const plus=A.SearchLunarApsis(new Date(+selected.time.date-29*86400000));
      const series=[plus];
      for(let i=1;i<5;i++)series.push(A.NextLunarApsis(series.at(-1)));
      return [0,1].map(kind=>series.filter(apsis=>apsis.kind===kind)
        .reduce((a,b)=>Math.abs(a.time.date-selected.time.date)<Math.abs(b.time.date-selected.time.date)?a:b));
    });
    const size=e=>deg(2*asin(MOON/e.km))*60;
    if(s.view==='ground'){
      m.front=true;
      m.line([[-2.35,-1.06,0],[2.35,-1.06,0]],color.guide,.43);
      m.ball([-1.35,0,0],.85*size(near)/size(far),0xe5dece,'ใกล้ที่สุด',{texture:'moon',disc:true,illumination:{fraction:1,angle:0,earthshine:.028}});
      m.ball([1.35,0,0],.85,0xc1c4cf,'ไกลที่สุด',{texture:'moon',disc:true,illumination:{fraction:1,angle:0,earthshine:.028}});
    }else{
      m.ball([0,0,0],.55,color.earth,'โลก',{texture:'earth'});
      const [perigee,apogee]=apsides.map(event=>event.dist_km);
      const a=(perigee+apogee)*.5, c=(apogee-perigee)*.5, b=Math.sqrt(a*a-c*c);
      const scale=2.6/apogee;
      const orbit=Array.from({length:97},(_,i)=>{
        const angle=i*Math.PI/48;
        return [scale*(a*Math.cos(angle)-c),0,scale*b*Math.sin(angle)];
      });
      m.line(orbit,color.guide,.87);
      for(const [x,label] of [[perigee,'จุดใกล้โลก'],[-apogee,'จุดไกลโลก']]){
        m.ball([x*scale,0,0],.06,color.axis,label,{unlit:true});
      }
      const cosine=Math.max(-1,Math.min(1,(a-selected.km)/c));
      const phi=Math.acos(cosine);
      m.ball([scale*(a*Math.cos(phi)-c),0,scale*b*Math.sin(phi)],.24,color.moon,'ตำแหน่งเทียบตามระยะวันเพ็ญ',{texture:'moon'});
    }
    labelTime(m,selected.time.date);m.metric('ระยะของวันเพ็ญที่เลือก',n(selected.km,0)+' กม.');
    m.metric('เส้นผ่านศูนย์กลางปรากฏ',n(size(selected))+'′');
    m.metric('เพ็ญใกล้ / ไกลที่สุด',`${clock(near.time.date)} · ${n(near.km,0)} กม. / ${clock(far.time.date)} · ${n(far.km,0)} กม.`);
    for(const [label,event] of [['จุดใกล้โลกใกล้รอบนี้',apsides[0]],['จุดไกลโลกใกล้รอบนี้',apsides[1]]])m.metric(label,`${clock(event.time.date)} · ${n(event.dist_km,0)} กม.`);
    m.metric('ขนาดเพ็ญใกล้มากกว่าเพ็ญไกล',n((size(near)/size(far)-1)*100)+'%');
    m.plot=[['ระยะวันเพ็ญ กม.',full.map(f=>f.km)]];
    return m;
  },
};
