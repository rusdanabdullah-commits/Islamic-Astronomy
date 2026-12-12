function cosmologySourceLinks(sources) {
  return sources.map(([href, label]) => `<a href="${href}">${label}</a>`).join(' · ');
}

function renderCosmologyVerses(references) {
  return references.map(([ref, thaiName]) => {
    const [, , arabic, thai] = quranVerseByRef.get(ref);
    const [, arabicName] = QURAN_SURAH_NAMES[Number(ref.split(':')[0])];
    return `
      <figure class="reader-verse">
        <figcaption>ซูเราะฮ์ ${thaiName} <bdi lang="ar" dir="rtl">${arabicName}</bdi> · <a href="https://quran.com/${ref}">${ref}</a></figcaption>
        <blockquote class="reader-arabic" lang="ar" dir="rtl">${arabic}</blockquote>
        <p>${quranText(thai)}</p>
        <p class="reader-meta">${quranSourceCredit}</p>
      </figure>`;
  }).join('');
}

const QURAN_CREATION_STAGES = [
  {name:'ร็อตก์ · ภาวะที่ติดรวมกัน', ar:'رتق', refs:[['21:30','อัล-อัมบิยาอ์']], match:'เอกภพยุคต้นที่ร้อนและหนาแน่น', scene:0, text:'อายัตกล่าวถึงฟ้าและแผ่นดินที่เคยติดรวมกัน หนังสือเรียกช่วงที่ยกมาอธิบายว่า ร็อตก์ และเปรียบกับสภาพเอกภพในอดีตที่หนาแน่นมาก โลกในแบบจำลองดาราศาสตร์ก่อตัวภายหลัง', evidence:'ภาพใช้สสารหนาแน่นในบริเวณตัวอย่าง ปัจจุบันยังไม่มีภาพถ่ายแสงโดยตรงจากยุคนี้'},
  {name:'ฟัตก์ · การแยกออก', ar:'فتق', refs:[['21:30','อัล-อัมบิยาอ์']], match:'วิวัฒนาการยุคต้นเมื่อเอกภพขยายและเย็นลง', scene:1, text:'ในอายัตเดียวกัน ถ้อยคำว่า “เราได้แยกมันทั้งสองออกจากกัน” เป็นที่มาของชื่อฟัตก์ หนังสือนำมาวางคู่กับแนวคิดการขยายตัวในระยะแรก', evidence:'ลองเทียบระยะ A–B กับฉากร็อตก์ การขยายตัวเพิ่มระยะระหว่างตำแหน่งในบริเวณที่จำลอง'},
  {name:'ดุคอน · ฟ้าในสภาพที่เรียกว่าควัน', ar:'دخان', refs:[['41:11','ฟุศศิลัต']], match:'พลาสมายุคต้นและแสงไมโครเวฟพื้นหลังในช่วงต่อมา', scene:2, photo:'planck', text:'ดุคอนเป็นคำที่หนังสือแปลว่า “ควัน” ส่วนคำแปลไทยของคลังเว็บใช้ “ไอหมอก” หนังสือเปรียบภาพนี้กับสสารยุคแรก แบบจำลองกายภาพอธิบายการเปลี่ยนจากพลาสมาร้อนสู่ยุคที่อะตอมก่อตัว', evidence:'แผนที่ Planck ด้านล่างสร้างจากรังสีที่ตรวจวัดได้ แสดงความต่างอุณหภูมิของแสงที่เดินทางอิสระได้เมื่อเอกภพมีอายุราว 380,000 ปี'},
  {name:'อิตยาน · ฟ้าและแผ่นดินตอบรับพระบัญชา', ar:'إتيان', refs:[['41:11','ฟุศศิลัต'],['41:12','ฟุศศิลัต']], match:'ใช้การก่อรูปของดาวและกาแล็กซีเป็นภาพประกอบ', scene:4, photo:'webb', text:'อายัตกล่าวถึงการตอบรับพระบัญชาของฟ้าและแผ่นดิน และอายัตถัดมากล่าวถึงชั้นฟ้าทั้งเจ็ด หนังสือเรียกตอนนี้ว่าอิตยาน เมื่ออ่านคู่กับดาราศาสตร์ การรวมตัวของก๊าซเป็นดาวและกาแล็กซีช่วยให้เห็นภาพการก่อรูปทางกายภาพ', evidence:'ภาพเวบบ์แสดงแสงจากกระจุกและกาแล็กซีที่ตรวจได้ ชั้นฟ้าทั้งเจ็ดเป็นถ้อยคำในอายัต'},
  {name:'การทำให้กว้างออก · ฟ้าและเอกภพที่ขยายตัว', ar:'لموسعون', refs:[['51:47','อัซ-ซาริยาต']], match:'การขยายตัวที่วัดได้จากระยะและสเปกตรัมกาแล็กซี', scene:5, photo:'webb', text:'ผู้เขียนอ่านละมูสิอูนในความหมายของการทำให้กว้างออกและเปรียบกับการขยายตัวของเอกภพ นักดาราศาสตร์วัดระยะและการเลื่อนไปทางแดงเพื่อทดสอบว่ากาแล็กซีที่ไกลกว่ามีแนวโน้มถอยห่างเร็วกว่าเพียงใด', evidence:'ภาพเวบบ์เป็นตัวอย่างของวัตถุดาราศาสตร์จริง การทดสอบการขยายตัวใช้ข้อมูลระยะและสเปกตรัมร่วมกัน'},
  {name:'ฏ็อยย์ · การม้วนฟ้า', ar:'طي', refs:[['21:104','อัล-อัมบิยาอ์']], match:'ภาพเปรียบเทียบกับฉากหดกลับตามสมมติฐาน', scene:7, future:'contraction', text:'อายัตเปรียบการม้วนฟ้ากับการม้วนแผ่นบันทึก หนังสือใช้การหดกลับของเอกภพเป็นภาพเปรียบเทียบ ฉากนี้จึงแสดงกรณีสมมติที่ระยะระหว่างกระจุกลดลง', evidence:'การวัดปัจจุบันสนับสนุนการเร่งขยาย ส่วนการหดกลับต้องอาศัยเงื่อนไขเพิ่มเติม'},
  {name:'การสร้างใหม่และการฟื้นคืนชีพ', ar:'نعيده', refs:[['21:104','อัล-อัมบิยาอ์'],['14:48','อิบรอฮีม'],['39:68','อัซ-ซุมัร']], match:'เหตุการณ์ในอายัตและความเชื่อเรื่องอาคิเราะฮ์', text:'อายัตกล่าวถึงการสร้างอีกครั้ง การเปลี่ยนแผ่นดิน และการลุกขึ้นหลังเสียงเป่าแตร เอกสารอ่านเรื่องนี้ในบริบทของอาคิเราะฮ์', evidence:'ดาราศาสตร์สร้างแบบจำลองวิวัฒนาการของสสารและพลังงาน ส่วนเรื่องการฟื้นคืนชีพอ่านจากตัวบทและคำแปลในหน้านี้'},
];

