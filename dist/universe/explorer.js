import {bodies, landmarks, levels, planetFacts, discoveries} from './catalog.js';
import {firstTime, lastTime} from './ephemeris.js';
import {createUniverse} from './scene.js';

const $ = id => document.getElementById(id);
const number = new Intl.NumberFormat('th-TH',{maximumFractionDigits:6});
const menu = $('objects');
const level = $('level');
const byId = new Map(bodies.map(body=>[body.id,body]));
const lessonNames = {prayer:'เวลาละหมาด',sphere:'ระบบพิกัดท้องฟ้า',hilal:'การเห็นจันทร์เสี้ยว'};
const defaults = {
  labels:['แสดงชื่อวัตถุทั้งหมด',false],grid:['เส้นกริด',false],
  axes:['แกนหมุน',false],air:['ชั้นบรรยากาศ',true],shadows:['ความต่างแสงและเงา',true],
  stars:['ดาวฉากหลัง',true],glow:['แสงจากดวงอาทิตย์',true],distance:['ข้อมูลระยะทาง',true]
};
const choices = Object.fromEntries(Object.entries(defaults).map(([key,[,value]])=>[key,value]));
choices.orbits = 'hidden';
choices.immersive = false;
let mode='cinematic', staged=true, touring=false, tourTimer, tourStep=0, idleTimer;
let previousMode='cinematic';
const tourTargets=['Sun','Earth','Moon','Mars','Jupiter','Saturn','Neptune'];
choices.quality = typeof matchMedia==='function' && matchMedia('(pointer: coarse)').matches
  ? 'Low' : navigator.hardwareConcurrency >= 8 ? 'High' : 'Medium';
const settingsFields=$('settings-fields');
settingsFields.innerHTML=Object.entries(defaults).map(([key,[label,value]])=>
  `<label><input type="checkbox" data-setting="${key}" ${value?'checked':''}> ${label}</label>`).join('')+
  `<label>เส้นวงโคจร <select id="orbit-display"><option value="hidden">ซ่อน</option><option value="selected">เฉพาะวัตถุที่เลือก</option><option value="subtle">เส้นบาง</option><option value="scientific">เพื่อการศึกษา</option></select></label>
    <label>ตำแหน่งวัตถุ <select id="composition"><option value="staged">จัดองค์ประกอบ</option><option value="dated">ตามเวลา</option></select></label>
    <label>คุณภาพกราฟิก <select id="quality">${['Low','Medium','High','Ultra'].map(value=>
    `<option ${value===choices.quality?'selected':''}>${value}</option>`).join('')}</select></label>`;
level.innerHTML=levels.map(([key,label,ready])=>
  `<option value="${key}" ${ready?'':'disabled'}>${label}${ready?'':' · อยู่ในแผนพัฒนา'}</option>`).join('');
level.value='solar';
let explorer, selected='Sun', time=Date.now(), direction=1, previousFrame=0, previousStamp, frameId;
let selectedLandmark;
let controlsReady=false;

function distanceText(body) {
  if (!body.distance) return '';
  const parent = body.parent ? byId.get(body.parent).thai : 'ดวงอาทิตย์';
  return `${number.format(body.distance)} AU จาก${parent}`;
}

function renderList() {
  const query=$('object-search').value.trim().toLowerCase();
  const matches = bodies.filter(body=>[body.id,body.thai,body.arabic].some(value=>value?.toLowerCase().includes(query)));
  $('object-list').innerHTML=matches.map(body=>`
    <div class="object-row">
      <button type="button" data-pick="${body.id}" aria-current="${selected===body.id}">${body.thai}
        <small>${body.type}${choices.distance&&distanceText(body)?' · '+distanceText(body):''}</small>
      </button>
      <button type="button" data-fly="${body.id}" ${controlsReady?'':'disabled'} aria-label="เดินทางไป${body.thai}">ไป</button>
    </div>`).join('') || '<p>ไม่พบวัตถุที่ตรงกับคำค้น</p>';
}

