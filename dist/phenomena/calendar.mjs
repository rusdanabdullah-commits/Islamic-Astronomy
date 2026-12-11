import {fullMoons, horizontal} from './phenomena-science.mjs';
import {meteorCalendar} from './meteor-catalog.mjs';
import {kaabaAlignments, localSolarEclipses, lunarVisibility} from './event-geometry.mjs';

const day=86400000;
const kinds={partial:'บางส่วน',annular:'วงแหวน',total:'เต็มดวง',hybrid:'ผสม',penumbral:'เงามัว'};
const quarter=['จันทร์ดับ','ครึ่งดวงข้างขึ้น','จันทร์เพ็ญ','ครึ่งดวงข้างแรม'];
const seasonNames=['วิษุวัตเดือนมีนาคม','อายันเดือนมิถุนายน','วิษุวัตเดือนกันยายน','อายันเดือนธันวาคม'];
const seasonKeys=['mar_equinox','jun_solstice','sep_equinox','dec_solstice'];
export const calendarTypes={
  'solar-eclipse':'สุริยุปราคา','lunar-eclipse':'จันทรุปราคา',seasons:'วิษุวัตและอายัน',
  'lunar-phases':'ดิถีหลักของดวงจันทร์','planetary-transit':'ดาวเคราะห์ผ่านหน้า',
  'sun-over-kaaba':'ดวงอาทิตย์เหนือกะอ์บะฮ์', 'full-moon-distance':'เพ็ญใกล้–ไกลโลกที่สุด',
  'meteor-shower':'ฝนดาวตก · บัญชี ค.ศ. 2026–2027',
  opposition:'ดาวเคราะห์วงนอกตรงข้ามดวงอาทิตย์','venus-brilliancy':'ดาวศุกร์สว่างสูงสุด',
};

