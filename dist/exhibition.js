(() => {
  const exhibits = document.querySelector('[data-sky-exhibits]');
  const selections = [
    ['solar-eclipse', 'total'], ['aurora', 'aurora'], ['seasons', 'seasons'],
  ];
  exhibits.innerHTML = selections.map(([id, photo]) => {
    const item = PHENOMENA.find(phenomenon => phenomenon.id === id);
    const image = phenomenaAsset(photo);
    return `<figure class="sky-exhibit">
      <a href="#phenomena/${item.slug}">
        <img src="${image.url.replace('.webp', '-preview.webp')}" loading="lazy" decoding="async" alt="${image.caption}">
        <div><h3>${item.title}</h3><p>${item.summary}</p><span class="exhibit-arrow" aria-hidden="true"></span></div>
      </a>
      <figcaption><a href="${image.source}" title="${image.caption}">${image.credit}</a> · <a href="${image.licenseUrl}">${image.license}</a></figcaption>
    </figure>`;
  }).join('');

  const sky = document.querySelector('.lunar-hero');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window) {
    let inView;
    const setSkyMotion = () => sky.toggleAttribute('data-sky-visible', inView && !document.hidden && !reduceMotion.matches);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      setSkyMotion();
    }).observe(sky);
    document.addEventListener('visibilitychange', setSkyMotion);
    reduceMotion.addEventListener('change', setSkyMotion);
  }

  const menu = document.querySelector('#desktop-navigation .mega-panel');
  const previews = [
    ['stars88', 'meteors'], ['history', 'hubAstrolabe'],
    ['cosmology', 'hubWebb'], ['hilal', 'moon_crescent'],
  ];
  const preview = document.createElement('figure');
  preview.className = 'nav-exhibit';
  menu.append(preview);
  const drawPreview = index => {
    if (preview.dataset.selected === String(index)) return;
    preview.dataset.selected = index;
    const [section, media] = previews[index];
    const image = hubCoverMedia[media] || phenomenaAsset(media);
    preview.innerHTML = `<img src="${image.url}" alt="${image.caption}" loading="lazy" decoding="async">
      <figcaption><a href="#${section}">${hubCovers[section][1]} <span class="exhibit-arrow" aria-hidden="true"></span></a>
        <a class="nav-exhibit-credit" href="${image.source}">${image.credit}</a></figcaption>`;
  };
  menu.querySelectorAll(':scope > section').forEach((group, index) => {
    group.addEventListener('pointerenter', () => drawPreview(index));
    group.addEventListener('focusin', () => drawPreview(index));
  });
  menu.parentElement.addEventListener('toggle', () => {
    if (menu.parentElement.open) drawPreview(0);
  });

  const dialog = document.querySelector('#site-search');
  const trigger = document.querySelector('[data-site-search]');
  const query = dialog.querySelector('input');
  const results = dialog.querySelector('[data-search-results]');
  const status = dialog.querySelector('[data-search-status]');
  function collectLinks() {
    const index = new Map();
    for (const anchor of document.querySelectorAll('#desktop-navigation a[href^="#"], main a[href^="#"]')) {
      const title = anchor.textContent.trim();
      const href = anchor.getAttribute('href');
      if (!title || href.startsWith('#phenomena/')) continue;
      const existing = index.get(href);
      if (existing) existing.terms += ' ' + title;
      else index.set(href, {href, title, terms: title});
    }
    index.get('#quran').terms += ' อัสมาอฺฟิลกุรอาน ฟากฟ้าในอัลกุรอาน Quran تَفْسِير ตัฟซีร';
    index.get('#qibla').terms += ' qibla قبلة กิบละฮ์';
    index.get('#prayer').terms += ' prayer صلاة';
    index.get('#hilal').terms += ' crescent هلال ฮิลาล หิลาล';
    return [
      ...index.values(),
      ...PHENOMENA.map(({slug, title, english, arabic, summary}) => ({
        href: '#phenomena/' + slug, title, detail: english, terms: [title, english, arabic, summary].join(' '),
      })),
      ...ISLAMIC_SCHOLARS_DETAILED.map(({id, name, latinName, period, role}) => ({
        href:'#history', target:`[data-scholar-id="${id}"]`, title:name, detail:period, terms:[name,latinName,period,role].join(' '),
      })),
      ...QURAN_CREATION_STAGES.map(({name, ar, match}, index) => ({
        href:'#cosmology', target:`[data-open-reading="${index}"]`, title:name, detail:match, terms:[name,ar,match].join(' '),
      })),
      ...COSMOLOGY_BELIEF_READINGS.map(({title, people, teaser}, index) => ({
        href:'#apologetics', target:`[data-open-reading="${index}"]`, title, detail:people, terms:[title,people,teaser].join(' '),
      })),
    ];
  }
  let searchIndex;
  const normalized = value => normalizeQuranArabic(value.normalize('NFKC').toLowerCase());
  function paint() {
    const words = normalized(query.value.trim()).split(/\s+/).filter(Boolean);
    const matches = words.length ? searchIndex.filter(item => words.every(word => item.terms.includes(word))) :
      ['#phenomena', '#quran', '#history', '#qibla', '#contact'].map(href => searchIndex.find(item => item.href === href));
    const limit = 24;
    status.textContent = !words.length ? 'หัวข้อยอดนิยม' : matches.length > limit
      ? `แสดง ${limit} จาก ${matches.length} รายการ ลองเพิ่มคำค้น`
      : matches.length ? `พบ ${matches.length} รายการ` : 'ไม่พบหัวข้อ ลองเปลี่ยนคำค้น';
    results.replaceChildren(...matches.slice(0, limit).map(item => {
      const row = document.createElement('li');
      const anchor = document.createElement('a');
      anchor.href = item.href;
      anchor.textContent = item.title;
      if (item.href === '#quran') {
        anchor.lang = 'ar';
        anchor.dir = 'rtl';
      }
      if (item.target) anchor.dataset.openResult = item.target;
      if (item.detail) {
        const detail = document.createElement('small');
        detail.textContent = item.detail;
        anchor.append(detail);
      }
      row.append(anchor);
      return row;
    }));
  }

  function openSearch() {
    if (dialog.open || document.body.classList.contains('dialog-open') ||
        document.querySelector('#mobile-navigation[open], #startHubBackdrop.is-open')) return;
    searchIndex ??= collectLinks().map(item => ({...item, terms: normalized(item.terms)}));
    dialog.showModal();
    paint();
    query.focus();
  }
  trigger.addEventListener('click', openSearch);
  document.addEventListener('alfalak-restore-navigation', ({detail}) => {
    if (detail.nav === 'search') openSearch();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const {left, right, top, bottom} = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    }
    const anchor = event.target.closest('[data-search-results] a');
    if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    dialog.close();
    if (!anchor.dataset.openResult) return;
    event.preventDefault();
    openModal(anchor.hash.slice(1), '', anchor);
    document.getElementById('modalBodyContent').querySelector(anchor.dataset.openResult)?.click();
  });
  query.addEventListener('input', paint);
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    dialog.close();
  });
  query.addEventListener('keydown', event => {
    const first = results.querySelector('a');
    if (event.key === 'ArrowDown' && first) {
      event.preventDefault();
      first.focus();
    }
    if (event.key === 'Enter' && first) {
      event.preventDefault();
      first.click();
    }
  });
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' &&
        !document.body.classList.contains('dialog-open')) {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else openSearch();
    }
  });
})();
