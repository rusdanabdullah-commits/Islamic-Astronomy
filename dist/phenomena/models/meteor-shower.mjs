import {
  sin, add, scale, vec, n, arc, range, pick, color, scene,
  labelTime, views, horizonDome,
} from '../phenomena-science.mjs';
import {meteorCalendar, showers} from '../meteor-catalog.mjs';

export default {
  timed:true,spinner:'position',controls:[pick('shower','ฝนดาวตก',Object.entries(showers).map(([k,v])=>[k,v.label])),range('position','ความคืบหน้าบนทางเดินจำลอง',0,100,30),range('light','แสงเมืองในฉาก (ระดับจำลอง)',0,9,1),range('moonlight','แสงจันทร์ในฉาก (%)',0,100,0),views],
  guide:[['ดูโลกตัดแนวเศษอนุภาค',{view:'space',position:58}],['เส้นดาวตกดูเหมือนย้อนไปหาจุดกระจายเดียว',{view:'ground',position:71}],['เปรียบเทียบฉากฟ้าสว่างจากเมืองและดวงจันทร์',{view:'ground',light:8,moonlight:80}]],
  build(s,state,A) {
    const m=scene('เส้นทางเป็นการทดลองทิศทาง ตำแหน่งดาวตกแต่ละดวงและจำนวนที่เห็นจริงไม่ได้พยากรณ์จากแบบจำลองนี้');
    const year=state.time.getUTCFullYear();
    const yearCatalog=meteorCalendar(year)||meteorCalendar(2027);
    const d=yearCatalog.rows.find(row=>row.id===s.shower);
    const site=new A.Observer(state.lat,state.lon,0);
    const t=state.time;
    const reference=A.VectorFromSphere({lat:d.dec,lon:d.ra,dist:1},t);
    const equator=A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(t),reference));
    const h=A.Horizon(t,site,equator.ra,equator.dec);
    if(s.view==='space') {
      m.ball([0,0,0],.5,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});m.line(arc(2.2));
      const earth=vec(s.position*3.6,0,2.2);
      m.ball(earth,.32,color.earth,'โลก',{texture:'earth'});
      m.atmosphere={center:earth,radius:.35,density:.65};
      m.light=scale(earth,-1);
      const trail=Array.from({length:100},(_,i)=>{
        const f=i/99*2*Math.PI;
        return [1+1.2*Math.cos(f),.78*sin(f),2.78*sin(f)];
      });
      m.line(trail,color.gold,.72);
      m.marks.push([[1.2,.65,2.2],'แนวธารสะเก็ด'],[[2.2,0,0],'จุดตัดวงโคจรจำลอง']);
      const grains=Array.from({length:130},(_,i)=>{
        const point=trail[(i*13+Math.round(s.position))%trail.length];
        return add(point,[.13*sin(i*2.3),.13*sin(i*7.1),.12*sin(i*4.1)]);
      });
      m.particles=[{points:grains,color:color.gold,size:.04}];
    }else{
      const radiant=vec(h.azimuth,h.altitude,2.2);
      m.ball(radiant,.06,color.axis,'จุดกระจาย',{unlit:true});
      horizonDome(m,2.45);
      const glare=Math.min(.93,s.light*.065+s.moonlight*.004);
      m.sky=glare*.63;m.skyStyle='horizon';
      if(h.altitude>0)for(let i=0;i<18;i++){
        const dest=vec(i*137.5,8+i*4,2.48);
        const contrast=(1-i/25)*(1-glare);
        if(contrast<.15) continue;
        const start=.28+s.position*.004;
        const delta=add(dest,scale(radiant,-1));
        const a=add(radiant,scale(delta,start)), b=add(radiant,scale(delta,Math.min(1,start+.28)));
        m.line([a,b],color.gold,contrast*.66);
        m.line([add(a,scale(add(b,scale(a,-1)),.7)),b],0xfff4da,contrast);
        (m.particles??=[{points:[],color:0xffecbe,size:.042}])[0].points.push(b);
      }
    }
    labelTime(m,state.time);m.metric('มุมเงยจุดกระจาย',n(h.altitude)+'°');
    m.metric('มุมทิศจุดกระจาย',n(h.azimuth)+'°');m.metric('ความเร็วเข้าสู่บรรยากาศโดยประมาณ',d.velocity+' กม./วินาที');
    m.metric('วัตถุต้นกำเนิดที่เชื่อมโยง',d.parent);
    m.metric(`ช่วงกิจกรรมตาม IMO ${yearCatalog.year}`,d.active);
    m.metric(`ZHR ตาม IMO ${yearCatalog.year}`,d.zhr+' ดวงต่อชั่วโมงในสภาพอ้างอิง');
    m.metric('การสังเกต',h.altitude>0?'จุดกระจายเหนือขอบฟ้า ตรวจแสงจันทร์และเวลาสูงสุดจาก IMO':'จุดกระจายยังอยู่ใต้ขอบฟ้า');
    return m;
  },
};
