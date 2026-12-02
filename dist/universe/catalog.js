// Mean radii, mean orbital distances and sidereal periods rounded from the linked references.
export const NASA = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
export const JPL = 'https://ssd.jpl.nasa.gov/sats/phys_par/';
export const HALLEY = 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=1P';
export const AU_KM = 149597870.7;
export const levels = [
  ['surface', 'พื้นผิวและชั้นบรรยากาศ', true],
  ['solar', 'ระบบสุริยะ', true],
  ['interstellar', 'อวกาศระหว่างดาว', false],
  ['milky-way', 'ทางช้างเผือก', false],
  ['intergalactic', 'อวกาศระหว่างกาแล็กซี', false],
  ['observable', 'เอกภพที่สังเกตได้', false]
];

const planets = [
  ['Sun','ดวงอาทิตย์','الشمس','ดาวฤกษ์',695700,0,0,25.38,7.25,'sun',0xffbf64,'ไฮโดรเจนและฮีเลียม','prayer'],
  ['Mercury','ดาวพุธ','عطارد','ดาวเคราะห์หิน',2439.7,.387,87.969,58.646,.034,'mercury',0xa0988f,'เอกโซสเฟียร์เบาบาง'],
  ['Venus','ดาวศุกร์','الزهرة','ดาวเคราะห์หิน',6051.8,.723,224.701,243.025,177.36,'venus_surface',0xe2b781,'คาร์บอนไดออกไซด์เป็นหลัก',null,0xffc487],
  ['Earth','โลก','الأرض','ดาวเคราะห์หิน',6371,1,365.256,.99727,23.44,'earth_daymap',0x4b8acf,'ไนโตรเจนและออกซิเจน','sphere',0x5daeff],
  ['Mars','ดาวอังคาร','المريخ','ดาวเคราะห์หิน',3389.5,1.524,686.98,1.02596,25.19,'mars',0xcb7854,'คาร์บอนไดออกไซด์เป็นหลัก',null,0xff895d],
  ['Jupiter','ดาวพฤหัสบดี','المشتري','ดาวแก๊สยักษ์',69911,5.203,4332.59,.41354,3.13,'jupiter',0xe7b879,'ไฮโดรเจนและฮีเลียม',null,0xeab873,[1.29,1.82]],
  ['Saturn','ดาวเสาร์','زحل','ดาวแก๊สยักษ์',58232,9.537,10759,.444,26.73,'saturn',0xe9cd9e,'ไฮโดรเจนและฮีเลียม',null,0xf9d59b,[1.15,2.41]],
  ['Uranus','ดาวยูเรนัส','أورانوس','ดาวน้ำแข็งยักษ์',25362,19.19,30688,.7183,97.77,'uranus',0x99d7de,'ไฮโดรเจน ฮีเลียม และมีเทน',null,0x8dd9e5,[1.64,2.01]],
  ['Neptune','ดาวเนปจูน','نبتون','ดาวน้ำแข็งยักษ์',24622,30.07,60182,.6713,28.32,'neptune',0x4e79ce,'ไฮโดรเจน ฮีเลียม และมีเทน',null,0x577fef,[1.68,2.55]],
  ['Pluto','ดาวพลูโต','بلوتو','ดาวเคราะห์แคระ',1188.3,39.48,90560,6.387,119.6,'pluto',0xbdaea2,'ไนโตรเจนเป็นหลัก'],
  ['Moon','ดวงจันทร์','القمر','ดวงจันทร์บริวาร',1737.4,.00257,27.322,27.322,6.68,'moon',0xb8b8b7,'เอกโซสเฟียร์เบาบาง','hilal']
].map(([id, thai, arabic, type, radius, distance, period, spin, tilt, texture, color, air, lesson, atmosphere, ring]) =>
  ({id, thai, arabic, type, radius, distance, period, spin, tilt, texture, color, air, lesson, atmosphere, ring,
    parent: id === 'Moon' ? 'Earth' : null, source: NASA}));

