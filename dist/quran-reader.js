const quranPageSize = 24;
const tafsirEditions = {
  mukhtasar: {
    name: 'อัลมุคตะศอร · ภาษาไทย',
    credit: 'Tafsir Center for Quranic Studies · ฉบับภาษาไทยจาก QuranEnc',
    lang: 'th', dir: 'ltr',
    endpoint: ref => `https://quranenc.com/api/v1/translation/aya/thai_mokhtasar/${ref.replace(':', '/')}`
  },
  ibnKathir: {
    name: 'อิบนุกะษีร · ภาษาอาหรับ',
    credit: 'تفسير القرآن العظيم لابن كثير · ฉบับภาษาอาหรับจาก Quran.com',
    lang: 'ar', dir: 'rtl',
    endpoint: ref => `https://api.quran.com/api/v4/tafsirs/14/by_ayah/${ref}`
  }
};
const tafsirRequests = new Map();

function quranText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function renderQuranModal(container) {
  container.innerHTML = `
    <section class="reader-prose reader-intro">
      <p class="reader-arabic" lang="ar" dir="rtl">السماء في القرآن الكريم</p>
      <p>คลังอายัตเกี่ยวกับฟากฟ้า ดวงดาว ดวงอาทิตย์ ดวงจันทร์ และปรากฏการณ์บนฟ้า คัดจากคำหลักภาษาอาหรับในคลังศัพท์และเพิ่มอายัตบริบทที่เกี่ยวข้อง บางอายัตใช้ภาพเปรียบหรือกล่าวถึงนิมิต ควรอ่านพร้อมบริบทของซูเราะฮ์</p>
      <p class="reader-meta">คำแปลไทยจากศูนย์กษัตริย์ฟะฮัดตามที่เผยแพร่บน Quran.com เลือกอ่านอัลมุคตะศอรฉบับไทยจาก QuranEnc หรืออิบนุกะษีรภาษาอาหรับจาก Quran.com ใต้อายัต</p>
    </section>
    <div class="reader-controls">
      <label for="verseTopic">เลือกหัวข้อ</label>
      <select id="verseTopic">
        <option value="all">ทุกหัวข้อ</option>
        ${QURAN_SKY_TOPICS.map((topic, index) => `<option value="${index}">${topic}</option>`).join('')}
      </select>
      <label for="verseSearch">ค้นหาอายัต</label>
      <input type="search" id="verseSearch" placeholder="เช่น 6:97, Al-An’am หรือ ดวงดาว">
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
    const latinQuery = normalizeSurahName(query);
    matches = QURAN_SKY_VERSES.filter(([ref, tags, arabic, thai]) =>
      (topic.value === 'all' || tags.includes(Number(topic.value))) &&
      (!query || ref.includes(query) || thai.includes(query) ||
        (latinQuery && [surahNames(ref)[0], surahNames(ref)[2]].some(name => normalizeSurahName(name).includes(latinQuery))) ||
        (arabicQuery && (normalizeQuranArabic(arabic).includes(arabicQuery) ||
          normalizeQuranArabic(surahNames(ref)[1]).includes(arabicQuery)))));
    shown = 0;
    list.replaceChildren();
    if (!matches.length) list.textContent = 'ไม่พบอายัต ลองเปลี่ยนคำค้นหรือหัวข้อ';
    appendPage();
  }

  topic.addEventListener('change', filter);
  search.addEventListener('input', filter);
  more.addEventListener('click', appendPage);
  bindTafsirPanels(list);
  filter();
}

function normalizeQuranArabic(value) {
  return value.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/[ٱأإآ]/g, 'ا');
}

function surahNames(ref) {
  return QURAN_SURAH_NAMES[Number(ref.split(':')[0])];
}

function normalizeSurahName(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[^a-z]/g, '');
}

function quranAyahHeading(ref) {
  const [latin, arabic] = surahNames(ref);
  return `ซูเราะฮ์ <span lang="en">${quranText(latin)}</span>
    <bdi class="quran-surah-arabic" lang="ar" dir="rtl">${quranText(arabic)}</bdi>
    · อายัต <bdi dir="ltr">${ref}</bdi>`;
}

function renderQuranVerse([ref, tags, arabic, thai]) {
  return `<article class="reader-verse quran-ayah" id="ayah-${ref}" tabindex="-1">
    <h3>${quranAyahHeading(ref)}</h3>
    <p class="reader-meta">${tags.map(index => QURAN_SKY_TOPICS[index]).join(' · ')}</p>
    <blockquote lang="ar" dir="rtl">${quranText(arabic)}</blockquote>
    <p>${quranText(thai)}</p>
    ${renderTafsirPanel(ref)}
  </article>`;
}


function renderTafsirPanel(ref) {
  return `<details class="reader-disclosure quran-tafsir-panel" data-tafsir-ref="${ref}">
    <summary>อ่านตัฟซีร</summary>
    <div class="reader-entry">
      <label class="tafsir-edition-label">ฉบับตัฟซีร
        <select class="tafsir-edition">
          ${Object.entries(tafsirEditions).map(([key, edition]) =>
            `<option value="${key}">${edition.name}</option>`).join('')}
        </select>
      </label>
      ${Object.entries(tafsirEditions).map(([key, edition]) => `
        <section data-tafsir-edition="${key}" hidden>
          <p class="reader-meta">${edition.credit} · อายัต ${ref}</p>
          <p class="reader-meta tafsir-status" role="status"></p>
          <div class="quran-tafsir-text" lang="${edition.lang}" dir="${edition.dir}"></div>
          <p class="tafsir-footnotes reader-meta" lang="${edition.lang}" dir="${edition.dir}" hidden></p>
        </section>`).join('')}
    </div>
  </details>`;
}

function bindTafsirPanels(container) {
  container.addEventListener('toggle', event => {
    if (event.target.open && event.target.dataset.tafsirRef) showTafsirEdition(event.target);
  }, true);
  container.addEventListener('change', event => {
    if (event.target.matches('.tafsir-edition')) showTafsirEdition(event.target.closest('details'));
  });
}

function fetchTafsir(ref, key) {
  const cacheKey = `${key}:${ref}`;
  if (!tafsirRequests.has(cacheKey)) {
    const request = fetch(tafsirEditions[key].endpoint(ref), {signal: AbortSignal.timeout(12000)})
      .then(async response => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('Tafsir unavailable');
        const data = await response.json();
        if (key === 'mukhtasar') {
          const {result} = data;
          if (result == null) return null;
          if (`${result.sura}:${result.aya}` !== ref) throw new Error('QuranEnc ayah mismatch');
          return typeof result.translation === 'string' && result.translation.trim() ?
            {text: result.translation, footnotes: result.footnotes} : null;
        }
        const {tafsir} = data;
        if (tafsir == null) return null;
        if (Number(tafsir.resource_id) !== 14 || !Object.hasOwn(tafsir.verses ?? {}, ref)) {
          throw new Error('Quran.com tafsir mismatch');
        }
        return typeof tafsir.text === 'string' && tafsir.text.trim() ?
          {html: tafsir.text, covered: Object.keys(tafsir.verses)} : null;
      }).catch(error => {
        tafsirRequests.delete(cacheKey);
        throw error;
      });
    tafsirRequests.set(cacheKey, request);
  }
  return tafsirRequests.get(cacheKey);
}

function originalTafsirMarkup(html) {
  // Preserve source text and textual structure, without loading remote markup or attributes.
  const template = document.createElement('template');
  template.innerHTML = html;
  const allowed = new Set(['P', 'DIV', 'SPAN', 'BR', 'H2', 'H3', 'H4', 'OL', 'UL', 'LI',
    'EM', 'STRONG', 'B', 'I', 'SUP', 'SUB', 'BLOCKQUOTE']);
  const fragment = document.createDocumentFragment();
  function copy(node, parent) {
    if (node.nodeType === Node.TEXT_NODE) parent.append(document.createTextNode(node.data));
    if (node.nodeType !== Node.ELEMENT_NODE || /^(SCRIPT|STYLE|IFRAME|TEMPLATE)$/.test(node.tagName)) return;
    const element = allowed.has(node.tagName) ? document.createElement(node.tagName) : parent;
    if (element !== parent) parent.append(element);
    for (const child of node.childNodes) copy(child, element);
  }
  for (const node of template.content.childNodes) copy(node, fragment);
  return fragment;
}

async function showTafsirEdition(panel) {
  const key = panel.querySelector('.tafsir-edition').value;
  const section = panel.querySelector(`[data-tafsir-edition="${key}"]`);
  for (const candidate of panel.querySelectorAll('[data-tafsir-edition]')) candidate.hidden = candidate !== section;
  if (section.dataset.tafsirState) return;

  const status = section.querySelector('.tafsir-status');
  section.dataset.tafsirState = 'loading';
  status.textContent = 'กำลังโหลดตัฟซีร…';
  try {
    const source = await fetchTafsir(panel.dataset.tafsirRef, key);
    if (!source) {
      status.textContent = 'ไม่พบข้อมูลตัฟซีรฉบับนี้สำหรับอายัตนี้';
    } else {
      const content = section.querySelector('.quran-tafsir-text');
      if (source.html) content.replaceChildren(originalTafsirMarkup(source.html));
      else content.textContent = source.text;
      const footnotes = section.querySelector('.tafsir-footnotes');
      footnotes.textContent = source.footnotes ?? '';
      footnotes.hidden = !footnotes.textContent;
      status.textContent = source.covered?.length > 1
        ? `ต้นฉบับอธิบายรวมอายัต ${source.covered[0]} ถึง ${source.covered.at(-1)}`
        : '';
    }
    section.dataset.tafsirState = 'ready';
  } catch {
    delete section.dataset.tafsirState;
    status.textContent = 'โหลดตัฟซีรไม่สำเร็จ กรุณาปิดแผงแล้วเปิดใหม่';
  }
}
