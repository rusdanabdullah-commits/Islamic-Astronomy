import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
import {calendarEvents, calendarTypes} from '../dist/phenomena/calendar.mjs';
import {loadPhenomenonModel, modelIds} from '../dist/phenomena/models.mjs';
import {bearing, fullMoons, haloMinimum, horizontal, solarNoonAlignment} from '../dist/phenomena/phenomena-science.mjs';

const A = createRequire(import.meta.url)('../dist/astronomy.browser.min.js');
const date = value => new Date(value);
const sample = {time:date('2026-12-10T12:00:00Z'),lat:13.7563,lon:100.5018};
const near = (actual, expected, tolerance) => assert.ok(Math.abs(actual-expected)<=tolerance, `${actual} differs from ${expected} (tolerance: ${tolerance})`);

function setup(model) {
  return Object.fromEntries(model.controls.map(field => [field.key, field.value]));
}

test('each phenomenon executes the defaults, guide steps and individual control limits', async () => {
  assert.equal(modelIds.size,18);
  for(const id of modelIds) {
    const model=await loadPhenomenonModel(id);
    const defaults=setup(model);
    const settings=model.controls.flatMap(field => field.values
      ? field.values.map(([value]) => ({[field.key]:value}))
      : [{[field.key]:field.min},{[field.key]:field.max}]);
    for(const overrides of [{}, ...model.guide.map(step=>step[1]), ...settings]) {
      const scene=model.build({...defaults,...overrides},sample,A);
      assert.ok(scene.metrics.length>=2,id);
      assert.ok(scene.diagram || scene.spheres.length || scene.lines.length,id);
      for(const {p,r} of scene.spheres) assert.ok(p.every(Number.isFinite) && Number.isFinite(r) && r>0,id);
      for(const {points,alpha} of scene.lines) assert.ok(points.every(p=>p.every(Number.isFinite)) && alpha>=0 && alpha<=1,id);
      for(const [,value] of scene.metrics) assert.doesNotMatch(String(value),/NaN|undefined|Infinity/,id);
    }
  }
  await assert.rejects(loadPhenomenonModel('missing'),RangeError);
});

test('lunar eclipse classification depends on the two shadow radii', async () => {
  const m=await loadPhenomenonModel('lunar-eclipse');
  const defaults=setup(m);
  const kinds=[['เต็มดวง',.15],['บางส่วน',1.09],['เงามัว',1.62],['พ้นเงา',2.1]];
  for(const [kind,node] of kinds) assert.equal(m.build({...defaults,node},sample,A).metrics[0][1],kind);
});

test('March 2025 total lunar eclipse and Mercury transit match NASA GSFC to ~two minutes', () => {
  // https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2025Mar14T.pdf
  const lunar=A.SearchLunarEclipse(date('2025-03-01T00:00:00Z'));
  assert.equal(lunar.kind,'total');
  near(+lunar.peak.date,+date('2025-03-14T06:58:00Z'),120000);
  for(const [halfDuration,begin] of [[lunar.sd_penum,'03:57'],[lunar.sd_partial,'05:09'],[lunar.sd_total,'06:26']]){
    near(+lunar.peak.date-halfDuration*60000,+date(`2025-03-14T${begin}:00Z`),120000);
  }

  // https://eclipse.gsfc.nasa.gov/transit/Transit2019MON_GSFC.html
  const mercury=A.SearchTransit('Mercury',date('2019-01-01T00:00:00Z'));
  near(+mercury.start.date,+date('2019-11-11T12:35:00Z'),120000);
  near(+mercury.peak.date,+date('2019-11-11T15:20:00Z'),120000);
  near(+mercury.finish.date,+date('2019-11-11T18:04:00Z'),120000);
});

test('the 22° path and Qibla direction agree with refraction and great-circle geometry', () => {
  near(haloMinimum(1.31),21.84,.04);
  const kaaba=[21.42250833,39.82616111];
  const deduced=bearing(sample.lat,sample.lon,...kaaba);
  near(deduced,286.86,.5);
  const days=solarNoonAlignment(A,2026,...kaaba);
  assert.equal(days.length,2);
  assert.deepEqual(days.map(t=>t.date.toISOString().slice(5,10)),['05-28','07-15']);
  for(const t of days) {
    const overhead=horizontal(A,'Sun',t.date,...kaaba);
    const fromThailand=horizontal(A,'Sun',t.date,sample.lat,sample.lon);
    assert.ok(overhead.altitude>89.8 && fromThailand.altitude>0);
    near(fromThailand.azimuth,deduced,.25);
  }
  assert.equal(solarNoonAlignment(A,2026,51.5,-.12).length,0);
});

