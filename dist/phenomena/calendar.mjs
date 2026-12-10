const day=86400000;
const kinds={partial:'บางส่วน',annular:'วงแหวน',total:'เต็มดวง',hybrid:'ผสม',penumbral:'เงามัว'};
const quarter=['จันทร์ดับ','ครึ่งดวงข้างขึ้น','จันทร์เพ็ญ','ครึ่งดวงข้างแรม'];
const seasonNames=['วิษุวัตเดือนมีนาคม','อายันเดือนมิถุนายน','วิษุวัตเดือนกันยายน','อายันเดือนธันวาคม'];
const seasonKeys=['mar_equinox','jun_solstice','sep_equinox','dec_solstice'];
export const calendarTypes={
  'solar-eclipse':'สุริยุปราคา','lunar-eclipse':'จันทรุปราคา',seasons:'วิษุวัตและอายัน',
  'lunar-phases':'ดิถีหลักของดวงจันทร์','planetary-transit':'ดาวเคราะห์ผ่านหน้า',
  opposition:'ดาวเคราะห์วงนอกตรงข้ามดวงอาทิตย์','venus-brilliancy':'ดาวศุกร์สว่างสูงสุด',
};

export function calendarEvents(A,year,month=0,type='') {
  const start=new Date(Date.UTC(year,month?month-1:0,1)-7*3600000);
  const end=new Date(Date.UTC(month?year:year+1,month,1)-7*3600000);
  const out=[];
  function add(id,title,time,notes,faith=''){
    if(time.date>=start&&time.date<end) out.push({id,title,time,notes,faith});
  }
  if(!type||type==='solar-eclipse'){
    for(let event=A.SearchGlobalSolarEclipse(start);event.peak.date<end;event=A.NextGlobalSolarEclipse(event.peak)){
      const coordinate=Number.isFinite(event.latitude)?`จุดคราสสูงสุดใกล้ ${event.latitude.toFixed(1)}°, ${event.longitude.toFixed(1)}° · `:'';
      add('solar-eclipse','สุริยุปราคา'+kinds[event.kind],event.peak,coordinate+'ตรวจการมองเห็นในไทยด้วยพิกัดในบทสุริยุปราคา','มีบทอ่านเรื่องละหมาดคราส');
    }
  }
  if(!type||type==='lunar-eclipse'){
    const observer=new A.Observer(13.7563,100.5018,0);
    for(let event=A.SearchLunarEclipse(start);event.peak.date<end;event=A.NextLunarEclipse(event.peak)){
      const eq=A.Equator('Moon',event.peak,observer,true,true);
      const height=A.Horizon(event.peak,observer,eq.ra,eq.dec,'normal').altitude;
      add('lunar-eclipse','จันทรุปราคา'+kinds[event.kind],event.peak,`กรุงเทพฯ ณ กลางคราส: จันทร์${height>=0?'เหนือ':'ใต้'}ขอบฟ้า (${height.toFixed(1)}°) ตรวจช่วงต้นและท้ายตามพิกัดในบทเรียน`,'มีบทอ่านเรื่องละหมาดคราส');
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
  if(!type||type==='planetary-transit'){
    for(const [body,name] of [['Mercury','ดาวพุธ'],['Venus','ดาวศุกร์']]){
      const event=A.SearchTransit(body,start);
      add('planetary-transit',`${name}ผ่านหน้าดวงอาทิตย์ · จุดสูงสุด`,event.peak,'ขึ้นกับแสงกลางวันและตำแหน่งผู้สังเกต · ต้องใช้ระบบกรองแสงอาทิตย์ที่ปลอดภัย');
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