export function calendarEvents(A,year,month=0,type='', site={lat:13.7563,lon:100.5018}) {
  const start=new Date(Date.UTC(year,month?month-1:0,1)-7*3600000);
  const end=new Date(Date.UTC(month?year:year+1,month,1)-7*3600000);
  const out=[];
  function add(id,title,time,notes,faith='',metadata={}){
    if(time.date>=start&&time.date<end) out.push({id,title,time,notes,faith,...metadata});
  }
  if(!type||type==='solar-eclipse'){
    const local=localSolarEclipses(A,new Date(+start-day),new Date(+end+day),site);
    for(let event=A.SearchGlobalSolarEclipse(start);event.peak.date<end;event=A.NextGlobalSolarEclipse(event.peak)){
      const coordinate=Number.isFinite(event.latitude)?`จุดคราสสูงสุดใกล้ ${event.latitude.toFixed(1)}°, ${event.longitude.toFixed(1)}° · `:'';
      const match=local.find(row=>Math.abs(row.peak.time.date-event.peak.date)<.6*day);
      const localText=match?`ที่พิกัดนี้เห็นคราส${kinds[match.kind]} (ดวงอาทิตย์สูง ${match.peak.altitude.toFixed(1)}° ณ จุดสูงสุดท้องถิ่น)`:'พิกัดนี้อยู่นอกบริเวณที่คำนวณว่าเห็นคราส';
      add('solar-eclipse','สุริยุปราคา'+kinds[event.kind],event.peak,coordinate+localText,'มีบทอ่านเรื่องละหมาดคราส');
    }
  }
  if(!type||type==='lunar-eclipse'){
    for(let event=A.SearchLunarEclipse(start);event.peak.date<end;event=A.NextLunarEclipse(event.peak)){
      const visibility=lunarVisibility(A,event,site);
      add('lunar-eclipse','จันทรุปราคา'+kinds[event.kind],event.peak,
        `จันทร์${visibility.any?'อยู่เหนือขอบฟ้าอย่างน้อยบางช่วง':'อยู่ใต้ขอบฟ้าในช่วงคราส'} · มุมเงยกลางคราส ${visibility.peak.toFixed(1)}°`,'มีบทอ่านเรื่องละหมาดคราส');
    }
  }
  if(!type||type==='sun-over-kaaba'){
    for(const event of kaabaAlignments(A,year,site)){
      add('sun-over-kaaba','ดวงอาทิตย์ผ่านใกล้จุดเหนือศีรษะที่กะอ์บะฮ์',event.time,
        `ณ พิกัดที่เลือก ดวงอาทิตย์${event.altitude>0?'อยู่เหนือ':'อยู่ใต้'}ขอบฟ้า (${event.altitude.toFixed(1)}°)`,'ใช้แนวตรงข้ามเงาตรวจทิศกิบลัตเมื่อเห็นดวงอาทิตย์');
    }
  }
  if(!type||type==='full-moon-distance'){
    const moons=fullMoons(A,year);
    const near=moons.reduce((a,b)=>a.km<b.km?a:b);
    const far=moons.reduce((a,b)=>a.km>b.km?a:b);
    for(const [label,event] of [['ใกล้',near],['ไกล',far]]){
      add('full-moon-distance',`ดวงจันทร์เต็มดวง${label}โลกที่สุดในปี`,event.time,
        `ระยะจากศูนย์โลก ${Math.round(event.km).toLocaleString('th-TH')} กม. · ตรวจเวลาจันทร์ขึ้นในพื้นที่`);
    }
  }
  if(!type||type==='seasons'){
    const terms=A.Seasons(year);
    for(const [index,key] of seasonKeys.entries()) add('seasons',seasonNames[index],terms[key],'เหตุการณ์ทั่วโลก · เปรียบเทียบความสูงดวงอาทิตย์และความยาวกลางวันที่ไทย');
  }
  if(!type||type==='lunar-phases'){
    for(let event=A.SearchMoonQuarter(start);event.time.date<end;event=A.NextMoonQuarter(event)) {
      add('lunar-phases',quarter[event.quarter],event.time,'เวลาเฟสของดวงจันทร์อ้างอิงศูนย์กลางโลก',event.quarter===0?'จันทร์ดับเป็นข้อมูลประกอบการติดตามหิลาล การประกาศเดือนอ้างอิงหน่วยงานที่รับผิดชอบ':'');
    }
  }
  const meteors=meteorCalendar(year);
  if(meteors&&(!type||type==='meteor-shower')){
    for(const shower of meteors.rows){
      const [month,day]=shower.peak;
      const time={date:new Date(Date.UTC(year,month-1,day,12))};
      add('meteor-shower',`ฝนดาวตก${shower.label} · วันยอดโดยประมาณ`,time,
        `ช่วงกิจกรรม ${shower.active} · ตรวจความสูงจุดกระจาย เมฆ และแสงจันทร์ ณ จุดสังเกต`,'',
        {dateOnly:true,source:meteors.source});
    }
  }
  if(!type||type==='planetary-transit'){
    for(const [body,name] of [['Mercury','ดาวพุธ'],['Venus','ดาวศุกร์']]){
      const event=A.SearchTransit(body,start);
      if(event.peak.date>=end) continue;
      const height=horizontal(A,'Sun',event.peak.date,site.lat,site.lon).altitude;
      add('planetary-transit',`${name}ผ่านหน้าดวงอาทิตย์ · จุดสูงสุด`,event.peak,
        `ดวงอาทิตย์${height>=0?'เหนือ':'ใต้'}ขอบฟ้าที่จุดสูงสุด (${height.toFixed(1)}°) · ใช้เครื่องมือที่ติดระบบกรองแสงอาทิตย์`);
    }
  }
  if(!type||type==='opposition'){
    for(const [body,name] of [['Mars','ดาวอังคาร'],['Jupiter','ดาวพฤหัสบดี'],['Saturn','ดาวเสาร์'],['Uranus','ดาวยูเรนัส'],['Neptune','ดาวเนปจูน']]){
      const event=A.SearchRelativeLongitude(body,0,start);
      add('opposition',`${name}ตรงข้ามดวงอาทิตย์`,event,'สังเกตจากไทยใกล้คืนวันดังกล่าวตามพิกัดและความสว่างของดาว');
    }
  }
  if(!type||type==='venus-brilliancy'){
    let cursor=start;
    for(let count=0;count<3;count++){
      const event=A.SearchPeakMagnitude('Venus',cursor);
      if(event.time.date>=end) break;
      add('venus-brilliancy','ดาวศุกร์สว่างสูงสุด',event.time,`อันดับความสว่าง ${event.mag.toFixed(2)} · ตรวจมุมเงยช่วงเช้าหรือเย็นตามพิกัด`);
      cursor=new Date(+event.time.date+10*day);
    }
  }
  return out.sort((a,b)=>+a.time.date-b.time.date);
}