test('a year of full moons occupies plausible distances and calendars filter in ICT', () => {
  const moons=fullMoons(A,2026);
  assert.ok(moons.length===12 || moons.length===13);
  assert.ok(moons.every(({km})=>km>350000 && km<415000));
  const all=calendarEvents(A,2026);
  assert.ok(all.every((row,i)=>!i || +all[i-1].time.date<=+row.time.date));
  for(const type of Object.keys(calendarTypes)) assert.ok(calendarEvents(A,2026,0,type).every(row=>row.id===type));
  const march=calendarEvents(A,2025,3,'lunar-eclipse');
  assert.equal(march.length,1);
  assert.match(march[0].title,/เต็มดวง/);
  assert.match(march[0].time.date.toISOString(),/^2025-03-14/);
  assert.equal(calendarEvents(A,2019,11,'planetary-transit').length,1);
  const july=calendarEvents(A,2026,7);
  for(const event of july) assert.equal(new Date(+event.time.date+7*3600000).getUTCMonth(),6);
});

test('the 2020 Jupiter–Saturn closest approach agrees with the NASA image record', async () => {
  const {nextApparentApproach}=await import('../dist/phenomena/event-geometry.mjs');
  // https://images.nasa.gov/details/NHQ202012210003 reports 0.1° on December 21.
  const start=date('2020-12-01T00:00:00Z'), end=date('2021-01-01T00:00:00Z');
  const event=nextApparentApproach(A,'Jupiter','Saturn',start,end);
  assert.equal(event.date.toISOString().slice(0,10),'2020-12-21');
  near(event.separation,.1,.005);
  assert.equal(nextApparentApproach(A,'Saturn','Saturn',start,end),null);
});

test('topocentric transit contacts remain ordered and mark daylight independently', async () => {
  const {transitContacts}=await import('../dist/phenomena/event-geometry.mjs');
  const transit=A.SearchTransit('Mercury',date('2019-11-01'));
  const washington=transitContacts(A,'Mercury',transit,{lat:38.9,lon:-77.04});
  assert.deepEqual(washington.map(row=>row.name),['I','II','สูงสุด','III','IV']);
  assert.ok(washington.every((row,i)=>row.altitude>0 && (!i || +row.time>+washington[i-1].time)));
  near(+washington[0].time,+transit.start.date,240000);
  near(+washington.at(-1).time,+transit.finish.date,240000);
  const bangkok=transitContacts(A,'Mercury',transit,sample);
  assert.ok(bangkok.every(row=>row.altitude<0));
});

test('the calendar distinguishes local solar visibility and reports only sourced meteor dates', () => {
  const dallas=calendarEvents(A,2024,4,'solar-eclipse',{lat:32.78,lon:-96.8});
  const thailand=calendarEvents(A,2024,4,'solar-eclipse');
  assert.match(dallas[0].notes,/ที่พิกัดนี้เห็นคราสเต็มดวง/);
  assert.match(thailand[0].notes,/อยู่นอกบริเวณ/);
  const kaaba=calendarEvents(A,2026,5,'sun-over-kaaba',sample);
  assert.equal(kaaba[0].time.date.toISOString().slice(5,10),'05-28');
  assert.match(kaaba[0].notes,/เหนือขอบฟ้า/);
  assert.equal(calendarEvents(A,2025,8,'meteor-shower').length,0);
  for (const year of [2026,2027]) {
    const events=calendarEvents(A,year,1,'meteor-shower');
    assert.equal(events.length,1);
    assert.ok([3,4,5].includes(events[0].time.date.getUTCDate()));
    if(year===2027) assert.equal(events[0].time.date.getUTCDate(),4);
    assert.ok(events[0].dateOnly && events[0].source.endsWith('/quadrantids/'));
  }
});

test('each interactive model has a purpose-built camera and a reading guide for every view', async () => {
  const {sceneGuides}=await import('../dist/phenomena/scene-guide.mjs');
  assert.equal(Object.keys(sceneGuides).length,modelIds.size);
  for(const id of modelIds){
    const model=await loadPhenomenonModel(id);
    const views=model.controls.find(control=>control.key==='view')?.values.map(([key])=>key)||[model.defaultView||'space'];
    for(const key of views) {
      const [title,prompt,frame]=sceneGuides[id][key];
      assert.ok(title.length && prompt.length,id);
      assert.ok(frame.center.every(Number.isFinite)&&frame.halfWidth>0&&frame.halfHeight>0,id);
    }
  }
});

