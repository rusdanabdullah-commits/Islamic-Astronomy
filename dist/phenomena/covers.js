const hubCoverMedia = {
  hubWebb: {url:'webb-deep-field.webp',caption:'สนามลึกของกระจุกกาแล็กซี SMACS 0723',credit:'NASA, ESA, CSA, STScI',source:'https://science.nasa.gov/asset/webb/webbs-first-deep-field-nircam-image/'},
  hubHubble: {url:'hubble-mystic-mountain.webp',caption:'Mystic Mountain ในเนบิวลากระดูกงูเรือ',credit:'NASA, ESA, M. Livio และทีม Hubble 20th Anniversary, STScI',source:'https://science.nasa.gov/asset/hubble/mystic-mountain-bright-pillar-in-the-carina-nebula/'},
  hubAstrolabe: {url:'learn-astrolabe.webp',caption:'แอสโทรแลบของอุมัร อิบนุ ยูซุฟ ค.ศ. 1291',credit:'The Metropolitan Museum of Art · CC0',source:'https://www.islam.museum/en/object/astrolabe-umar-ibn-yusuf/'},
};

const hubCovers = {
  cosmology: ['hubWebb','ย้อนจากรังสีพื้นหลังของเอกภพ ไปสู่กาแล็กซีและดาวรุ่นแรก'],
  quran: ['hubHubble','อ่านอายัตเกี่ยวกับฟากฟ้า พร้อมคำแปลไทยและตัฟซีร'],
  history: ['hubAstrolabe','เลือกอ่านเรื่องราวของนักดาราศาสตร์และนักคณิตศาสตร์ในโลกอิสลาม'],
  'sky-hadith': ['full_moon','อ่านตัวบทภาษาอาหรับ คำแปลไทย และที่มาของแต่ละรายงาน'],
  stars88: ['hubHubble','สำรวจกลุ่มดาวและชื่อดาวในภาษาอาหรับ ไทย และอังกฤษ'],
  sphere: ['meteors','ใช้ขอบฟ้า เมริเดียน และเส้นศูนย์สูตรฟ้าอ่านตำแหน่งวัตถุ'],
  stellarium: ['aurora','เลือกตำแหน่งและเวลาเพื่อสำรวจท้องฟ้าจากจุดที่คุณอยู่'],
  instruments: ['hubAstrolabe','ทดลองแอสโทรแลบ รูบูอ์มูญัยยับ และนาฬิกาแดด'],
  hilal: ['moon_crescent','ตรวจเวลาดวงจันทร์ตกและโอกาสเห็นหิลาลตามพิกัดและเกณฑ์ที่เลือก'],
  qibla: ['kaaba','หามุมทิศจากเหนือจริงและระยะทางไปยังกะอ์บะฮ์'],
  prayer: ['twilight','ดูเวลาแต่ละละหมาดตามวัน พิกัด และเกณฑ์ที่เลือก'],
  hijri: ['earthshine','เปิดปฏิทินและเปรียบเทียบวันเดือนฮิจเราะห์จากหลายเกณฑ์'],
  apologetics: ['hubWebb','อ่านอายัตประกอบบทสนทนาเรื่องจักรวาล หลักฐาน และความเชื่อ'],
  contact: ['seasons','ติดตามกิจกรรม สอบถาม หรือส่งข้อเสนอแนะเกี่ยวกับ Al-Falak'],
};

function astronomyCover({title, image, english, arabic, summary, photoId, variant='', focus='center'}) {
  return `<header class="phen-hero ${variant}" style="--phen-cover-focus:${focus}">
    <img src="${image.url}" alt="${image.caption}" decoding="async">
    <div class="phen-hero-copy">
      <h3>${title}</h3>
      ${english||arabic?`<p class="phen-hero-names">${english?`<span lang="en">${english}</span>`:''}${arabic?` <bdi lang="ar" dir="rtl">${arabic}</bdi>`:''}</p>`:''}
      ${summary?`<p class="phen-hero-summary">${summary}</p>`:''}
      <div class="phen-hero-credit">
        <span>${image.caption}</span> · <a href="${image.source}">${image.credit}</a>
        ${image.licenseUrl?` · <a href="${image.licenseUrl}">${image.license}</a>`:''}
        ${photoId?`<button type="button" data-phen-photo="${photoId}" aria-label="ขยายภาพ ${image.caption}">ขยายภาพ</button>`:''}
      </div>
    </div>
  </header>`;
}

const lessonCoverFocus = {
  'solar-eclipse':'center 47%', 'lunar-eclipse':'center 43%', analemma:'center 42%', seasons:'center 40%',
  'solar-zenith':'center 32%', 'sun-over-kaaba':'center 42%', 'full-moon-distance':'center 35%',
  aurora:'center 45%', occultation:'center 37%', 'planetary-transit':'center 38%',
};

function phenomenonCover(item, photoId, summary=item.summary) {
  return astronomyCover({
    title:item.title, english:item.english, arabic:item.arabic, summary,
    image:phenomenaAsset(photoId), photoId, variant:'phen-article-cover',
    focus:lessonCoverFocus[item.id],
  });
}

function menuPhotoCover(section, title) {
  const [photo,summary]=hubCovers[section]||[];
  if(!photo) return '';
  return astronomyCover({
    title, summary, image:hubCoverMedia[photo]||phenomenaAsset(photo), variant:'phen-menu-cover',
    focus:photo==='hubAstrolabe'?'center 39%':undefined,
  });
}
