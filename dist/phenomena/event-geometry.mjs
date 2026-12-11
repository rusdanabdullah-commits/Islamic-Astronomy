import {AU, RAD, SUN} from './eclipse-math.mjs';
import {DAY_MS, horizontal, solarNoonAlignment} from './phenomena-science.mjs';

export const KAABA = [21.42250833, 39.82616111];
const diameter = value => Math.abs((value + 540) % 360 - 180);

export function localSolarEclipses(A, start, end, site) {
  const observer = new A.Observer(site.lat, site.lon, 0);
  const matches = [];
  for (let event = A.SearchLocalSolarEclipse(start, observer); +event.peak.time.date < +end; event = A.NextLocalSolarEclipse(event.peak.time, observer)) {
    matches.push(event);
  }
  return matches;
}

export function lunarVisibility(A, event, site) {
  const mid = +event.peak.date;
  const interval = event.sd_penum * 60000;
  const elevations = Array.from({length: 33}, (_, i) => {
    const time = new Date(mid + interval * (i / 16 - 1));
    return horizontal(A, 'Moon', time, site.lat, site.lon).altitude;
  });
  return {peak: elevations[16], any: Math.max(...elevations) > 0};
}

export function kaabaAlignments(A, year, site) {
  return solarNoonAlignment(A, year, ...KAABA).map(time => ({
    time,
    altitude: horizontal(A, 'Sun', time.date, site.lat, site.lon).altitude,
  }));
}

function closestInBracket(score, a, b) {
  for (let i=0; i<27; i++) {
    const m1 = (2*a+b)/3, m2 = (2*b+a)/3;
    if(score(m1) <= score(m2)) b=m2;
    else a=m1;
  }
  return new Date((a+b)/2);
}

export function nextApparentApproach(A, first, second, start, end) {
  if(first===second || end<=start) return null;
  const separation = at => {
    const time = new Date(at);
    return A.AngleBetween(A.GeoVector(first,time,true), A.GeoVector(second,time,true));
  };
  const step = (first==='Moon'||second==='Moon' ? .25 : 1) * DAY_MS;
  let left=start-step, center=+start, before=separation(left), current=separation(center);
  for(let right=center+step; right<=+end+step; right+=step){
    const after=separation(right);
    if(current<=before && current<after){
      const date=closestInBracket(separation,left,right);
      if(date>=start && date<end) return {date, separation:separation(+date)};
    }
    left=center;center=right;before=current;current=after;
  }
  return null;
}

export function relativeLongitude(A, first, second, time) {
  const longitude=body=>A.Ecliptic(A.GeoVector(body,time,true)).elon;
  return diameter(longitude(first)-longitude(second));
}


const transitRadius={Mercury:2439.7,Venus:6051.8};

function rootInBracket(fn,left,right){
  let leftValue=fn(left);
  if(leftValue*fn(right)>0) return null;
  for(let i=0;i<32;i++){
    const mid=(left+right)/2, value=fn(mid);
    if(leftValue*value<=0) right=mid;
    else {left=mid;leftValue=value;}
  }
  return new Date((left+right)/2);
}

export function transitContacts(A,body,transit,site){
  const observer=new A.Observer(site.lat,site.lon,0);
  const measure=timestamp=>{
    const time=new Date(timestamp);
    const sun=A.Equator('Sun',time,observer,true,true);
    const planet=A.Equator(body,time,observer,true,true);
    const sunRadius=Math.asin(SUN/(sun.dist*AU))/RAD;
    const planetRadius=Math.asin(transitRadius[body]/(planet.dist*AU))/RAD;
    return {sep:A.AngleBetween(sun.vec,planet.vec),sunRadius,planetRadius};
  };
  const left=+transit.start.date-2*3600000,right=+transit.finish.date+2*3600000;
  const peak=closestInBracket(t=>measure(t).sep,left,right);
  const contacts=[];
  const margin=plus=>timestamp=>{
    const v=measure(timestamp);
    return v.sep-v.sunRadius-plus*v.planetRadius;
  };
  for(const [name,sign,a,b] of [['I',1,left,+peak],['II',-1,left,+peak],['III',-1,+peak,right],['IV',1,+peak,right]]){
    const time=rootInBracket(margin(sign),a,b);
    if(time) contacts.push({name,time});
  }
  if(contacts.length) contacts.push({name:'สูงสุด',time:peak});
  contacts.sort((a,b)=>a.time-b.time);
  return contacts.map(row=>({...row,altitude:horizontal(A,'Sun',row.time,site.lat,site.lon).altitude}));
}
