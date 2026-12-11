const radians = degrees => degrees*Math.PI/180;
const format = (number,digits=0) => new Intl.NumberFormat('th-TH',{maximumFractionDigits:digits}).format(number);
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const panel = (label,body,height=213) => `<svg viewBox="0 0 360 ${height}" role="img" aria-label="${label}">${body}</svg>`;
const diagram = panels => `<div class="phen-diagram-grid ${panels.length>1?'phen-diagram-pair':''}">${panels.map(([title,svg])=>`<figure>${svg}<figcaption>${title}</figcaption></figure>`).join('')}</div>`;

function landscape(y){
  return `<path class="phen-far-hills" d="M0 ${y} l28 -13 l31 8 l28 -12 l40 13 l38 -8 l32 11 l35 -12 l38 12 l43 -4 l47 5 V213 H0Z"/><path class="phen-near-ground" d="M0 ${y} Q125 ${y-1} 202 ${y+3} T360 ${y} V213 H0Z"/>`;
}

function sunArc(data){
  const horizon=139;
  const points=data.altitudes.map((alt,i)=>[25+i*310/(data.altitudes.length-1),horizon-clamp(alt,-27,90)*1.16]);
  const lines=points.slice(1).map(([x,y],i)=>`<path d="M${points[i].join(' ')} L${x} ${y}" class="${y<horizon&&points[i][1]<horizon?'phen-day-arc':'phen-night-arc'}"/>`).join('');
  const length=310*data.hours/24;
  return diagram([[
    data.event?`${data.event} · กลางวันประมาณ ${format(data.hours,2)} ชั่วโมง`:`กลางวันประมาณ ${format(data.hours,2)} ชั่วโมง ณ พิกัดที่เลือก`,
    panel('ทางเดินดวงอาทิตย์เทียบขอบฟ้าและความยาวกลางวัน',`
      <rect width="360" height="213" class="phen-blue-sky"/>
      ${landscape(horizon)}
      <path d="M22 ${horizon}H338" class="phen-horizon-line"/>
      ${lines}
      <circle cx="180" cy="${horizon-data.noonAlt*1.16}" r="7" class="phen-sun-disc"/>
      <text x="180" y="22" text-anchor="middle">เที่ยงสุริยะจริง ${format(data.noonAlt,1)}°</text>
      <text x="23" y="158">${data.dayAz===null?'เช้า':`ทิศขึ้น ${format(data.dayAz,1)}°`}</text>
      <text x="337" y="158" text-anchor="end">${data.dayAz===null?'เย็น':`ทิศตก ${format(360-data.dayAz,1)}°`}</text>
      <rect x="25" y="179" width="310" height="9" rx="4" class="phen-night-band"/>
      <rect x="${180-length/2}" y="179" width="${length}" height="9" rx="4" class="phen-day-band"/>
      <text x="180" y="206" text-anchor="middle">สีทองคือช่วงกลางวัน</text>`),
  ]]);
}

function dawnPanel(type){
  const truthful=type==='true';
  const gradient=truthful?'phen-dawn-strip':'phen-dawn-pillar';
  const title=truthful?'ฟัจญ์รุศอดิก · แสงแผ่ตามขอบฟ้า':'ฟัจญ์รุกาซิบ · แสงแคบในแนวตั้ง';
  const light=truthful
    ? `<ellipse cx="180" cy="138" rx="193" ry="39" fill="url(#${gradient})"/>`
    : `<path d="M140 147 Q155 87 180 24 Q190 81 218 147Z" fill="url(#${gradient})"/>`;
  return [title,panel(title,`
    <defs><radialGradient id="${gradient}" ${truthful?'cx="50%" cy="57%"':'cx="50%" cy="90%"'}><stop stop-color="${truthful?'#ffe3b6':'#c9d4e5'}" stop-opacity=".83"/><stop offset="1" stop-color="#b0c6e8" stop-opacity="0"/></radialGradient></defs>
    <rect width="360" height="213" class="phen-night-sky"/>
    <g fill="#dce9ff" opacity=".75"><circle cx="62" cy="33" r="1"/><circle cx="98" cy="69" r="1.1"/><circle cx="281" cy="47" r="1"/><circle cx="236" cy="24" r=".9"/><circle cx="318" cy="83" r=".8"/></g>
    ${light}
    ${landscape(144)}
    <text x="180" y="187" text-anchor="middle" class="phen-night-label">ขอบฟ้าด้านตะวันออก</text>
    ${truthful?'<path d="M76 131H284 M76 131l8-4m-8 4 8 4m200-4-8-4m8 4-8 4" class="phen-light-direction"/>':'<path d="M180 129V67 m0 0-5 9m5-9 5 9" class="phen-light-direction"/>'}`)];
}