const moons = [
  ['Io','ไอโอ',1821.6,.002819,1.769,0xd6a755],
  ['Europa','ยูโรปา',1560.8,.004486,3.551,0xd2c8b8],
  ['Ganymede','แกนีมีด',2634.1,.007155,7.155,0x9b8b87],
  ['Callisto','คัลลิสโต',2410.3,.012585,16.689,0x85746f]
].map(([id,thai,radius,distance,period,color]) =>
  ({id,thai,type:'ดวงจันทร์กาลิเลียน',color,radius,distance,period,spin:period,tilt:0,parent:'Jupiter',source:JPL}));

export const bodies = [...planets, ...moons, {
  id:'Halley',thai:'ดาวหางฮัลเลย์', type:'ดาวหาง',color:0xbde2ff,period:27728.046,
  distance:17.928635,source:HALLEY
}];

// Planetary Fact Sheet: kg, kg/m³, m/s², and mean temperature in °C.
export const planetFacts = {
  Mercury: ['3.30 × 10²³',5429,3.7,167],
  Venus: ['4.87 × 10²⁴',5243,8.9,464],
  Earth: ['5.97 × 10²⁴',5514,9.8,15],
  Mars: ['6.42 × 10²³',3934,3.7,-65],
  Jupiter: ['1.898 × 10²⁷',1326,23.1,-110],
  Saturn: ['5.68 × 10²⁶',687,9.0,-140],
  Uranus: ['8.68 × 10²⁵',1270,8.7,-195],
  Neptune: ['1.02 × 10²⁶',1638,11.0,-200],
  Pluto: ['1.30 × 10²²',1850,.7,-225],
  Moon: ['7.35 × 10²²',3340,1.6,-20]
};
export const discoveries = {
  Uranus:['วิลเลียม เฮอร์เชล · ค.ศ. 1781','https://science.nasa.gov/uranus/facts/'],
  Neptune:['โยฮันน์ กัลเลสังเกตพบใน ค.ศ. 1846 จากการพยากรณ์ตำแหน่งของอูร์แบ็ง เลอ แวร์ริเย','https://science.nasa.gov/neptune/facts/'],
  Pluto:['ไคลด์ ทอมบอ · ค.ศ. 1930','https://science.nasa.gov/dwarf-planets/pluto/facts/']
};

export const landmarks = {
  Moon: [
    ['ทะเลแห่งความสงบ',8.35,30.83,'ที่ราบบะซอลต์บนด้านใกล้ของดวงจันทร์','https://planetarynames.wr.usgs.gov/Feature/3671'],
    ['จุดลงจอดอะพอลโล 11',.674,23.473,'จุดที่ยาน Eagle ลงจอดเมื่อปี 1969','https://www.nasa.gov/mission/apollo-11/'],
    ['หลุมไทโค',-43.31,-11.36,'หลุมอุกกาบาตที่มีแนวรัศมีสว่าง','https://science.nasa.gov/moon/']
  ],
  Earth: [
    ['กรุงเทพมหานคร',13.76,100.50,'ประเทศไทย','../#sphere'],
    ['ยอดเขาเอเวอเรสต์',27.99,86.93,'เทือกเขาหิมาลัย','https://earthobservatory.nasa.gov/images/151080/mount-everest']
  ],
  Mars: [
    ['โอลิมปัส มอนส์',18.65,-133.8,'ภูเขาไฟรูปโล่บนดาวอังคาร','https://science.nasa.gov/mars/'],
    ['วัลเลส มาริเนริส',-13.9,-59.2,'ระบบหุบผาขนาดใหญ่','https://science.nasa.gov/mars/'],
    ['หลุมเจเซโร',18.38,77.58,'บริเวณสำรวจของยาน Perseverance','https://science.nasa.gov/mission/mars-2020-perseverance/']
  ]
};
