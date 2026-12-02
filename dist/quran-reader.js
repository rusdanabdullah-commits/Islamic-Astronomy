const quranPageSize = 24;
const quranTafsirEdition = 'thai_mokhtasar';
const thaiTafsirRequests = new Map();

function quranVerseLink(ref) {
  return `https://quran.com/${ref.replace(':', '/')}?translations=51`;
}

function thaiTafsirLink(ref) {
  const [surah, ayah] = ref.split(':');
  return `https://quranenc.com/th/browse/${quranTafsirEdition}/${surah}/${ayah}#ayah_${ayah}`;
}

function quranText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function renderQuranModal(container) {
  container.innerHTML = `
    <section class="reader-prose reader-intro">
      <p class="reader-arabic" lang="ar" dir="rtl">السماء في القرآن الكريم</p>
      <p>คลังอายัตเกี่ยวกับฟากฟ้า ดวงดาว ดวงอาทิตย์ ดวงจันทร์ และปรากฏการณ์บนฟ้า คัดจากคำหลักภาษาอาหรับในคลังศัพท์และเพิ่มอายัตบริบทที่เกี่ยวข้อง บางอายัตใช้ภาพเปรียบหรือกล่าวถึงนิมิต ควรอ่านพร้อมบริบทของซูเราะฮ์</p>
      <p class="reader-meta">คำแปลไทยจากศูนย์กษัตริย์ฟะฮัดตามที่เผยแพร่บน Quran.com กดเปิดตัฟซีรอัลมุคตะศอรฉบับไทยเพื่ออ่านใต้แต่ละอายัต ข้อความดึงจาก QuranEnc เมื่อเปิดอ่าน</p>
    </section>
    <div class="reader-controls">
      <label for="verseTopic">เลือกหัวข้อ</label>
      <select id="verseTopic">
        <option value="all">ทุกหัวข้อ</option>
        ${QURAN_SKY_TOPICS.map((topic, index) => `<option value="${index}">${topic}</option>`).join('')}
      </select>
      <label for="verseSearch">ค้นหาอายัต</label>
      <input type="search" id="verseSearch" placeholder="เช่น 6:97 หรือ ดวงดาว">
    </div>
    <p id="verseCount" class="reader-meta" role="status"></p>
    <div id="verseReader" class="reader-prose"></div>
    <button type="button" id="verseMore" class="reader-action">แสดงอายัตเพิ่มเติม</button>`;

  const topic = container.querySelector('#verseTopic');
  const search = container.querySelector('#verseSearch');
  const list = container.querySelector('#verseReader');
  const more = container.querySelector('#verseMore');
  const count = container.querySelector('#verseCount');
  let matches = [];
  let shown = 0;

  function appendPage() {
    const rows = matches.slice(shown, shown + quranPageSize);
    const anchor = shown ? rows[0]?.[0] : null;
    list.insertAdjacentHTML('beforeend', rows.map(renderQuranVerse).join(''));
    shown += rows.length;
    more.hidden = shown >= matches.length;
    count.textContent = `แสดง ${shown} จาก ${matches.length} อายัตที่ตรงกับตัวกรอง`;
    if (anchor) document.getElementById('ayah-' + anchor).focus();
  }

  function filter() {
    const query = search.value.trim().replace(/[٠-٩๐-๙]/g, digit => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x0e50 ? code - 0x0e50 : code - 0x0660);
    });
    const arabicQuery = normalizeQuranArabic(query);
    matches = QURAN_SKY_VERSES.filter(([ref, tags, arabic, thai]) =>
      (topic.value === 'all' || tags.includes(Number(topic.value))) &&
      (!query || ref.includes(query) || thai.includes(query) ||
        (arabicQuery && normalizeQuranArabic(arabic).includes(arabicQuery))));
    shown = 0;
    list.replaceChildren();
    if (!matches.length) list.textContent = 'ไม่พบอายัต ลองเปลี่ยนคำค้นหรือหัวข้อ';
    appendPage();
  }

  topic.addEventListener('change', filter);
  search.addEventListener('input', filter);
  more.addEventListener('click', appendPage);
  bindThaiTafsirPanels(list);
  filter();
}