function selectBody(id,index) {
  const body=byId.get(id);
  if (!body) return;
  selected=id;
  selectedLandmark=index;
  explorer?.select(id);
  $('object-info').hidden=false;
  explorer?.layout(true);
  const detail=landmarks[id]?.[index];
  const atmosphereOnly=/ดาวแก๊ส|ดาวน้ำแข็ง/.test(body.type);
  const image = body.texture && (body.texture === 'moon' ? '../lunar-surface-small.webp' : `textures/${body.texture}.webp`);
  const physical=planetFacts[id];
  const discovery=discoveries[id];
  const facts=[
    ...(body.radius ? [['รัศมีเฉลี่ย',number.format(body.radius)+' กม.'],['เส้นผ่านศูนย์กลาง',number.format(body.radius*2)+' กม.']] : []),
    ...(choices.distance&&body.distance ? [[body.id==='Halley'?'กึ่งแกนเอก':'ระยะวงโคจรเฉลี่ย',distanceText(body)]] : []),
    ...(body.period ? [['คาบโคจร',number.format(body.period)+' วัน']] : []),
    ...(body.spin ? [['คาบหมุน',number.format(body.spin)+' วัน']] : []),
    ...(body.tilt!=null ? [['ความเอียงแกนโดยประมาณ',number.format(body.tilt)+'°']] : []),
    ...(physical ? [['มวล',physical[0]+' กก.'],['ความหนาแน่น',number.format(physical[1])+' กก./ม³'],
      ['ความเร่งโน้มถ่วง',number.format(physical[2])+' ม./วินาที²'],['อุณหภูมิเฉลี่ย',physical[3]+' °C']] : []),
    ...(body.air ? [['บรรยากาศ',body.air]] : [])
  ];
  $('info-content').innerHTML=`
    <h2>${body.thai}</h2>
    <p><span lang="en">${body.id}</span>${body.arabic?` · <bdi lang="ar" dir="rtl">${body.arabic}</bdi>`:''} · ${body.type}</p>
    ${image?`<img src="${image}" alt="ภาพข้อมูลพื้นผิวหรือบรรยากาศของ${body.thai}" loading="lazy">`:''}
    <dl>${facts.map(([label,value])=>`<dt>${label}</dt><dd>${value}</dd>`).join('')}</dl>
    ${discovery?`<p>การค้นพบ · <a href="${discovery[1]}">${discovery[0]}</a></p>`:''}
    <nav aria-label="การกระทำ">${controlsReady?`
      <button type="button" data-action="fly">เดินทาง</button><button type="button" data-action="follow">ติดตาม</button>
      ${body.radius&&body.id!=='Sun'?`<button type="button" data-action="surface">${atmosphereOnly?'สำรวจชั้นบรรยากาศ':'สำรวจพื้นผิว'}</button>`:''}
      ${body.period?`<button type="button" data-action="orbit" aria-pressed="${choices.orbits==='selected'}">เส้นวงโคจร</button>`:''}
    `:''}</nav>
    ${landmarks[id]?`<fieldset><legend>ตำแหน่งบนพื้นผิว</legend>${landmarks[id].map(([name],i)=>
      `<button type="button" data-landmark="${i}" aria-pressed="${index===i}">${name}</button>`).join(' ')}
      ${detail?`<p><strong>${detail[0]}</strong> · ${detail[1]}°, ${detail[2]}°<br>${detail[3]} · <a href="${detail[4]}">แหล่งข้อมูล</a></p>`:''}</fieldset>`:''}
    ${body.id==='Halley'?'<p>วงโคจรเคปเลอร์จากองค์ประกอบ JPL ณ JD 2439875.5 TDB</p>':''}
    ${!body.texture&&body.radius?'<p>ทรงกลมใช้สีประกอบการเรียนรู้</p>':''}
    <p class="source-links"><a href="${body.source}">ข้อมูลอ้างอิงของวัตถุ</a>${body.lesson?` · <a href="../#${body.lesson}">${lessonNames[body.lesson]}</a>`:''}</p>`;
  for(const button of $('object-list').querySelectorAll('[data-pick]')) {
    button.setAttribute('aria-current',String(button.dataset.pick===id));
  }
}

function fly(id, surface=false, automated=false) {
  if (!automated) stopTour();
  if (!explorer || !byId.has(id)) return;
  if(automated) {
    selected=id;
    explorer.select(id);
  } else selectBody(id);
  level.value=surface?'surface':'solar';
  explorer.flyTo(id,surface);
  $('cancel').hidden=false;
  $('status').textContent=`กำลังเดินทางไป${byId.get(id).thai}`;
  toggleMenu(false);
}

function stopTour() {
  touring=false;
  clearTimeout(tourTimer);
  $('tour').setAttribute('aria-pressed','false');
  $('tour').textContent='ทัวร์ระบบสุริยะ';
}

function nextTourStop() {
  if(!touring) return;
  if(tourStep>=tourTargets.length) {stopTour();return;}
  fly(tourTargets[tourStep++],false,true);
}

