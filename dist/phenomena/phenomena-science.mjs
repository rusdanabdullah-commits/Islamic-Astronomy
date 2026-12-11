import {RAD, discOverlap, MOON, AU} from './eclipse-math.mjs';

export const DAY_MS = 86400000;
const {sin, cos, asin, acos, atan2, hypot, PI} = Math;
const rad = x => x * RAD;
const deg = x => x / RAD;
const unit = v => {const d = hypot(...v) || 1; return v.map(x => x / d);};
const add = (a,b) => a.map((x,i)=>x+b[i]);
const scale = (a,s) => a.map(x=>x*s);
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
export const vec = (az, alt = 0, r = 1) => [r*cos(rad(alt))*sin(rad(az)), r*sin(rad(alt)), r*cos(rad(alt))*cos(rad(az))];
const n = (value, places = 2) => Number.isFinite(value) ? value.toFixed(places) : '—';
const angle = x => ((x%360)+360)%360;
const arc = (r, y = 0) => Array.from({length:65},(_,i)=>[r*cos(i*PI/32),y,r*sin(i*PI/32)]);
const vector = v => [v.x,v.z,v.y];
const clock = d => new Date(+d).toISOString().slice(0,16).replace('T',' ')+' UTC';
export const range = (key,label,min,max,value,step=1) => ({key,label,min,max,value,step});
const pick = (key,label,values,value=values[0][0]) => ({key,label,values,value});
const planets = [['Mars','ดาวอังคาร'],['Jupiter','ดาวพฤหัสบดี'],['Saturn','ดาวเสาร์'],['Uranus','ดาวยูเรนัส'],['Neptune','ดาวเนปจูน']];
const planetRadius = {Mercury:2439.7,Venus:6051.8,Mars:3389.5,Jupiter:69911,Saturn:58232,Uranus:25362,Neptune:24622};
export const bodyNames = {Sun:'ดวงอาทิตย์',Moon:'ดวงจันทร์',Earth:'โลก',Mercury:'ดาวพุธ',Venus:'ดาวศุกร์',...Object.fromEntries(planets)};
const color = {sun:0xffbd67,earth:0x4d91bf,moon:0xbac2cb,planet:0xdd9062,axis:0x85e2cf,guide:0xa0aed2,gold:0xfdc477};
function scene(hint) {
  const spheres=[], lines=[], marks=[];
  return {
    spheres,lines,marks,hint,metrics:[],
    ball(p,r,c,label='', options={}) {spheres.push({p,r,c,label,...options}); if(label) marks.push([[p[0],p[1]+Math.min(.64,r*.82),p[2]],label]);return p;},
    line(points,c=color.guide,alpha=.65) {lines.push({points,c,alpha});},
    metric(title,value) {this.metrics.push([title,value]);},
  };
}
function labelTime(model,time) {model.metric('วันที่และเวลา',clock(time));}
const instant = (state, s) => new Date(+state.time + (s.offset || 0)*DAY_MS);
export function horizonDome(model,r=2.45){
  model.line(arc(r),color.axis,.8);
  for(const [az,label] of [[0,'เหนือ'],[90,'ตะวันออก'],[180,'ใต้'],[270,'ตะวันตก']]){
    const p=vec(az,0,r);
    model.line([vec(az,0,r-.12),vec(az,0,r+.08)],color.guide,.64);
    model.marks.push([p,label]);
  }
  for(const alt of [30,60]) model.line(arc(r*cos(rad(alt)),r*sin(rad(alt))),color.guide,.27);
}
export function traceHorizon(model, positions, radius){
  for(let i=1;i<positions.length;i++){
    const a=positions[i-1], b=positions[i];
    const lit=a.altitude>=0&&b.altitude>=0;
    model.line([vec(a.azimuth,a.altitude,radius),vec(b.azimuth,b.altitude,radius)],lit?color.gold:color.guide,lit?1:.22);
  }
}
const floorPlane = model => {
  for (let i=-3;i<=3;i++) {
    model.line([[i,0,-3],[i,0,3]],0x254e62,.5);
    model.line([[-3,0,i],[3,0,i]],0x254e62,.5);
  }
};
export function horizontal(A, body, time, lat, lon) {
  const observer = new A.Observer(lat,lon,0);
  const eq=A.Equator(body,time,observer,true,true);
  return {...A.Horizon(time,observer,eq.ra,eq.dec), dec:eq.dec, hour:A.HourAngle(body,time,observer)*15, distance:eq.dist};
}
export function brightLimbAngle(object, sun, fallback=0) {
  const az=rad(object.azimuth), alt=rad(object.altitude);
  const sunlight=vec(sun.azimuth,sun.altitude);
  const localRight=[cos(az),0,-sin(az)];
  const localUp=[-sin(alt)*sin(az),cos(alt),-sin(alt)*cos(az)];
  const right=dot(sunlight,localRight), up=dot(sunlight,localUp);
  return hypot(right,up)>1e-7?atan2(up,right):fallback;
}