function twilight(data){
  const h=clamp((data.altitude+21)/28,0,1), y=139-clamp(data.altitude,-24,18)*1.6;
  return diagram([[
    `${data.direction} · ${format(data.altitude,1)}°`,
    panel('ขอบฟ้าและตำแหน่งดวงอาทิตย์ในช่วงสนธยา',`
      <defs><linearGradient id="phen-twilight-horizon" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#101b35"/><stop offset="1" stop-color="#ffa36b" stop-opacity="${h}"/></linearGradient></defs>
      <rect width="360" height="213" class="phen-night-sky"/><rect width="360" height="150" fill="url(#phen-twilight-horizon)"/>
      ${landscape(139)}
      <line x1="0" x2="360" y1="139" y2="139" class="phen-horizon-line"/>
      ${[-6,-12,-18].map(alt=>`<path d="M222 ${139-alt*1.6}H313" class="phen-night-arc"/><text x="322" y="${143-alt*1.6}">${alt}°</text>`).join('')}
      <circle cx="128" cy="${y}" r="7" class="${data.altitude>=0?'phen-sun-disc':'phen-sun-below'}"/>
      <text x="20" y="49" class="phen-night-label">${data.direction}</text>
      ${data.altitude<0?`<text x="16" y="${Math.min(205,y+20)}">ดวงอาทิตย์อยู่ใต้ขอบฟ้า</text>`:''}`),
  ]]);
}

function kaabaPanel(remote){
  const ground=154, sunY=ground-106*Math.sin(radians(Math.max(0,remote.altitude)));
  const sunX=179+126*Math.cos(radians(remote.altitude));
  return ['ลานกะอ์บะฮ์ · มักกะฮ์',panel('กะอ์บะฮ์และตำแหน่งดวงอาทิตย์เหนือพื้นลาน',`
    <rect width="360" height="213" class="phen-blue-sky"/>
    <path d="M0 150H360V213H0Z" fill="#d9cdb9"/>
    <path d="M0 184H360 M24 213L157 150 M331 213L230 150" class="phen-floor-lines"/>
    <path d="M179 58V172" class="phen-zenith-guide"/>
    <path d="M133 111L162 94L225 108L194 127Z" fill="#363738"/>
    <path d="M133 111L194 127V175L133 158Z" fill="#252629"/>
    <path d="M194 127L225 108V154L194 175Z" fill="#15181a"/>
    <path d="M133 126L194 142L225 123" fill="none" stroke="#d3ac59" stroke-width="5"/>
    <path d="M148 137L161 141V158L148 154Z" fill="#b79350"/>
    ${remote.altitude>0?`<path d="M${sunX} ${sunY}L179 109" class="phen-ray"/><circle cx="${sunX}" cy="${sunY}" r="11" class="phen-sun-disc"/>`:'<text x="180" y="51" text-anchor="middle">ดวงอาทิตย์อยู่ใต้ขอบฟ้า</text>'}
    <text x="22" y="25">มุมเงย ${format(remote.altitude,2)}°</text>
    <text x="180" y="202" text-anchor="middle">ห่างจากจุดเหนือศีรษะ ${format(90-remote.altitude,3)}°</text>`)];
}

function personPanel(data){
  const {altitude,pole,length}=data;
  const base=168, top=base-pole*29;
  const angle=radians(Math.max(0,altitude));
  const distance=Math.min(114,(top-42)/Math.max(.1,Math.sin(angle)));
  const sunX=153-distance*Math.cos(angle), sunY=top-distance*Math.sin(angle);
  const shadow=length===null?0:clamp(length*29,0,184);
  return ['จุดสังเกต · มองจากด้านข้าง',panel('ดวงอาทิตย์ ผู้สังเกต และความยาวเงาของแท่ง',`
    <rect width="360" height="213" class="phen-blue-sky"/>${landscape(base)}
    <path d="M153 49V${base}" class="phen-zenith-guide"/>
    ${altitude>0?`<circle cx="${sunX}" cy="${sunY}" r="10" class="phen-sun-disc"/>
      <path d="M${sunX} ${sunY}L153 ${top}L${153+shadow} ${base}" class="phen-ray"/>
      <path d="M153 ${base+2}H${153+shadow}" class="phen-cast-shadow"/>`:'<text x="180" y="55" text-anchor="middle">ดวงอาทิตย์อยู่ใต้ขอบฟ้า</text>'}
    <path d="M153 ${top}V${base}" class="phen-rod"/>
    <path d="M255 151v-15m0 12-10 20m10-20 11 20m-11-25-12 8m12-8 11 8" class="phen-person"/>
    <circle cx="255" cy="130" r="6" fill="#314651"/>
    <text x="17" y="25">มุมเงย ${format(altitude,2)}°</text>
    <text x="210" y="190" text-anchor="middle">${length===null?'ไม่มีเงาจากดวงอาทิตย์':`เงายาว ${format(length,3)} ม.`}</text>
    <text x="210" y="207" text-anchor="middle">${length>184/29?'ย่อปลายเงาในภาพ':'แท่งสูง '+format(pole,1)+' ม.'}</text>`)];
}

