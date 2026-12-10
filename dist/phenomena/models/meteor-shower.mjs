import {
  sin, add, scale, vec, n, arc, range, pick, color, scene,
  labelTime, views, showers,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'position',controls:[pick('shower','ฝนดาวตก',Object.entries(showers).map(([k,v])=>[k,v.label])),range('position','ความคืบหน้าบนทางเดินจำลอง',0,100,30),views],
  guide:[['ดูโลกตัดแนวเศษอนุภาค',{view:'space',position:58}],['เส้นดาวตกดูเหมือนย้อนไปหารังสีจุดเดียว',{view:'ground',position:71}]],
  build(s,state,A) {
    const m=scene('เส้นทางเป็นการทดลองทิศทาง ตำแหน่งดาวตกแต่ละดวงและจำนวนที่เห็นจริงไม่ได้พยากรณ์จากแบบจำลองนี้');
    const d=showers[s.shower];
    const site=new A.Observer(state.lat,state.lon,0);
    const h=A.Horizon(state.time,site,d.ra/15,d.dec);
    if(s.view==='space') {
      m.ball([0,0,0],.5,color.sun,'ดวงอาทิตย์',{unlit:true});m.line(arc(2.2));
      m.ball(vec(s.position*3.6,0,2.2),.32,color.earth,'โลก');
      for(let i=0;i<17;i++)m.line([[-2.8,.45*sin(i*2.4),-1.4+i*.14],[2.8,.45*sin(i*2.4),1.2+i*.14]],color.gold,.45);
    }else{
      const radiant=vec(h.azimuth,h.altitude,2.2);
      m.ball(radiant,.06,color.axis,'จุดกระจาย',{unlit:true});
      m.line(arc(2.2));
      if(h.altitude>0)for(let i=0;i<14;i++){
        const dest=vec(i*137.5,8+i*5,2.48);
        m.line([add(radiant,scale(add(dest,scale(radiant,-1)),.38+s.position*.002)),dest],color.gold,.75);
      }
    }
    labelTime(m,state.time);m.metric('มุมเงยจุดกระจาย',n(h.altitude)+'°');
    m.metric('มุมทิศจุดกระจาย',n(h.azimuth)+'°');m.metric('ความเร็วเข้าสู่บรรยากาศโดยประมาณ',d.velocity+' กม./วินาที');
    m.metric('การสังเกต',h.altitude>0?'จุดกระจายเหนือขอบฟ้า ตรวจแสงจันทร์และเวลาสูงสุดจาก IMO':'จุดกระจายยังอยู่ใต้ขอบฟ้า');
    return m;
  },
};
