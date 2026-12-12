import {DAY_MS, KAABA, fullMoons, solarNoonAlignment} from './phenomena-science.mjs';
import {loadPhenomenonModel} from './models.mjs';
import {nextApparentApproach} from './event-geometry.mjs';
import {sceneGuides} from './scene-guide.mjs';
import {addGroundScene, groundCamera, horizonCamera} from './ground-scenes.mjs';
import {localDiagram} from './local-diagrams.mjs';

const utc = time => time.toISOString().slice(0,16).replace('T',' ')+' UTC';
const bangkok = time => new Date(+time+7*3600000).toISOString().slice(0,16);
const hue = color => '#' + color.toString(16).padStart(6,'0');
function fallback(model, camera) {
  const {center,halfHeight,halfWidth,yaw,pitch}=camera;
  const vw=640,vh=360,pixels=Math.min(vw/2/halfWidth,vh/2/halfHeight);
  const project=point=>{
    const [x,y,z]=point.map((value,i)=>value-center[i]);
    const depth=x*Math.sin(yaw)+z*Math.cos(yaw);
    return [vw/2+pixels*(x*Math.cos(yaw)-z*Math.sin(yaw)),
      vh/2-pixels*(y*Math.cos(pitch)-depth*Math.sin(pitch)),depth*Math.cos(pitch)+y*Math.sin(pitch)];
  };
  const strokes=lines=>lines.map(line=>
    `<polyline fill="none" stroke="${hue(line.c)}" opacity="${line.alpha}" points="${line.points.map(p=>project(p).slice(0,2).map(v=>v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
  const balls=model.spheres.map(ball=>({ball,p:project(ball.p)})).sort((a,b)=>a.p[2]-b.p[2]).map(({ball,p:[x,y]})=>{
    const color=ball.illumination?0x243244:ball.c;
    return `<circle cx="${x}" cy="${y}" r="${ball.r*pixels}" fill="${hue(color)}"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${vw} ${vh}" aria-hidden="true">`+strokes(model.lines.filter(line=>!line.fallback))+balls+
    strokes(model.lines.filter(line=>line.fallback))+'</svg>';
}

function graph([title,samples]) {
  const clean=samples.filter(Number.isFinite);
  if(!clean.length) return '';
  const low=Math.min(...clean),high=Math.max(...clean),range=high-low || 1;
  const length=Math.max(samples.length-1,1);
  const path=samples.map((value,index)=>{
    if(!Number.isFinite(value)) return '';
    const move=!index||!Number.isFinite(samples[index-1])?'M':'L';
    return `${move}${8+index*284/length},${55-(value-low)*44/range}`;
  }).join(' ');
  return `<figure class="phen-graph"><figcaption>${title} <small>${low.toFixed(2)} ถึง ${high.toFixed(2)}</small></figcaption>
    <svg viewBox="0 0 300 62" role="img" aria-label="กราฟ ${title}"><path d="M8 7V55H292" class="phen-graph-axis"/><path d="${path}" class="phen-graph-series"/></svg></figure>`;
}

function controlMarkup(field) {
  const id='phen-control-'+field.key;
  const input=field.values
    ? `<select id="${id}" data-model-control="${field.key}">${field.values.map(([v,name])=>`<option value="${v}">${name}</option>`).join('')}</select>`
    : `<input id="${id}" type="range" data-model-control="${field.key}" min="${field.min}" max="${field.max}" step="${field.step}"><output for="${id}" data-model-output="${field.key}"></output>`;
  return `<label for="${id}">${field.label}${input}</label>`;
}
const timedControls = (provinceOptions, locate) => `<fieldset class="phen-time"><legend>วัน เวลา และจุดสังเกต</legend>
  <label>เวลาไทย (UTC+7)<input type="datetime-local" min="1800-01-01T00:00" max="2199-12-31T23:59" data-model-time></label>
  <label>ละติจูด (°)<input type="number" min="-89.9" max="89.9" step="any" data-model-lat></label>
  <label>ลองจิจูด (°)<input type="number" min="-180" max="180" step="any" data-model-lon></label>
  <label>จุดสังเกต<select data-model-site><option value="">พิกัดที่ระบุ</option>
  <optgroup label="จังหวัดในประเทศไทย">${provinceOptions}</optgroup>
  <optgroup label="เมืองต่างประเทศ"><option value="21.4225,39.8262">มักกะฮ์, ซาอุดีอาระเบีย</option><option value="1.3521,103.8198">สิงคโปร์</option><option value="-6.2088,106.8456">จาการ์ตา, อินโดนีเซีย</option><option value="51.5072,-.1276">ลอนดอน, สหราชอาณาจักร</option></optgroup></select></label>
  ${locate?'<button class="reader-action" type="button" data-model-locate>ใช้ตำแหน่งปัจจุบัน</button><p class="reader-meta" role="status" data-model-location-note></p>':''}
  </fieldset>`;

function eventDate(A,key,state,values) {
  const t=state.time, year=t.getUTCFullYear();
  if(key==='newMoon') return A.SearchMoonPhase(0,t,31).date;
  if(key==='closest'){
    const event=nextApparentApproach(A,values.body,values.other,t,new Date(+t+400*DAY_MS));
    if(!event) throw new RangeError('No minimum in the search window');
    values.separation=event.separation;
    return event.date;
  }
  if(key==='venusPeak') return A.SearchPeakMagnitude('Venus',t).time.date;
  if(key==='venusElongation') return A.SearchMaxElongation('Venus',t).time.date;
  if(key==='opposition') return A.SearchRelativeLongitude(values.body,0,t).date;
  if(key==='nearFull'||key==='farFull') {
    const dates=fullMoons(A,year);
    const index=dates.indexOf(dates.reduce((a,b)=>(key==='nearFull'?a.km<b.km:a.km>b.km)?a:b));
    values.month=index+1;
    return dates[index].time.date;
  }
  return A.Seasons(year)[key].date;
}

export async function mountPhenomenaLab(host,id,provinces=[]) {
  const definition=await loadPhenomenonModel(id), A=globalThis.Astronomy;
  const guidebook=sceneGuides[id];
  const controls=definition.controls.map(field=>field.key==='view'?{...field,values:field.values.map(([key,title])=>[key,guidebook[key]?.[0]||title])}:field);
  if(!host.isConnected || host.closest('.modal-overlay')?.inert) return;
  const date = new Date();
  const defaults=Object.fromEntries(definition.controls.map(field=>[field.key,field.value]));
  const initial={time:date,lat:13.7563,lon:100.5018};
  let values={...defaults}, state={...initial};
  if(id==='lunar-phases'||id==='earthshine'){
    state.time=A.SearchMoonPhase(0,date,31).date;
    if(id==='lunar-phases') defaults.offset=values.offset=7.4;
  }
  if(definition.defaultView) defaults.view=values.view=definition.defaultView;
  if(definition.alignment){
    const location=definition.alignment==='kaaba'?KAABA:[state.lat,state.lon];
    const events=solarNoonAlignment(A,date.getUTCFullYear(),...location);
    const first=events[0];
    if(first) state.time=first.date;
    else state.time=A.SearchHourAngle('Sun',new A.Observer(...location,0),0,date).time.date;
  }
  if(id==='seasons') state.time=A.Seasons(date.getUTCFullYear()).mar_equinox.date;
  if(id==='conjunction'){
    defaults.body=values.body='Jupiter';
    defaults.other=values.other='Saturn';
    state.time=new Date('2020-12-21T18:26:00Z');
  }
  if(id==='opposition') state.time=A.SearchRelativeLongitude(values.body,0,date).date;
  if(id==='planetary-transit') state.time=A.SearchTransit(values.body,date).start.date;
  let diagramSelected=false;
  let view, model, timer, frame, disposed=false, step=-1, visible=true, webglRequested=false, webglUnavailable=false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const signal=new AbortController();
  const events={signal:signal.signal};
  const provinceOptions=provinces.map(({name,lat,lon})=>{
    const option=new Option(name,`${lat},${lon}`);
    return option.outerHTML;
  }).join('');
  const spinner=definition.controls.find(field=>field.key===definition.spinner) || definition.controls.find(field=>field.min!=null);
  const viewControl=controls.find(field=>field.key==='view');
  const sceneControls=`<div class="phen-model-controls">${controls.filter(field=>field.key!=='view').map(controlMarkup).join('')}</div>`;
  host.innerHTML=`<div class="phen-lab phen-general-lab">
    <div class="phen-scene-heading">
      <div><strong data-model-title></strong><p data-model-cue></p></div>
      ${viewControl?controlMarkup(viewControl):''}
    </div>
    ${definition.guide.length?`<div class="phen-scenario-buttons" role="group" aria-label="เลือกตัวอย่าง">${definition.guide.map(([title],index)=>`<button type="button" class="reader-action" data-model-scenario="${index}" aria-pressed="false">${title}</button>`).join('')}</div><p data-model-scenario-note class="reader-meta" aria-live="polite" hidden></p>`:''}
    <div class="phen-lab-controls" role="group" aria-label="ควบคุมฉาก">
      <button class="reader-action" type="button" data-model-play aria-pressed="false">เล่นการเปลี่ยนแปลง</button>
      <button class="reader-action" type="button" data-model-reset>คืนค่าเริ่มต้น</button>
      <label class="phen-label-toggle"><input type="checkbox" data-model-labels checked> ป้ายในฉาก</label>
      <button class="reader-action" type="button" data-model-fullscreen>ขยายฉาก</button>
      <button class="reader-action" type="button" data-model-zoom="0.8" aria-label="ซูมเข้า" disabled>＋</button>
      <button class="reader-action" type="button" data-model-zoom="1.25" aria-label="ซูมออก" disabled>−</button>
    </div>
    ${definition.quick?sceneControls:''}
    <button type="button" class="reader-action" data-model-chart hidden>ดูแผนภาพประกอบ</button>
    <div data-model-visual>
      <div data-model-diagram tabindex="0" role="region" aria-label="แบบจำลองจากพื้นโลก" hidden></div>
      <div class="phen-model-stage" tabindex="0" role="region" aria-label="ฉากแบบจำลอง ลากหรือใช้ปุ่มลูกศรเพื่อหมุน" data-model-stage${definition.diagramOnly?' hidden':''}>
        <div class="phen-model-fallback" data-model-fallback></div>
      </div>
    </div>
    <p class="reader-meta" data-model-mode>กำลังตรวจการรองรับฉากสามมิติ</p>
    <p class="reader-meta" data-model-note></p>
    ${definition.quick?'':sceneControls}
    ${definition.timed ? timedControls(provinceOptions,definition.alignment==='kaaba') : ''}
    ${definition.alignment ? `<div class="phen-event-tools"><button class="reader-action" type="button" data-model-find>${definition.alignment==='kaaba'?'ค้นหาวันดวงอาทิตย์ใกล้จุดเหนือกะอ์บะฮ์':'ค้นหาวันดวงอาทิตย์ใกล้เหนือศีรษะ ณ พิกัดที่เลือก'}</button><div data-model-events aria-live="polite"></div></div>` : ''}
    <details class="reader-disclosure"><summary><strong>บททดลองแบบมีคำแนะนำ</strong></summary>
      <p data-model-step aria-live="polite">เริ่มบททดลองเพื่อเปลี่ยนตัวแปรทีละขั้น แล้วสังเกตค่าด้านล่าง</p>
      <div class="phen-lab-controls"><button class="reader-action" type="button" data-model-prev disabled>ย้อนขั้น</button><button class="reader-action" type="button" data-model-next>เริ่มทดลอง</button><button class="reader-action" type="button" data-model-done disabled>ทดลองอิสระ</button></div>
    </details>
    <dl class="phen-model-metrics" data-model-metrics></dl>
    <div class="phen-model-graphs" data-model-graphs></div>
    <ul class="phen-model-legend" aria-label="วัตถุในฉาก" data-model-legend></ul>
    <p class="reader-meta" aria-live="polite" data-model-error></p>
  </div>`;
  const find=part=>host.querySelector('[data-model-'+part+']');
  const stage=find('stage'), flat=find('fallback'), play=find('play');
  const sliders=[...host.querySelectorAll('[data-model-control]')];
  const zooms=[...host.querySelectorAll('[data-model-zoom]')];

  function sync() {
    for(const el of sliders) el.value=values[el.dataset.modelControl];
    if(definition.timed){
      find('time').value=bangkok(state.time);
      find('lat').value=state.lat;
      find('lon').value=state.lon;
    }
  }

  function paint() {
    frame=undefined;
    for(const el of sliders) {
      if(el.type==='range') host.querySelector(`[data-model-output="${el.dataset.modelControl}"]`).value=el.value;
    }
    if(id==='twilight'){
      const natural=values.light==='natural';
      for(const el of sliders){
        const key=el.dataset.modelControl;
        if(key==='light') continue;
        el.closest('label').hidden=!natural||(values.mode==='local'&&key!=='mode');
      }
      find('time').closest('fieldset').hidden=!natural||values.mode!=='local';
      play.disabled=!natural||values.mode==='local';
    }
    try {model=definition.build(values,state,A);addGroundScene(model);}
    catch {find('error').textContent='คำนวณเงื่อนไขนี้ไม่ได้ ลองเปลี่ยนวันหรือตั้งค่าใหม่';return;}
    find('error').textContent='';
    find('metrics').innerHTML=model.metrics.map(([key,value])=>`<div><dt>${key}</dt><dd>${value}</dd></div>`).join('');
    find('graphs').innerHTML=model.plot?.map(graph).join('') || '';
    find('note').textContent=model.hint;
    find('legend').innerHTML=[...new Set(model.marks.map(mark=>mark[1]))].map(label=>`<li>${label}</li>`).join('');
    const [title,cue,camera]=guidebook[values.view || 'space'];
    if(find('title').textContent!==title){
      find('title').textContent=title;
      find('cue').textContent=cue;
    }
    renderVisual(camera);
  }

  function renderVisual(camera){
    const hasDiagram=Boolean(model.diagram);
    const target=find('diagram');
    const showChart=hasDiagram&&(diagramSelected||webglUnavailable);
    find('chart').hidden=!hasDiagram||webglUnavailable;
    find('chart').textContent=showChart?'ดูฉากสามมิติ':'ดูแผนภาพประกอบ';
    target.hidden=!showChart;
    stage.hidden=showChart;
    for(const button of zooms) button.disabled=showChart||!view;
    if(find('labels')) find('labels').closest('label').hidden=showChart;
    if(showChart){
      target.innerHTML=localDiagram(model.diagram);
      find('mode').textContent='';
      return;
    }
    stage.dataset.sky=model.skyStyle||'space';
    stage.style.setProperty('--phen-sky',model.sky ?? 0);
    if(view) {
      const groundFrame=['twilight','dawn'].includes(model.diagram?.kind)?horizonCamera:groundCamera;
      view.render(model,hasDiagram?groundFrame:camera);
      const help=model.front?'ภาพตามแนวสายตา · ใช้ปุ่มซูมหรือกางสองนิ้วเพื่อดูรายละเอียด':'ลากเพื่อหมุน หรือใช้ปุ่มลูกศรเมื่อโฟกัสฉาก';
      find('mode').textContent=help;
      stage.setAttribute('aria-label',help);
    } else {
      flat.innerHTML=fallback(model,camera);
      find('mode').textContent=webglUnavailable?'แผนภาพสำรองแบบสองมิติ':'กำลังเปิดฉากสามมิติ';
      load3D();
    }
  }

  find('chart').addEventListener('click',()=>{diagramSelected=!diagramSelected;schedule();},events);

  function load3D(){
    if(webglRequested) return;
    webglRequested=true;
    import('./phenomena-model-view.mjs').then(module=>{
      if(disposed||!host.isConnected) return;
      view=module.mountModelView(stage,useFallback);
      flat.hidden=true;
      renderVisual(guidebook[values.view||'space'][2]);
    }).catch(()=>{if(!disposed) useFallback();});
  }

  function schedule() {
    if(!frame) frame=requestAnimationFrame(paint);
  }

  function stop() {
    clearInterval(timer);
    timer=undefined;
    play.textContent='เล่นการเปลี่ยนแปลง';
    play.setAttribute('aria-pressed','false');
  }

  play.addEventListener('click',()=>{
    if(timer){stop();return;}
    if(!spinner||!visible) return;
    guide(-1);
    play.setAttribute('aria-pressed','true');
    play.textContent='หยุด';
    const interval=motion.matches?350:105;
    const jump=Math.max(1,Math.round((spinner.max-spinner.min)/(64*spinner.step)))*spinner.step;
    timer=setInterval(()=>{
      if(!visible || document.hidden){stop();return;}
      const next=values[spinner.key]+jump;
      values[spinner.key]=next>spinner.max?spinner.min:+next.toFixed(5);
      sync();schedule();
    },interval);
  },events);

  for(const el of sliders) el.addEventListener('input',()=>{
    stop();
    values[el.dataset.modelControl]=el.type==='range'?Number(el.value):el.value;
    guide(-1);
    schedule();
  },events);

  if(definition.timed){
    find('time').addEventListener('change',()=>{
      const next=new Date(find('time').value+'+07:00');
      if(!find('time').validity.valid || !Number.isFinite(+next)) return;
      state.time=next;
      guide(-1);
      find('events')?.replaceChildren();
      stop();schedule();
    },events);
    for(const key of ['lat','lon']) {
      find(key).addEventListener('change',()=>{
        const input=find(key), value=input.valueAsNumber;
        if(!Number.isFinite(value)||!input.validity.valid) return;
        state[key]=value;
        find('site').value='';
        find('events')?.replaceChildren();
        stop();schedule();
      },events);
    }
    find('site').addEventListener('change',()=>{
      if(!find('site').value) return;
      [state.lat,state.lon]=find('site').value.split(',').map(Number);
      find('events')?.replaceChildren();
      sync();stop();schedule();
    },events);
  }

  find('locate')?.addEventListener('click',()=>{
    const notice=find('location-note');
    if(!navigator.geolocation) {notice.textContent='เบราว์เซอร์นี้ไม่รองรับตำแหน่งปัจจุบัน';return;}
    notice.textContent='กำลังขอตำแหน่งจากอุปกรณ์';
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(disposed) return;
      if(Math.abs(coords.latitude)>89.9){notice.textContent='ตำแหน่งนี้อยู่นอกช่วงที่รองรับ';return;}
      state.lat=Number(coords.latitude.toFixed(5));state.lon=Number(coords.longitude.toFixed(5));
      find('site').value='';find('events').replaceChildren();
      notice.textContent='ใช้พิกัดจากอุปกรณ์แล้ว';sync();stop();schedule();
    },()=>{if(!disposed) notice.textContent='ไม่ได้รับตำแหน่งจากอุปกรณ์ ใช้พิกัดที่กรอกหรือตัวเลือกจังหวัดได้';},{timeout:10000});
  },events);

  find('find')?.addEventListener('click',()=>{
    const results=find('events');
    results.replaceChildren();
    try {
      const where=definition.alignment==='kaaba'?KAABA:[state.lat,state.lon];
      const dates=solarNoonAlignment(A,state.time.getUTCFullYear(),...where);
      if(!dates.length) results.textContent='ไม่พบวันที่ดวงอาทิตย์ผ่านใกล้จุดเหนือศีรษะ ณ ละติจูดนี้';
      for(const candidate of dates){
        const button=document.createElement('button');
        button.type='button';button.className='reader-action';
        button.textContent=bangkok(candidate.date).replace('T',' ')+' ICT · '+utc(candidate.date);
        button.addEventListener('click',()=>{
          stop();state.time=candidate.date;values.minutes=0;guide(-1);sync();schedule();
        },events);
        results.append(button);
      }
    }catch {results.textContent='คำนวณวันดวงอาทิตย์ใกล้จุดเหนือศีรษะไม่ได้';}
  },events);

  function guide(index,showQuickNote=false){
    step=index;
    const count=definition.guide.length;
    find('prev').disabled=step<=0;
    find('next').disabled=step===count-1;
    find('done').disabled=step<0;
    find('next').textContent=step<0?'เริ่มทดลอง':'ขั้นถัดไป';
    const scenarios=[...host.querySelectorAll('[data-model-scenario]')];
    for(const button of scenarios)button.setAttribute('aria-pressed',String(+button.dataset.modelScenario===index));
    const note=find('scenario-note');
    if(note)note.hidden=!showQuickNote;
    if(step<0){find('step').textContent='ทดลองอิสระด้วยตัวควบคุมด้านบน';return;}
    stop();
    const [title,overrides,dateKey]=definition.guide[step];
    const next={...values,...overrides};
    if(dateKey){
      try {state.time=eventDate(A,dateKey,state,next);if('offset' in next)next.offset=0;}
      catch {find('step').textContent='ไม่พบเหตุการณ์สำหรับวันที่เลือก ลองเปลี่ยนปี';return;}
    }
    values=next;
    view?.reset();
    const result=dateKey==='closest'?` · มุมห่างต่ำสุดของรอบนี้ ${next.separation.toFixed(3)}° ณ ${utc(state.time)}`:'';
    if(showQuickNote&&note)note.textContent=dateKey?`${title} · ${bangkok(state.time).replace('T',' ')} เวลาไทย`:title;
    find('step').textContent=`ขั้น ${step+1}/${count} · ${title}${result} สังเกตฉากและค่าที่เปลี่ยน แล้วเลื่อนตัวควบคุมเพื่อเปรียบเทียบ`;
    sync();schedule();
  }
  for(const button of host.querySelectorAll('[data-model-scenario]'))button.addEventListener('click',()=>guide(+button.dataset.modelScenario,true),events);
  find('labels')?.addEventListener('change',()=>{stage.classList.toggle('phen-hide-labels',!find('labels').checked);},events);
  find('prev').addEventListener('click',()=>guide(step-1),events);
  find('next').addEventListener('click',()=>guide(step+1),events);
  find('done').addEventListener('click',()=>guide(-1),events);
  find('reset').addEventListener('click',()=>{stop();diagramSelected=false;state={...initial};values={...defaults};guide(-1);view?.reset();find('events')?.replaceChildren();sync();schedule();},events);
  for(const zoom of zooms) zoom.addEventListener('click',()=>view?.changeZoom(+zoom.dataset.modelZoom),events);
  const lab=host.firstElementChild;
  find('fullscreen').addEventListener('click',async ()=>{
    try {
      if(document.fullscreenElement===lab){await document.exitFullscreen();return;}
      if(lab.requestFullscreen){await lab.requestFullscreen();return;}
    } catch {
      // The enlarged inline stage also works in environments that block fullscreen.
    }
    host.classList.toggle('phen-lab-expanded');
    const expanded=host.classList.contains('phen-lab-expanded');
    find('fullscreen').textContent=expanded?'ย่อฉาก':'ขยายฉาก';
    find('fullscreen').setAttribute('aria-expanded',String(expanded));
  },events);

  document.addEventListener('fullscreenchange',()=>{
    const opened=document.fullscreenElement===lab;
    find('fullscreen').textContent=opened?'ออกจากเต็มจอ':'ขยายฉาก';
    find('fullscreen').setAttribute('aria-expanded',String(opened));
  },events);

  function useFallback(){
    view=undefined;
    webglUnavailable=true;
    find('mode').textContent='แผนภาพสำรองแบบสองมิติ';
    for(const zoom of zooms) zoom.disabled=true;
    flat.hidden=false;schedule();
  }
  const watcher=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)stop();});
  watcher.observe(find('visual'));
  host.addEventListener('phenomena-close',()=>{
    disposed=true;stop();watcher.disconnect();signal.abort();cancelAnimationFrame(frame);view?.dispose();
  },{once:true});
  const first={...state};
  Object.assign(initial,first);
  sync();paint();
}
