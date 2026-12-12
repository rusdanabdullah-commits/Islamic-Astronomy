import {seasonalEvents} from '../seasonal-events.mjs';
import {
  sin, cos, acos, rad, deg, unit, add, scale, vec, n,
  arc, color, scene, labelTime, instant, horizontal, views, solarDayRange,
} from '../phenomena-science.mjs';

export default {
  timed:true,quick:true,defaultView:'ground',spinner:'offset',controls:[solarDayRange,views],
  guide:seasonalEvents.map(([key,name])=>[name,{view:'ground'},key]),
  build(s,state,A) {
    const t=instant(state,s), m=scene('แกนโลกคงทิศในอวกาศ ขนาดโลกและระยะโคจรแสดงในคนละสเกล');
    const sun=A.SunPosition(t), eq=A.Equator('Sun',t,new A.Observer(0,0,0),true,true);
    m.ball([0,0,0],.54,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
    m.line(arc(2.62));const p=vec(sun.elon+180,0,2.62);
    const ob=rad(23.439);
    const ax=[sin(ob),cos(ob),0];
    m.ball(p,.86,color.earth,'โลก',{texture:'earth',tilt:-ob});
    m.atmosphere={center:p,radius:.9,density:.52};
    m.light=scale(unit(p),-1);
    m.line([add(p,scale(ax,-1.25)),add(p,scale(ax,1.25))],color.axis,1);
    for(const lat of [0,23.439,-23.439,66.561,-66.561]){
      const r=.87*cos(rad(lat)), offset=.87*sin(rad(lat));
      m.line(arc(r).map(([x,,z])=>add(p,[x*ax[1]+offset*ax[0],-x*ax[0]+offset*ax[1],z])),lat===0?0xffffff:color.guide,lat===0?.8:.33);
    }
    m.marks.push([add(p,scale(ax,1.23)),'ขั้วเหนือ']);
    const sub=scale(unit(p),-.88);
    m.ball(add(p,sub),.045,color.gold,'จุดใต้ดวงอาทิตย์',{unlit:true});
    const daylight=unit(sub), ring=arc(.876).map(([x,,z])=>add(p,[-daylight[2]*x,z,daylight[0]*x]));
    m.line(ring,0x7fabc9,.56);
    const lat=state.lat;
    const c=-Math.tan(rad(lat))*Math.tan(rad(eq.dec));
    const hours=c<=-1?24:c>=1?0:2*deg(acos(c))/15;
    labelTime(m,t);m.metric('เดคลิเนชันดวงอาทิตย์',n(eq.dec)+'°');
    m.metric('กลางวัน / กลางคืน ณ ละติจูดที่เลือก',`${n(hours)} / ${n(24-hours)} ชั่วโมง (เรขาคณิต)`);
    const dayAz=hours>0&&hours<24?deg(acos(Math.max(-1,Math.min(1,sin(rad(eq.dec))/cos(rad(lat)))))):null;
    m.metric('มุมทิศขึ้น / ตกในขอบฟ้าเรขาคณิต',dayAz==null?'ไม่มีจุดตัดขอบฟ้า':`${n(dayAz)}° / ${n(360-dayAz)}°`);
    m.metric('มุมเงยดวงอาทิตย์ที่เที่ยงจริง',n(90-Math.abs(lat-eq.dec))+'°');
    if(s.view==='ground'){
      const g=scene('เทียบมุมเงยและทางเดินดวงอาทิตย์ระหว่างวัน ณ ละติจูดที่เลือก');
      const observer=new A.Observer(state.lat,state.lon,0);
      const noon=A.SearchHourAngle('Sun',observer,0,new Date(+t-12*3600000)).time.date;
      const trajectory=Array.from({length:49},(_,i)=>horizontal(A,'Sun',new Date(+noon+(i-24)*1800000),state.lat,state.lon));
      const events=A.Seasons(t.getUTCFullYear());
      const closest=seasonalEvents.find(([key])=>Math.abs(events[key].date-t)<60000);
      g.diagram={kind:'seasons',trajectory,altitudes:trajectory.map(point=>point.altitude),hours,dayAz,noonAlt:90-Math.abs(lat-eq.dec),event:closest?.[1]};
      g.metrics=m.metrics;return g;
    }
    return m;
  },
};
