import {
  hypot, n, range, pick, color, scene, views, discOverlap,
} from '../phenomena-science.mjs';

export default {
  defaultView:'ground',
  spinner:'x',controls:[range('x','การผ่านหน้า',-3,3,0,.03),range('b','แนวผ่านห่างจากศูนย์กลาง',0,1.7,.4,.01),range('observer','เลื่อนผู้สังเกตในแนวขวาง',-1,1,0,.01),range('background','เลื่อนวัตถุหลังในแนวตั้ง',-.8,.8,0,.01),pick('ray','แนวสายตา',[['show','แสดง'],['hide','ซ่อน']]),pick('target','ชนิด',[['star','ดวงจันทร์บังดาวฤกษ์'],['planet','ดวงจันทร์บังดาวเคราะห์'],['asteroid','ดาวเคราะห์น้อยบังดาวฤกษ์']]),views],
  guide:[['เห็นวัตถุก่อนถูกบัง',{x:-1.8}],['การหายไปจากแนวสายตา',{x:0,b:.4}],['ย้ายไปนอกแนวพาดของเงา',{b:1.65}]],
  build(s){
    const m=scene('แบบจำลองแนวสายตาในสเกลเชิงมุม วัตถุทรงกลมและขอบเรียบ กราฟไม่รวมบรรยากาศหรือลวดลายภูเขาบนจันทร์');
    const radius=s.target==='asteroid'?.45:.95, source=s.target==='planet'?.16:.008;
    const y=s.b-.8*s.observer;
    const separation=y-s.background;
    const flux=x=>1-discOverlap(source,radius,hypot(x,separation));
    const moon=s.target!=='asteroid';
    if(s.view==='space'){
      const observer=[-2.8,s.observer*.5,0], target=[3,s.background,0];
      const atMiddle=observer[1]+(target[1]-observer[1])*2.8/5.8;
      m.ball(observer,.095,color.earth,'ผู้สังเกต',{unlit:true});
      m.ball(target,.135,color.sun,'วัตถุพื้นหลัง',{unlit:true,texture:s.target==='planet'?'jupiter':undefined});
      m.ball([0,atMiddle+separation,s.x],radius,color.moon,moon?'ดวงจันทร์':'ดาวเคราะห์น้อย',{texture:moon?'moon':undefined});
      if(s.ray==='show')m.line([observer,target],color.axis,.88);
    }else{
      m.front=true;
      m.ball([0,s.background,0],Math.max(.018,source),color.sun,'วัตถุพื้นหลัง',{unlit:true,depth:.08,texture:s.target==='planet'?'jupiter':undefined});
      m.ball([s.x,y,.44],radius,0x526070,moon?'ขอบดวงจันทร์':'ดาวเคราะห์น้อย',{unlit:true,depth:.17,texture:moon?'moon':undefined,shade:0x687685});
      m.line([[-2.85,y,.01],[2.85,y,.01]],color.guide,.28);
    }
    m.metric('ความสว่างของวัตถุพื้นหลังที่เหลือ',n(flux(s.x)*100)+'%');
    const d=radius+source>Math.abs(separation)?Math.sqrt((radius+source)**2-separation**2):NaN;
    m.metric('ตำแหน่งเริ่มหาย / เริ่มปรากฏ',Number.isFinite(d)?`${n(-d)} / ${n(d)} หน่วยจำลอง`:'ไม่ตัดแนวสายตา');
    m.plot=[['ความสว่างสัมพัทธ์',Array.from({length:90},(_,i)=>flux(-3+6*i/89))]];
    return m;
  },
};