test('the rendered north axis points sunward at the June solstice and away in December', async () => {
  const model=await loadPhenomenonModel('seasons');
  const defaults=setup(model);
  for(const [event,sign] of [['jun_solstice',1],['dec_solstice',-1]]) {
    const state={...sample,time:A.Seasons(2026)[event].date};
    const scene=model.build(defaults,state,A);
    const earth=scene.spheres.find(s=>s.texture==='earth');
    const pole=scene.marks.find(([,title])=>title==='ขั้วเหนือ')[0];
    const dot=earth.p.reduce((sum,coord,i)=>sum+(pole[i]-coord)*-coord,0);
    assert.ok(sign*dot>1,event);
  }
});

test('the ground view calculates the shadow of an upright pole while the Sun is up', async () => {
  const model=await loadPhenomenonModel('solar-zenith');
  const controls={...setup(model),view:'ground',height:1.8};
  const daylight=model.build(controls,{...sample,time:date('2026-04-15T05:20:00Z')},A);
  const midnight=model.build(controls,{...sample,time:date('2026-04-15T17:00:00Z')},A);
  assert.equal(daylight.diagram.local.pole,1.8);
  const {altitude,length}=daylight.diagram.local;
  near(length,1.8/Math.tan(altitude*Math.PI/180),1e-8);
  assert.equal(midnight.diagram.local.length,null);
  assert.ok(midnight.diagram.local.altitude<0);
});

test('the four named seasonal events are shared by the lesson and calendar', async () => {
  const {seasonalEvents}=await import('../dist/phenomena/seasonal-events.mjs');
  const model=await loadPhenomenonModel('seasons');
  assert.deepEqual(seasonalEvents.map(event=>event[1]),['วสันตวิษุวัต','ครีษมายัน','ศารทวิษุวัต','เหมายัน']);
  const dates=A.Seasons(2026);
  for(const [key,name] of seasonalEvents){
    const scene=model.build({...setup(model),view:'ground'},{...sample,time:dates[key].date},A);
    assert.equal(scene.diagram.event,name);
    assert.ok(calendarEvents(A,2026,0,'seasons').some(row=>row.title.includes(name)&&+row.time.date===+dates[key].date));
  }
});

test('dawn comparison is shape-based and remains separate from the twilight altitude', async () => {
  const {localDiagram}=await import('../dist/phenomena/local-diagrams.mjs');
  const twilight=await loadPhenomenonModel('twilight');
  const compare=twilight.build(setup(twilight),sample,A);
  assert.equal(compare.diagram.kind,'dawn');
  const markup=localDiagram(compare.diagram);
  assert.match(markup,/phen-dawn-strip/);
  assert.match(markup,/phen-dawn-pillar/);
  const natural=twilight.build({...setup(twilight),light:'natural',solarAlt:-12},sample,A);
  assert.equal(natural.diagram.altitude,-12);
});

test('the local coastline levels rise, fall, and have a wider range near spring tide', async () => {
  const {tideAt}=await import('../dist/phenomena/models/tides.mjs');
  const tide=await loadPhenomenonModel('tides');
  const spring=tide.build(setup(tide),sample,A).diagram;
  const neap=tide.build({...setup(tide),phase:90},sample,A).diagram;
  assert.ok(Math.max(...spring.samples)-Math.min(...spring.samples)>Math.max(...neap.samples)-Math.min(...neap.samples));
  assert.ok(tideAt(3,0,384).rate<0);
  assert.ok(tideAt(9,0,384).rate>0);
  assert.ok(tideAt(6.2,0,384).level<tideAt(0,0,384).level);
});

test('the Kaaba and the selected observer receive separate local angles at the same instant', async () => {
  const {KAABA}=await import('../dist/phenomena/phenomena-science.mjs');
  const kaaba=await loadPhenomenonModel('sun-over-kaaba');
  const [event]=solarNoonAlignment(A,2026,...KAABA);
  const scene=kaaba.build(setup(kaaba),{...sample,time:event.date},A);
  assert.ok(scene.diagram.remote.altitude>89.8);
  assert.ok(scene.diagram.local.altitude>0 && scene.diagram.local.altitude<80);
  near(scene.diagram.local.azimuth,scene.diagram.local.q,.25);
});