function endFlight(interrupted=false) {
  $('cancel').hidden=true;
  $('status').textContent='';
  if(interrupted) stopTour();
  else if(touring) tourTimer=setTimeout(nextTourStop,2450);
}

function updateDate(force=false) {
  const stamp=Math.floor(time/60000);
  if (force||stamp!==previousStamp) {
    $('date').value=new Date(time).toISOString().slice(0,16);
    previousStamp=stamp;
  }
}

function animate(now) {
  const elapsed=previousFrame ? Math.min(now-previousFrame,120) : 0;
  previousFrame=now;
  time=Math.min(lastTime,Math.max(firstTime,time+elapsed*direction*Number($('speed').value)));
  updateDate();
  explorer?.frame(time);
  frameId=requestAnimationFrame(animate);
}

function toggleMenu(open) {
  menu.classList.toggle('is-open',open);
  $('show-library').setAttribute('aria-expanded',String(open));
}

function setDirection(next) {
  direction=next;
  for(const [id,value] of [['rewind',-1],['pause',0],['forward',1]]) $(id).setAttribute('aria-pressed',String(next===value));
}

$('object-list').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if (button?.dataset.fly) fly(button.dataset.fly);
  if (button?.dataset.pick) {if(controlsReady) fly(button.dataset.pick); else selectBody(button.dataset.pick);toggleMenu(false);}
});
$('object-search').addEventListener('input',()=>{renderList();toggleMenu(true);});
$('object-search').addEventListener('keydown',event=>{
  if(event.key==='Enter') {
    const first=$('object-list').querySelector('[data-pick]');
    if(first) controlsReady?fly(first.dataset.pick):selectBody(first.dataset.pick);
  }
});
$('info-content').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if (!button) return;
  if (button.dataset.landmark!=null) selectBody(selected,Number(button.dataset.landmark));
  if(button.dataset.action==='fly') fly(selected);
  if(button.dataset.action==='surface') fly(selected,true);
  if(button.dataset.action==='follow'){
    $('camera-mode').value='follow';
    explorer?.cameraMode('follow');
  }
  if(button.dataset.action==='orbit'){
    const enabled=choices.orbits!=='selected';
    changeOrbit(enabled?'selected':'hidden');
    button.setAttribute('aria-pressed',String(enabled));
  }
});
$('hide-info').onclick=()=>{$('object-info').hidden=true; explorer?.layout(false);};
$('show-library').onclick=()=>toggleMenu(!menu.classList.contains('is-open'));
$('camera-mode').onchange=event=>explorer?.cameraMode(event.target.value);
level.onchange=()=>{if(level.value==='surface')fly(selected==='Sun'?'Earth':selected,true);else reset();};
function reset() {
  stopTour();
  endFlight();
  $('camera-mode').value='free';
  level.value='solar';
  explorer?.reset();
}
$('reset').onclick=reset;
$('cancel').onclick=()=>{stopTour();explorer?.cancel();};
$('tour').onclick=()=>{
  if(!explorer) return;
  if(touring){stopTour();explorer.cancel();return;}
  touring=true;
  tourStep=0;
  $('tour').textContent='หยุดทัวร์';
  $('tour').setAttribute('aria-pressed','true');
  $('object-info').hidden=true;
  explorer.layout(false);
  nextTourStop();
};

function setComposition(value) {
  staged=value&&$('scale').value!=='real';
  $('composition').value=staged?'staged':'dated';
  $('stage-note').hidden=!staged;
  explorer?.setComposition(staged);
  reset();
}

function changeOrbit(value) {
  choices.orbits=value;
  $('orbit-display').value=value;
  if(value!=='hidden'&&staged) setComposition(false);
  explorer?.setOptions(choices);
}

function wakeImmersive() {
  if(mode!=='immersive') return;
  const root=$('explorer');
  root.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>root.classList.add('idle'),1850);
}

