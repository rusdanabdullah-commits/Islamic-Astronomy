import {
  hypot, n, range, pick, color, scene, views, discOverlap, vec,
} from '../phenomena-science.mjs';

export default {
  spinner:'x',controls:[range('x','การผ่านหน้า',-3,3,0,.03),range('b','แนวผ่านห่างจากศูนย์กลาง',0,1.7,.4,.01),range('observer','เลื่อนผู้สังเกตในแนวขวาง',-1,1,0,.01),range('background','เลื่อนวัตถุหลังในแนวตั้ง',-.8,.8,0,.01),pick('ray','แนวสายตา',[['show','แสดง'],['hide','ซ่อน']]),pick('target','ชนิด',[['star','ดวงจันทร์บังดาวฤกษ์'],['planet','ดวงจันทร์บังดาวเคราะห์'],['asteroid','ดาวเคราะห์น้อยบังดาวฤกษ์']]),views],
  guide:[['เห็นวัตถุก่อนถูกบัง',{x:-1.8}],['การหายไปจากแนวสายตา',{x:0,b:.4}],['ย้ายไปนอกแนวพาดของเงา',{b:1.65}]],
  build(s){
    const m=scene('แบบจำลองแนวสายตาในสเกลเชิงมุม วัตถุทรงกลมและขอบเรียบ กราฟไม่รวมบรรยากาศหรือลวดลายภูเขาบนจันทร์');
    const radius=s.target==='asteroid'?.45:.95, source=s.target==='planet'?.16:.008;
    const y=s.b-.8*s.observer;
    const separation=y-s.background;
    const flux=x=>1-discOverlap(source,radius,hypot(x,separation));
    if(s.view==='space'){
      m.ball([-2.8,s.observer*.5,0],.22,color.earth,'ผู้สังเกต');
      m.ball([3,s.background,0],.16,color.sun,'วัตถุพื้นหลัง',{unlit:true});
      m.ball([0,y,s.x],radius*.72,color.moon,s.target==='asteroid'?'ดาวเคราะห์น้อย':'ดวงจันทร์');
      if(s.ray==='show')m.line([[-2.8,s.observer*.5,0],[3,s.background,0]],color.axis);
    }else{
      m.front=true;
      m.ball([0,s.background,0],Math.max(.07,source),color.sun,'วัตถุพื้นหลัง',{unlit:true,depth:.08});
      m.ball([s.x,y,.44],radius,0x404c60,'วัตถุที่บัง',{unlit:true,depth:.1});
    }
    if(s.footprint==='show'){
      const center=[2.32,1.25,-.28], r=.57;
      m.ball(center,r,color.earth,'โลก · แถบเงาสมมติ',{texture:'earth'});
      const halfWidth=Math.min(27,25*(radius+source));
      const middle=Math.max(-58,Math.min(58,(s.b-s.background)*25));
      for(const [lat,width] of [[middle,1],[middle-halfWidth,.5],[middle+halfWidth,.5]]){
        const band=Array.from({length:62},(_,i)=>vec(-60+120*i/61,lat,r+.018).map((value,j)=>value+center[j]));
        m.line(band,color.gold,width);
      }
      m.marks.push([[2.32,1.78,.1],'แถบสมมติสำหรับเทียบผู้สังเกต']);
    }
    m.metric('ความสว่างของวัตถุพื้นหลังที่เหลือ',n(flux(s.x)*100)+'%');
    const d=radius+source>Math.abs(separation)?Math.sqrt((radius+source)**2-separation**2):NaN;
    m.metric('ตำแหน่งเริ่มหาย / เริ่มปรากฏ',Number.isFinite(d)?`${n(-d)} / ${n(d)} หน่วยจำลอง`:'ไม่ตัดแนวสายตา');
    m.plot=[['ความสว่างสัมพัทธ์',Array.from({length:90},(_,i)=>flux(-3+6*i/89))]];
    return m;
  },
};