function renderCosmologyPhoto(file, caption) {
  const rights = {
    'cosmology-crab.webp': '<a href="https://esahubble.org/images/heic0515a/">ต้นฉบับ</a> · <a href="https://esahubble.org/copyright/">CC BY 4.0</a> · แปลงเป็น WebP',
    'cosmology-planck.webp': '<a href="https://www.esa.int/media/planck-cmb-en-374995">ต้นฉบับ</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/igo/">CC BY-SA 3.0 IGO</a> · ย่อขนาดและแปลงเป็น WebP',
    'webb-deep-field.webp': '<a href="https://esawebb.org/images/weic2212a/">ต้นฉบับ</a> · <a href="https://esawebb.org/copyright/">CC BY 4.0</a> · WebP',
  }[file];
  return `<figure class="cosmology-inline-photo">
    <img src="${file}" alt="${caption}" loading="lazy" decoding="async">
    <figcaption class="reader-meta">${caption}${rights ? ' · ' + rights : ''}</figcaption>
  </figure>`;
}

function renderCosmologyDirectory(container) {
  const photos = {
    planck: ['cosmology-planck.webp', 'แผนที่แสงไมโครเวฟพื้นหลังจากข้อมูลดาวเทียม Planck · ESA และ Planck Collaboration'],
    webb: ['webb-deep-field.webp', 'สนามลึกของกระจุกกาแล็กซี SMACS 0723 · NASA, ESA, CSA, STScI'],
  };
  container.innerHTML = `<section>
    <div class="reader-prose reader-intro">
      <h3>เลือกช่วงที่อยากสำรวจ</h3>
      <p>บทอ่านจัดเป็น 7 ช่วงจากประเด็นในเอกสารแปลอัสมาอฺฟิลกุรอาน บทที่ 4 ส่วนที่ 1 หน้า PDF 13–18 ตัวเลขนี้เป็นการจัดบทเรียนของเว็บ แต่ละช่วงมีอายัต คำแปล และคำอธิบายว่าดาราศาสตร์มีภาพหรือหลักฐานที่อ่านเทียบได้ตรงไหน</p>
    </div>
    <div class="scholar-directory">
      ${QURAN_CREATION_STAGES.map((stage, i) => `<button type="button" class="scholar-choice" data-open-reading="${i}">
        <strong>${stage.name} <bdi lang="ar" dir="rtl">${stage.ar}</bdi></strong>
        <span class="reader-meta">${stage.refs.map(([ref]) => ref).join(' · ')}</span>
      </button>`).join('')}
      <button type="button" class="scholar-choice" data-open-reading="${QURAN_CREATION_STAGES.length}"><strong>สำรวจแบบจำลองเอกภพแบบต่อเนื่อง</strong><span class="reader-meta">หมุน ซูม หรือเปรียบเทียบฉากอนาคต</span></button>
    </div>
  </section>`;
  bindReadingDirectory(container, index => {
    const stage = QURAN_CREATION_STAGES[index];
    if (!stage) return renderCosmologySimulation();
    return `<article class="reader-section">
      <div class="reader-prose">
        <h3 tabindex="-1">${stage.name} <bdi lang="ar" dir="rtl">${stage.ar}</bdi></h3>
        ${renderCosmologyVerses(stage.refs)}
        <p class="reader-meta">${quranSourceCredit}</p>
        <h4>อ่านตามเอกสารอัสมาอฺฟิลกุรอาน</h4>
        <p>${stage.text}</p>
        <h4>${stage.match}</h4>
        <p>${stage.evidence}</p>
        ${stage.photo ? renderCosmologyPhoto(...photos[stage.photo]) : ''}
      </div>
      ${stage.scene !== undefined ? renderCosmologySimulation({scene: stage.scene, future: stage.future}) : ''}
      <p class="reader-meta">อ้างอิงเอกสารแปล บทที่ 4 ส่วนที่ 1 หน้า PDF 13–18 · <a href="https://science.nasa.gov/universe/overview/">NASA · วิวัฒนาการของเอกภพ</a></p>
    </article>`;
  });
}