function displayMode(next) {
  if(next==='immersive') previousMode=mode;
  mode=next;
  choices.immersive=mode==='immersive';
  $('display-mode').value=mode;
  $('explorer').classList.toggle('immersive',choices.immersive);
  $('immersive-actions').hidden=!choices.immersive;
  $('explorer').classList.remove('idle');
  clearTimeout(idleTimer);
  if(choices.immersive) wakeImmersive();
  else {
    changeOrbit(next==='scientific'?'scientific':'hidden');
    choices.labels=next==='scientific';
    settingsFields.querySelector('[data-setting=labels]').checked=choices.labels;
    if(next==='scientific'&&staged) setComposition(false);
  }
  explorer?.setOptions(choices);
}
$('display-mode').onchange=event=>displayMode(event.target.value);
$('leave-immersive').onclick=()=>displayMode(previousMode);
for(const event of ['pointermove','pointerdown','keydown','focusin']) $('explorer').addEventListener(event,wakeImmersive);
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape') return;
  if(mode==='immersive') displayMode(previousMode);
  else if(touring){stopTour();explorer?.cancel();}
});
$('viewport').addEventListener('pointerdown',stopTour);
$('scale').onchange=()=>{
  const real=$('scale').value==='real';
  $('scale-note').textContent=real?'1 AU = 149.6 ล้านกม. · ขนาดวัตถุและระยะใช้อัตราส่วนเดียวกัน':'ขยายขนาดวัตถุและปรับระยะเพื่อให้เห็นง่าย';
  explorer?.applyScale(real);
  if(real&&staged) setComposition(false);
  else reset();
};
$('rewind').onclick=()=>setDirection(-1);
$('pause').onclick=()=>setDirection(direction===0?1:0);
$('forward').onclick=()=>setDirection(1);
$('now').onclick=()=>{time=Date.now();updateDate(true);};
$('date').addEventListener('focus',()=>setDirection(0));
$('date').addEventListener('change',event=>{
  const value=Date.parse(event.target.value+'Z');
  if(Number.isFinite(value))time=Math.min(lastTime,Math.max(firstTime,value));
  updateDate(true);
});
settingsFields.addEventListener('change',event=>{
  const {target}=event;
  if(target.id==='quality') choices.quality=target.value;
  else if(target.id==='orbit-display') {changeOrbit(target.value);return;}
  else if(target.id==='composition') {
    if(target.value==='staged') {
      $('scale').value='education';
      $('scale').dispatchEvent(new Event('change'));
      changeOrbit('hidden');
    }
    setComposition(target.value==='staged');
    return;
  }
  else if(target.dataset.setting) choices[target.dataset.setting]=target.checked;
  if(target.dataset.setting==='distance'){
    renderList();
    if(!$('object-info').hidden) selectBody(selected,selectedLandmark);
  }
  explorer?.setOptions(choices);
});
for(const id of ['settings','help']){
  const dialog=$(id);
  $('show-'+id).onclick=()=>dialog.showModal();
  dialog.querySelector('.dialog-close').onclick=()=>dialog.close();
}
const fullscreenButtons=[$('fullscreen'),$('immersive-fullscreen')];
for(const button of fullscreenButtons){
  button.hidden=!document.fullscreenEnabled;
  button.onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await $('explorer').requestFullscreen();
    } catch { $('status').textContent='เปิดโหมดเต็มจอไม่สำเร็จ'; }
  };
}
document.addEventListener('fullscreenchange',()=>{
  for(const button of fullscreenButtons) button.setAttribute('aria-pressed',String(!!document.fullscreenElement));
});

try{
  explorer=createUniverse($('viewport'),$('world-overlay'),{
    onPick:id=>choices.immersive?explorer.select(id):fly(id),onFly:fly,onLandmark:selectBody,onArrival:endFlight,
    onScale(km) {
      const ruler=$('distance-ruler');
      ruler.hidden=km==null;
      if(km==null) return;
      const label=km>=1495978.707 ? `≈ ${number.format(km/149597870.7)} AU` : `≈ ${number.format(km)} กม.`;
      if(ruler.textContent!==label) ruler.textContent=label;
    }
  });
  if(explorer.software) {
    choices.quality='Low';
    $('quality').value='Low';
  }
  explorer.applyScale(false);
  explorer.setOptions(choices);
  explorer.reset();
  controlsReady=true;
  setDirection(1);
  frameId=requestAnimationFrame(animate);
  window.addEventListener('pagehide',event=>{
    cancelAnimationFrame(frameId);
    if(!event.persisted)explorer.dispose();
  });
  window.addEventListener('pageshow',event=>{if(event.persisted){previousFrame=0;frameId=requestAnimationFrame(animate);}});
}catch(error){
  console.error(error);
  $('fallback').hidden=false;
  for(const id of ['reset','level','camera-mode','tour']) $(id).disabled=true;
}
const toolbarObserver = new ResizeObserver(()=>{
  $('explorer').style.setProperty('--toolbar-height',`${document.querySelector('.timebar').offsetHeight}px`);
});
toolbarObserver.observe(document.querySelector('.timebar'));
updateDate(true);
renderList();
