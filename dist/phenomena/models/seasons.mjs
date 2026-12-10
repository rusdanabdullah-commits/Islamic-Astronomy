import {
  sin, cos, acos, rad, deg, unit, add, scale, vec, n,
  arc, color, scene, labelTime, instant, floorPlane, horizontal, views, solarDayRange,
} from '../phenomena-science.mjs';

export default {
  timed:true,spinner:'offset',controls:[solarDayRange,views],
  guide:[['วิษุวัต มีเดคลิเนชันใกล้ศูนย์',{},'mar_equinox'],['อายันเดือนมิถุนายน',{},'jun_solstice'],['วิษุวัตเดือนกันยายน',{},'sep_equinox'],['อายันเดือนธันวาคม',{},'dec_solstice']],
  build(s,state,A) {
    const t=instant(state,s), m=scene('แกนโลกคงทิศในอวกาศ ขนาดโลกและระยะโคจรแสดงในคนละสเกล');
    const sun=A.SunPosition(t), eq=A.Equator('Sun',t,new A.Observer(0,0,0),true,true);
    m.ball([0,0,0],.57,color.sun,'ดวงอาทิตย์',{unlit:true});
    m.line(arc(2.62));const p=vec(sun.elon+180,0,2.62);
    m.ball(p,.86,color.earth,'โลก',{texture:'earth'});
    const ax=[0,cos(rad(23.439)),sin(rad(23.439))];
    m.light=scale(unit(p),-1);
    m.line([add(p,scale(ax,-1.25)),add(p,scale(ax,1.25))],color.axis,1);
    for(const lat of [0,23.439,-23.439,66.561,-66.561]){
      const r=.87*cos(rad(lat)), offset=.87*sin(rad(lat));
      m.line(arc(r).map(([x,,z])=>add(p,[x,offset*ax[1]-z*ax[2],offset*ax[2]+z*ax[1]])),lat===0?0xffffff:color.guide);
    }
    const sub=scale(unit(p),-.88);
    m.ball(add(p,sub),.045,color.gold,'จุดใต้ดวงอาทิตย์',{unlit:true});
    const lat=state.lat, h=cos(rad(lat))*cos(rad(eq.dec));
    const c=-Math.tan(rad(lat))*Math.tan(rad(eq.dec));
    const hours=c<=-1?24:c>=1?0:2*deg(acos(c))/15;
    labelTime(m,t);m.metric('เดคลิเนชันดวงอาทิตย์',n(eq.dec)+'°');
    m.metric('กลางวัน / กลางคืน ณ ละติจูดที่เลือก',`${n(hours)} / ${n(24-hours)} ชั่วโมง (เรขาคณิต)`);
    const dayAz=hours>0&&hours<24?deg(acos(Math.max(-1,Math.min(1,sin(rad(eq.dec))/cos(rad(lat)))))):null;
    m.metric('มุมทิศขึ้น / ตกในขอบฟ้าเรขาคณิต',dayAz==null?'ไม่มีจุดตัดขอบฟ้า':`${n(dayAz)}° / ${n(360-dayAz)}°`);
    m.metric('มุมเงยดวงอาทิตย์ที่เที่ยงจริง',n(90-Math.abs(lat-eq.dec))+'°');
    if(s.view==='ground'){
      const g=scene('เทียบมุมเงยและทางเดินดวงอาทิตย์ระหว่างวัน ณ ละติจูดที่เลือก');
      floorPlane(g);
      const trajectory=Array.from({length:49},(_,i)=>horizontal(A,'Sun',new Date(+t+(i-24)*1800000),state.lat,state.lon));
      g.line(trajectory.map(v=>vec(v.azimuth,v.altitude,2.55)),color.gold,1);
      g.ball(vec(lat>=eq.dec?180:0,90-Math.abs(lat-eq.dec),2.55),.13,color.sun,'เที่ยงจริง',{unlit:true});
      g.metrics=m.metrics;return g;
    }
    return m;
  },
};