export function bearing(lat,lon,lat2,lon2) {
  const a=rad(lat), b=rad(lat2), d=rad(lon2-lon);
  return angle(deg(atan2(sin(d),cos(a)*Math.tan(b)-sin(a)*cos(d))));
}
export function solarNoonAlignment(A, year, lat, lon) {
  const observer = new A.Observer(lat,lon,0);
  // Find both roots of the apparent noontime declination relative to latitude.
  const noon = day => A.SearchHourAngle('Sun',observer,0,new Date(Date.UTC(year,0,day))).time;
  const error = time => A.Equator('Sun',time,observer,true,true).dec-lat;
  const roots=[];
  let previous=noon(1), a=error(previous);
  for(let day=6;day<=372;day+=5) {
    const next=noon(day), b=error(next);
    if (a*b<=0 && a!==b) {
      let low=+previous.date, high=+next.date, left=a;
      for(let i=0;i<28;i++) {
        const mid=(low+high)/2, change=error(new Date(mid));
        if(left*change<=0) high=mid;
        else {low=mid;left=change;}
      }
      const civil=new Date(high+lon/15*3600000);
      const date=Date.UTC(civil.getUTCFullYear(),civil.getUTCMonth(),civil.getUTCDate());
      const candidates=[-1,0,1].map(offset=>A.SearchHourAngle('Sun',observer,0,new Date(date+offset*DAY_MS)).time)
        .filter(t=>t.date.getUTCFullYear()===year);
      candidates.sort((x,y)=>Math.abs(error(x))-Math.abs(error(y)));
      if(candidates[0]&&!roots.some(t=>+t.date===+candidates[0].date)) roots.push(candidates[0]);
    }
    previous=next;a=b;
  }
  return roots;
}
const lunarPhases = ['จันทร์ดับ','เสี้ยวข้างขึ้น','ครึ่งดวงข้างขึ้น','ค่อนดวงข้างขึ้น','เต็มดวง','ค่อนดวงข้างแรม','ครึ่งดวงข้างแรม','เสี้ยวข้างแรม'];
export function lunarTrack(A,time){
  const start=Math.floor(+time/DAY_MS)*DAY_MS;
  return cached('lunar-track:'+start,()=>Array.from({length:81},(_,i)=>{
    const t=new Date(start+(i/80-.5)*27.32*DAY_MS);
    return scale(unit(vector(A.GeoMoon(t))),2.3);
  }));
}
function equatorialBody(A,model,time,observer,name='Moon') {
  const geo=A.GeoVector(name,time,true);
  const ray=scale(unit(vector(geo)),2.3);
  model.ball([0,0,0],.58,color.earth,'โลก',{texture:'earth'});
  model.ball(ray,.235,color.moon,bodyNames[name]||name,{texture:name.toLowerCase()});
  model.line([[0,0,0],ray],color.axis);
  const sun=scale(unit(vector(A.GeoVector('Sun',time,true))),3.55);
  model.ball(sun,.39,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
  model.line([sun,ray],color.gold,.4);
  const info=A.Illumination(name,time);
  const site=horizontal(A,name,time,observer.lat,observer.lon);
  return {geo,ray,sun,info,site};
}
function angularDisc(model, title, fraction, angle=0, texture='moon', earthshine=.022, origin=[2.05,1.35,.2], r=.73) {
  const tint=texture==='moon'?0xf2eee5:0xf7e0a2;
  model.ball(origin,r,tint,title,{texture,disc:true,illumination:{fraction,angle,earthshine}});
  // Project the lit fraction separately for the WebGL-free diagram.
  const cosine=2*fraction-1;
  for(let i=0;i<=32;i++){
    const y=-r+i*2*r/32, radius=Math.sqrt(Math.max(0,r*r-y*y));
    const left=-cosine*radius,right=radius;
    const rotate=x=>[origin[0]+x*cos(angle)-y*sin(angle),origin[1]+x*sin(angle)+y*cos(angle),origin[2]+.02];
    model.line([rotate(left),rotate(right)],tint,.72);
    model.lines.at(-1).fallback=true;
  }
}
function earthGlobe(model, sunDir, marker, target) {
  model.ball([0,0,0],1.15,color.earth,'โลก',{texture:'earth'});
  model.light=sunDir;
  model.atmosphere={center:[0,0,0],radius:1.205,density:.58};
  model.ball(scale(sunDir,3.28),.43,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
  model.ball(scale(sunDir,1.17),.06,color.gold,'จุดใต้ดวงอาทิตย์',{unlit:true});
  if(marker) model.ball(scale(marker,1.2),.052,0xffffff,'ผู้สังเกต',{unlit:true});
  if(target) {
    model.ball(scale(target,1.2),.055,color.gold,'กะอ์บะฮ์',{unlit:true});
    const theta=acos(Math.max(-1,Math.min(1,dot(marker,target))));
    if(theta>1e-5&&theta<PI-1e-5) model.line(Array.from({length:45},(_,i)=>{
      const t=i/44;
      return scale(add(scale(marker,sin((1-t)*theta)),scale(target,sin(t*theta))),1.174/sin(theta));
    }),color.axis);
  }
}
const earthCoordinate=(lat,lon)=>vec(lon,lat);
function solarShadow(A,s,state,isKaaba) {
  const t=instant(state,s);
  const m=scene('เส้นทองแสดงเงาจากโคนแท่ง เส้นเขียวในฉากกะอ์บะฮ์แสดงทิศกิบลัตตามวงกลมใหญ่');
  const {lat,lon}=state;
  const h=horizontal(A,'Sun',t,lat,lon);
  const eq=A.Equator('Sun',t,new A.Observer(0,0,0),true,true);
  const subLon=((eq.ra-A.SiderealTime(t))*15+540)%360-180;
  const q=bearing(lat,lon,21.42250833,39.82616111);
  const pole=s.height||1;
  const noon=A.SearchHourAngle('Sun',new A.Observer(lat,lon,0),0,new Date(+t-12*3600000)).time;
  const length=h.altitude>0?pole/Math.tan(rad(h.altitude)):null;
  if(s.view==='ground') {
    floorPlane(m);
    m.ground={radius:3.2,color:0x39464b};
    m.cylinders=[{center:[0,pole*.5,0], height:pole, radius:.065, color:0xd1b497}];
    m.marks.push([[0,pole,0],'แท่งแนวดิ่ง']);
    m.line([[0,0,0],vec(0,0,2)],color.guide,1);
    m.marks.push([vec(0,0,2),'เหนือ']);
    m.light=vec(h.azimuth,Math.max(-4,h.altitude));
    if(h.altitude>0){
      const ray=add([0,pole,0],vec(h.azimuth,h.altitude,Math.max(.65,2.72-pole)));
      m.line([[0,pole,0],ray],color.sun,.65);
      m.ball(ray,.13,color.sun,'ทิศแสงอาทิตย์',{texture:'sun',unlit:true});
    }
    if(h.altitude>0) {
      const end=vec(h.azimuth+180,0,Math.min(3,length));
      const wing=vec(h.azimuth+90,0,.071);
      const endpoint=add(end,[0,.014,0]), origin=[0,.014,0];
      m.patches=[{vertices:[add(origin,wing),add(origin,scale(wing,-1)),add(endpoint,scale(wing,-.82)),add(endpoint,scale(wing,.82))],color:0x07111c}];
      m.line([[0,.024,0],add(end,[0,.024,0])],color.gold,.63);
      m.ball(end,.045,color.gold,'ปลายเงา',{unlit:true});
      if(isKaaba) m.line([add(end,[0,.13,0]),[0,.13,0]],0xf7d69e,1);
    }
    if(isKaaba) {m.line([[0,.05,0],add(vec(q,0,2),[0,.05,0])],color.axis,1);m.marks.push([vec(q,0,2),'กิบลัต']);}
  } else {
    earthGlobe(m,earthCoordinate(eq.dec,subLon),earthCoordinate(lat,lon),isKaaba?earthCoordinate(21.42250833,39.82616111):null);
  }
  labelTime(m,t);
  m.metric('ดวงอาทิตย์ · มุมเงย / มุมทิศ',`${n(h.altitude)}° / ${n(h.azimuth)}°`);
  m.metric('จุดใต้ดวงอาทิตย์ · ละติจูด / ลองจิจูด',`${n(eq.dec)}° / ${n(subLon)}°`);
  m.metric('มุมห่างจุดเหนือศีรษะ',n(90-h.altitude)+'°');
  m.metric('เที่ยงสุริยะจริงใกล้เวลาที่เลือก',clock(noon.date));
  m.metric('ความยาว / ทิศเงา',length===null?'ดวงอาทิตย์อยู่ใต้ขอบฟ้า':`${n(length,3)} ม. / ${n(angle(h.azimuth+180))}°${length>3?' · ฉากย่อความยาวเงา':''}`);
  if(isKaaba) {
    m.metric('ทิศกิบลัตจากเหนือจริง',`${n(q)}°`);
    m.metric('ผลต่างมุมดวงอาทิตย์กับกิบลัต',h.altitude>0?`${n(Math.abs((h.azimuth-q+540)%360-180))}°`:'จุดนี้มองไม่เห็นดวงอาทิตย์');
  }
  return m;
}
function horizontalCourse(A,t,lat,lon,tilt,eccentricity) {
  if(tilt&&eccentricity) return horizontal(A,'Sun',t,lat,lon);
  const ob=tilt?23.439:0, e=eccentricity?.0167:0;
  const days=(+t-Date.UTC(t.getUTCFullYear(),0,3))/DAY_MS;
  const mean=2*PI*days/365.2422;
  const meanLon=mean+rad(282.94);
  const lonSun=meanLon+2*e*sin(mean);
  const dec=asin(sin(rad(ob))*sin(lonSun));
  const ra=atan2(sin(lonSun)*cos(rad(ob)),cos(lonSun));
  const eot=(meanLon-ra+8*PI)%(2*PI);
  const delta=eot>PI?eot-2*PI:eot;
  const hours=t.getUTCHours()+t.getUTCMinutes()/60+t.getUTCSeconds()/3600;
  const H=rad(hours*15+lon-180)+delta, phi=rad(lat);
  const altitude=asin(sin(phi)*sin(dec)+cos(phi)*cos(dec)*cos(H));
  return {altitude:deg(altitude),azimuth:angle(deg(atan2(sin(H),cos(H)*sin(phi)-Math.tan(dec)*cos(phi)))+180),dec:deg(dec),hour:angle(deg(H))};
}
const views=pick('view','มุมมอง',[['space','อวกาศ'],['ground','พื้นโลก']]);
const timeSlide=(min,max,value=0)=>range('offset','เลื่อนเวลา (วัน)',min,max,value,1);
const presetsCache=new Map();
function cached(key,make){if(!presetsCache.has(key)){if(presetsCache.size>=48)presetsCache.delete(presetsCache.keys().next().value);presetsCache.set(key,make());}return presetsCache.get(key);}
const xAt=i=>cos(i*PI/32),zAt=i=>sin(i*PI/32);
const solarDayRange=range('offset','วันจากวันที่ที่เลือก',-183,183,0);
export function fullMoons(A, year){
  return cached('full'+year,()=>{
    const moons=[];
    for (let e=A.SearchMoonPhase(180,new Date(Date.UTC(year,0,1)),35); e&&e.date.getUTCFullYear()===year; e=A.SearchMoonPhase(180,new Date(+e.date+DAY_MS),35)){
      moons.push({time:e,km:A.GeoMoon(e).Length()*AU});
    }return moons;
  });
}

export function haloMinimum(index, apex=60){
  return 2*deg(asin(index*sin(rad(apex/2))))-apex;
}
const altitudeClass = h => h>=0?'ดวงอาทิตย์เหนือขอบฟ้า':h>=-6?'สนธยาพลเรือน':h>=-12?'สนธยาเดินเรือ':h>=-18?'สนธยาดาราศาสตร์':'กลางคืนทางดาราศาสตร์';
function projectedPlanet(A, t, name) {
  const info=A.Illumination(name,t), geo=A.GeoVector(name,t,true), sun=A.GeoVector('Sun',t,true);
  return {info,geo,sun,elong:A.AngleFromSun(name,t),arcsec:deg(2*asin(planetRadius[name]/(info.geo_dist*AU)))*3600};
}
const rp={Mercury:.387,Venus:.723,Mars:1.524,Jupiter:5.20,Saturn:9.54,Uranus:19.2,Neptune:30.1};
function planetaryView(m,A,t,name,pickPlanet=true){
  const frame=A.Rotation_EQJ_ECL();
  const ep=A.RotateVector(frame,A.HelioVector('Earth',t)), pp=A.RotateVector(frame,A.HelioVector(name,t));
  const constant=2.75/Math.max(1.4,rp[name]);
  const earth=scale(vector(ep),constant), planet=scale(vector(pp),constant);
  m.ball([0,0,0],.33,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
  m.ball(earth,.16,color.earth,'โลก',{texture:'earth'});
  const r={Mercury:.086,Venus:.13,Mars:.13,Jupiter:.28,Saturn:.24,Uranus:.19,Neptune:.19}[name]||.16;
  m.ball(planet,r,color.planet,bodyNames[name]||name,{texture:name.toLowerCase(),light:scale(unit(planet),-1)});
  m.line(arc(constant),color.guide,.45);
  m.line(arc(constant*rp[name]),color.guide,.45);
  m.line([planet,earth,[0,0,0]],color.axis,.82);
  m.light=scale(unit(earth),-1);
  return {earth,planet};
}

export {
  AU, MOON, PI, acos, add, altitudeClass, angle, angularDisc, arc, asin,
  cached, clock, color, cos, deg, discOverlap, dot, earthGlobe, equatorialBody, floorPlane,
  horizontalCourse, hypot, instant, labelTime, lunarPhases, n, pick, planetaryView, planets, projectedPlanet,
  rad, scale, scene, sin, solarDayRange, solarShadow, timeSlide, unit, vector,
  views, xAt, zAt,
};