function compassPanel(data){
  const {q,azimuth,length,direction}=data;
  const tip=(bearing,r)=>[180+r*Math.sin(radians(bearing)),106-r*Math.cos(radians(bearing))];
  const line=(a,b,style)=>`<path d="M${a.join(' ')}L${b.join(' ')}" class="${style}"/>`;
  const root=[180,106], end=tip(direction,clamp((length??0)*26,0,68));
  const arrow=tip(q,72), back=tip(azimuth,56);
  const guide=length!==null&&length>=.001
    ?line(end,root,'phen-cast-shadow')+line(root,back,'phen-ray')+`<circle cx="${end[0]}" cy="${end[1]}" r="4" fill="#a95023"/>`
    :'<text x="180" y="198" text-anchor="middle">ไม่มีเงาที่ใช้กำหนดแนวในเวลานี้</text>';
  return ['แนวเงาและทิศกิบลัต · มองจากด้านบน',panel('ผังเหนือจริงแสดงทิศกิบลัตและแนวตรงข้ามเงา',`
    <defs><marker id="phen-compass-tip" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#247157"/></marker></defs>
    <rect width="360" height="213" class="phen-plan"/>
    <circle cx="180" cy="106" r="74" class="phen-compass"/>
    <path d="M106 106H254 M180 32V180" class="phen-floor-lines"/>
    <text x="180" y="23" text-anchor="middle">เหนือจริง</text>
    <text x="264" y="111">ตะวันออก</text><text x="96" y="111" text-anchor="end">ตะวันตก</text><text x="180" y="197" text-anchor="middle">${length!==null?'ใต้':''}</text>
    <path d="M180 106L${arrow.join(' ')}" class="phen-qibla-arrow" marker-end="url(#phen-compass-tip)"/>
    ${guide}<circle cx="180" cy="106" r="4" fill="#1d3033"/>
    <text x="18" y="25" class="phen-qibla-caption">กิบลัต ${format(q,1)}°</text>
    ${length!==null&&length>=.001?'<text x="346" y="198" text-anchor="end" class="phen-shadow-caption">เส้นประ = แนวปลายเงากลับโคน</text>':''}`)];
}

function tide(data) {
  const y=123-34*data.level;
  const shoreline=132+(180-y)*173/111;
  const graphPoints=data.samples.map((value,i)=>[24+312*i/(data.samples.length-1),107-68*value]);
  const current=[24+312*data.hour/24,107-68*data.level];
  return diagram([
    [`ชายฝั่งสมมติ · ${data.status}`,panel('ระดับน้ำและตำแหน่งแนวน้ำบนชายหาด',`
      <rect width="360" height="213" class="phen-blue-sky"/>
      <path d="M0 180H132L305 69H360V213H0Z" fill="#d7b47d"/>
      <path d="M0 ${y}H${shoreline}L132 180H0Z" class="phen-tide-water"/>
      ${[105,123,141].map((value,i)=>`<path d="M8 ${value}H43" class="phen-night-arc"/><text x="47" y="${value+5}">${['สูง','อ้างอิง','ต่ำ'][i]}</text>`).join('')}
      <path d="M3 ${y}H${shoreline}" class="phen-waterline"/>
      <circle cx="${shoreline}" cy="${y}" r="4" fill="#ecfff4"/>
      <path d="M301 61V33H331V61 M296 33L316 19L337 33" fill="#71665a" stroke="#524638" stroke-width="2"/>
      <text x="18" y="203">น้ำขยับเข้าและออกตามความลาดของชายหาด</text>`)],
    [`เข็มเวลา · ${format(data.hour,2)} ชั่วโมง`,panel('กราฟระดับน้ำตลอด 24 ชั่วโมง จุดสีทองคือระดับน้ำเวลาที่เลือก',`
      <rect width="360" height="213" class="phen-plan"/>
      <path d="M24 22V174H336 M24 107H336" class="phen-floor-lines"/>
      <polyline points="${graphPoints.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" class="phen-tide-graph"/>
      <path d="M${current[0]} 20V174" class="phen-tide-needle"/>
      <circle cx="${current[0]}" cy="${current[1]}" r="6" class="phen-sun-disc"/>
      <text x="24" y="194">0</text><text x="102" y="194">6</text><text x="180" y="194">12</text><text x="258" y="194">18</text><text x="344" y="194" text-anchor="end">24 ชม.</text>`)],
  ]);
}

export function localDiagram(data) {
  switch(data.kind){
    case 'seasons':return sunArc(data);
    case 'dawn':return diagram((data.light==='compare'?['false','true']:[data.light]).map(dawnPanel));
    case 'twilight':return twilight(data);
    case 'shadow':return diagram([...(data.remote?[kaabaPanel(data.remote)]:[]),personPanel(data.local),...(data.remote?[compassPanel(data.local)]:[])]);
    case 'tides':return tide(data);
  }
}
