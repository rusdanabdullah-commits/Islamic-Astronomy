import {
  PI, n, range, color, scene, labelTime, instant, equatorialBody, angularDisc, pick, views,
} from '../phenomena-science.mjs';

export default {
  timed:true, spinner:'offset',controls:[range('offset','เลื่อนดิถีจากวันอ้างอิง (วัน)',-7,7,2,.1),range('albedo','สัดส่วนแสงที่โลกสะท้อนโดยประมาณ',0,.6,.3,.01),pick('ray','เส้นทางแสง',[['show','แสดง'],['hide','ซ่อน']]),views],
  guide:[['แสงสะท้อนโลกใกล้จันทร์เสี้ยว',{offset:2,view:'ground',albedo:.3}],['ตัดแสงสะท้อนจากโลก',{albedo:0}],['เพิ่มการสะท้อนเพื่อเปรียบเทียบ',{albedo:.6}]],
  build(s,state,A) {
    const t=instant(state,s),m=scene('แนวแสงจากดวงอาทิตย์สู่โลกและจากโลกสู่จันทร์ ค่าความสว่างเป็นดัชนีเปรียบเทียบเพื่อการเรียนรู้');
    const {info,sun,ray}=equatorialBody(A,m,t,state);
    const earthLit=1-info.phase_fraction;
    const reflected=s.albedo*earthLit;
    m.light=sun;
    if(s.ray==='show')m.line([sun,[0,0,0],ray],color.axis,reflected+.15);
    if(s.view==='ground') {
      const origin=[2.4,1.45,0];
      angularDisc(m,'จันทร์เสี้ยวและส่วนรับแสงโลก',info.phase_fraction,A.MoonPhase(t)>180?PI:0);
      m.spheres.find(i=>i.p[0]===origin[0]).c=(0x172638+Math.round(reflected*75)*0x010101);
    }
    labelTime(m,t);m.metric('ส่วนสว่างของดวงจันทร์',n(info.phase_fraction*100)+'%');
    m.metric('ส่วนสว่างของโลกเมื่อมองจากจันทร์โดยประมาณ',n(earthLit*100)+'%');
    m.metric('ดัชนีแสงโลก = ค่าการสะท้อน × ส่วนสว่าง',n(reflected,3));
    return m;
  },
};