function normalizeQuranArabic(value) {
  return value.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/[ٱأإآ]/g, 'ا');
}

function renderQuranVerse([ref, tags, arabic, thai]) {
  return `<article class="reader-verse quran-ayah" id="ayah-${ref}" tabindex="-1">
    <h3><a href="${quranVerseLink(ref)}">อัลกุรอาน ${ref}</a></h3>
    <p class="reader-meta">${tags.map(index => QURAN_SKY_TOPICS[index]).join(' · ')}</p>
    <blockquote lang="ar" dir="rtl">${quranText(arabic)}</blockquote>
    <p>${quranText(thai)}</p>
    ${renderThaiTafsirPanel(ref)}
  </article>`;
}


function renderThaiTafsirPanel(ref) {
  return `<details class="reader-disclosure quran-tafsir-panel" data-tafsir-ref="${ref}">
    <summary>อ่านตัฟซีรอัลมุคตะศอร ฉบับไทย</summary>
    <div class="reader-entry">
      <p class="reader-meta">อัลมุคตะศอร ฟีตัฟซีร อัลกุรอานิลกะรีม · อายัต ${ref}<br>
        ต้นฉบับจัดทำโดย Tafsir Center for Quranic Studies · <a href="${thaiTafsirLink(ref)}">ฉบับภาษาไทยที่เผยแพร่บน QuranEnc</a>
      </p>
      <p class="reader-meta tafsir-status" role="status"></p>
      <div class="quran-tafsir-thai" lang="th" hidden>
        <p class="tafsir-text"></p>
        <p class="tafsir-footnotes reader-meta" hidden></p>
      </div>
    </div>
  </details>`;
}

function bindThaiTafsirPanels(container) {
  container.addEventListener('toggle', event => {
    const panel = event.target;
    if (panel.open && panel.dataset.tafsirRef) renderThaiTafsirContent(panel);
  }, true);
}

function fetchThaiTafsir(ref) {
  if (!thaiTafsirRequests.has(ref)) {
    const [surah, ayah] = ref.split(':');
    const endpoint = `https://quranenc.com/api/v1/translation/aya/${quranTafsirEdition}/${surah}/${ayah}`;
    const request = fetch(endpoint, {signal: AbortSignal.timeout(12000)}).then(async response => {
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('QuranEnc unavailable');
      const {result} = await response.json();
      if (result == null) return null;
      if (String(result.sura) !== surah || String(result.aya) !== ayah) {
        throw new Error('QuranEnc ayah mismatch');
      }
      if (typeof result.translation !== 'string' || !result.translation.trim()) return null;
      return result;
    }).catch(error => {
      thaiTafsirRequests.delete(ref);
      throw error;
    });
    thaiTafsirRequests.set(ref, request);
  }
  return thaiTafsirRequests.get(ref);
}

async function renderThaiTafsirContent(panel) {
  if (panel.dataset.tafsirState) return;
  panel.dataset.tafsirState = 'loading';
  const status = panel.querySelector('.tafsir-status');
  status.textContent = 'กำลังโหลดตัฟซีรฉบับไทย…';
  try {
    const source = await fetchThaiTafsir(panel.dataset.tafsirRef);
    panel.dataset.tafsirState = 'ready';
    if (!source) {
      status.textContent = 'ไม่พบข้อมูลตัฟซีรฉบับไทยสำหรับอายัตนี้';
      return;
    }
    const content = panel.querySelector('.quran-tafsir-thai');
    content.querySelector('.tafsir-text').textContent = source.translation;
    const footnotes = content.querySelector('.tafsir-footnotes');
    footnotes.textContent = source.footnotes ?? '';
    footnotes.hidden = !footnotes.textContent;
    content.hidden = false;
    status.textContent = '';
  } catch {
    delete panel.dataset.tafsirState;
    status.textContent = 'โหลดตัฟซีรไม่สำเร็จ กรุณาปิดแผงแล้วเปิดใหม่';
  }
}
