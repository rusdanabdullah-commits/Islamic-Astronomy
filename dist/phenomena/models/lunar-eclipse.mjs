import {
  hypot, rad, n, arc, range, color, scene, views, xAt, zAt,
  discOverlap,
} from '../phenomena-science.mjs';

export default {
  defaultView:'ground',
  controls:[range('x','ตำแหน่งตามแนวโคจร (รัศมีเงามืด)',-3,3,0,.02),range('node','เยื้องจากศูนย์เงา',0,1.85,0,.01),range('tilt','ความเอียงแนวผ่านเงา',0,12,5.145,.005),views],
  guide:[['เต็มดวง', {x:0,node:.15,view:'ground'}],['บางส่วน',{x:0,node:1.09,view:'ground'}],['เงามัว',{x:0,node:1.62,view:'space'}],['ออกจากเงา',{x:2.3,node:0,view:'space'}]],
  build(s) {
    const m=scene('กรวยเงาแสดงเชิงเรขาคณิต โดยย่อระยะและขยายหน้าตัดเงา');
    const moonRadius=.38, umbra=1, penumbra=1.56;
    const y=s.node+s.x*Math.tan(rad(s.tilt));
    const r=hypot(s.x,y);
    const c=r+moonRadius<=umbra?'เต็มดวง':r<umbra+moonRadius?'บางส่วน':r<penumbra+moonRadius?'เงามัว':'พ้นเงา';
    const moonColor=c==='เต็มดวง'?0x95442d:c==='บางส่วน'?0xada090:0xece7d9;
    if(s.view==='ground'){
      m.front=true;
      m.frontZoom=.78;
      m.line(arc(penumbra).map(([x,,z])=>[x,z,0]),color.gold);
      m.line(arc(umbra).map(([x,,z])=>[x,z,0]),0xa085e0);
      m.marks.push([[0,penumbra+.11,0],'ขอบเงามัว'],[[-.74,-.9,0],'ขอบเงามืด']);
      m.ball([s.x,y,.05],moonRadius,0xf0e5da,'ดวงจันทร์',{texture:'moon',disc:true,eclipse:{center:[s.x,y],radii:[umbra,penumbra]}});
      for(let row=-.35;row<=.35;row+=.045) {
        const reach=Math.sqrt(moonRadius**2-row**2);
        let run=[];
        for(let v=-reach;v<=reach;v+=.026){
          if(hypot(s.x+v,y+row)<umbra)run.push([s.x+v,y+row,.09]);
          else if(run.length){m.line(run,0x733e43);m.lines.at(-1).fallback=true;run=[];}
        }
        if(run.length){m.line(run,0x733e43);m.lines.at(-1).fallback=true;}
      }
    }else{
      m.light=[-1,0,0];
      m.ball([-3.04,0,0],.59,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
      m.ball([-1.35,0,0],1.17,color.earth,'โลก',{texture:'earth'});
      m.atmosphere={center:[-1.35,0,0],radius:1.21,density:.55};
      m.marks.push([[.92,.85,0],'เงามืด'],[[1.55,-1.4,0],'เงามัว']);
      for(const off of [-.45,.45]){
        m.line([[-2.54,off,0],[-1.8,off,0]],color.gold,.56);
      }
      for(const [size,col] of [[umbra,0xa085e0],[penumbra,color.gold]]){
        const a=arc(size).map(([x,,z])=>[2,z,x]);m.line(a,col);
        for(let i=0;i<64;i+=8)m.line([[-1.13,1.145*zAt(i),1.145*xAt(i)],a[i]],col,.47);
      }
      m.line([[2,0,-3.2],[2,0,3.2]],color.guide,.6);
      if(s.tilt>0){const node=-s.node/Math.tan(rad(s.tilt));if(Math.abs(node)<3.2)m.ball([2,0,node],.055,color.axis,'จุดตัดกับระนาบอ้างอิง');}
      m.line([[2,s.node-3*Math.tan(rad(s.tilt)),-3],[2,s.node+3*Math.tan(rad(s.tilt)),3]],color.axis);
      m.ball([2,y,s.x],moonRadius,moonColor,'ดวงจันทร์',{texture:'moon',shade:moonColor});
    }
    m.metric('ประเภทที่ตำแหน่งนี้',c);m.metric('ส่วนจานที่เข้าเงามืด',`${n(discOverlap(moonRadius,umbra,r)*100)}%`);
    const contacts=[['P1','P4',penumbra+moonRadius],['U1','U4',umbra+moonRadius],['U2','U3',umbra-moonRadius]];
    const slope=Math.tan(rad(s.tilt)), nearest=-s.node*slope/(1+slope*slope);
    m.metric('จุดใกล้แกนที่สุด',n(nearest));
    for(const [begin,end,limit] of contacts) {
      const term=(1+slope*slope)*limit*limit-s.node*s.node;
      m.metric(`${begin} / ${end} · ตำแหน่งจำลอง`,term<0?'ไม่มี':`${n(nearest-Math.sqrt(term)/(1+slope*slope))} / ${n(nearest+Math.sqrt(term)/(1+slope*slope))}`);
    }
    return m;
  },
};
