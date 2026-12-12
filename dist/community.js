function communityId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

const communityBrowser = (() => {
  const key = 'alfalak_anonymous_browser_v1';
  const fresh = communityId();
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(existing)) return existing;
    localStorage.setItem(key, fresh);
  } catch {
    // Counts remain approximate when the browser blocks storage.
  }
  return fresh;
})();
let stopCommunityFeedback;

async function communityFetch(action, payload, signal) {
  const suffix = action ? '?action=' + action : '';
  const request = new AbortController();
  const abort = () => request.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, {once:true});
  const timeout = setTimeout(abort, 6500);
  try {
    return await fetch('/api/community' + suffix, {
      method: payload ? 'POST' : 'GET',
      headers: payload ? {'Content-Type':'application/json'} : {},
      body: payload ? JSON.stringify(payload) : undefined,
      cache:'no-store',
      signal:request.signal,
    });
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

if (!navigator.globalPrivacyControl) communityFetch('visit', {browser:communityBrowser}).catch(() => {});

function feedbackArticle(comment) {
  const entry = document.createElement('article');
  entry.className = 'reader-comment';
  const header = document.createElement('header');
  const author = document.createElement('strong');
  author.textContent = comment.name;
  const score = document.createElement('span');
  score.className = 'community-rating';
  score.setAttribute('aria-label', comment.rating + ' จาก 5 ดาว');
  score.textContent = '★'.repeat(comment.rating) + '☆'.repeat(5 - comment.rating);
  header.append(author, score);
  const message = document.createElement('p');
  message.className = 'reader-comment-message';
  message.textContent = comment.message;
  const date = document.createElement('small');
  date.className = 'reader-meta';
  date.textContent = comment.date ? new Intl.DateTimeFormat('th-TH', {
    dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Bangkok',
  }).format(new Date(comment.date)) : comment.time;
  entry.append(header, message, date);
  return entry;
}

function mountCommunityFeedback(container) {
  stopCommunityFeedback?.();
  const form = container.querySelector('[data-community-form]');
  const status = container.querySelector('[data-community-status]');
  const list = container.querySelector('[data-community-list]');
  const summary = container.querySelector('[data-community-summary]');
  const root = document.getElementById('mainModalOverlay');
  const submit = form.querySelector('button[type="submit"]');
  const scope = new AbortController();
  const {signal} = scope;
  let timer;
  let posting = false;
  let lastPayload;
  let unchanged;
  let revision = 0;
  const running = () => form.isConnected && !root.inert && !document.hidden && !signal.aborted;
  const syncButton = () => { submit.disabled = posting || !form.dataset.ready; };
  syncButton();

  async function refresh() {
    clearTimeout(timer);
    if (!running()) return;
    const request = ++revision;
    try {
      const response = await communityFetch('', undefined, signal);
      if (!response.ok) throw new Error('Feed unavailable');
      const info = await response.json();
      if (request !== revision || !running()) return;
      form.dataset.ready = 'true';
      const fingerprint = JSON.stringify(info);
      if (fingerprint !== unchanged) {
        unchanged = fingerprint;
        summary.textContent = info.count
          ? `${info.average.toFixed(1)}/5 จาก ${info.count} ความคิดเห็น · แสดงล่าสุดไม่เกิน 50 รายการ`
          : 'ยังไม่มีความคิดเห็น';
        list.replaceChildren(...info.comments.map(feedbackArticle));
      }
    } catch {
      if (request !== revision || !running()) return;
      delete form.dataset.ready;
      summary.textContent = 'ยังเชื่อมต่อระบบความคิดเห็นไม่ได้';
      unchanged = undefined;
    } finally {
      if (request === revision && running()) {
        syncButton();
        timer = setTimeout(refresh, form.dataset.ready ? 3500 : 12000);
      }
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = new FormData(form);
    const fields = {name:data.get('name').trim(), message:data.get('message').trim(), rating:Number(data.get('rating'))};
    if (!fields.name || !fields.message) {
      status.textContent = 'กรุณากรอกชื่อและความคิดเห็น';
      return;
    }
    const same = lastPayload && Object.keys(fields).every(key => fields[key] === lastPayload[key]);
    lastPayload = {...fields, browser:communityBrowser, request:same ? lastPayload.request : communityId()};
    posting = true;
    syncButton();
    status.textContent = 'กำลังบันทึก…';
    try {
      const response = await communityFetch('', lastPayload);
      if (!response.ok) {
        status.textContent = response.status === 429
          ? 'ส่งถี่เกินไป กรุณารอสักครู่แล้วลองใหม่'
          : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง';
        return;
      }
      lastPayload = undefined;
      form.elements.message.value = '';
      status.textContent = 'เผยแพร่ความคิดเห็นแล้ว';
      await refresh();
    } catch {
      status.textContent = 'เชื่อมต่อไม่สำเร็จ กรุณาลองอีกครั้ง';
    } finally {
      posting = false;
      syncButton();
    }
  }, {signal});

  const watcher = new MutationObserver(() => {
    if (!form.isConnected) stopCommunityFeedback();
    else if (running()) refresh();
    else clearTimeout(timer);
  });
  watcher.observe(root, {attributes:true, attributeFilter:['inert']});
  watcher.observe(container.parentNode, {childList:true});
  document.addEventListener('visibilitychange', refresh, {signal});
  stopCommunityFeedback = () => {
    scope.abort();
    watcher.disconnect();
    clearTimeout(timer);
  };
  refresh();

  const local = container.querySelector('[data-community-local]');
  const archive = local.querySelector('[data-community-local-list]');
  const key = 'alfalak_community_comments_v1';
  try {
    const entries = JSON.parse(localStorage.getItem(key) || '[]').filter(entry => entry?.isUser);
    local.hidden = !entries.length;
    for (const entry of entries) {
      const article = feedbackArticle({...entry, rating:Math.min(5, Math.max(1, Number(entry.rating) || 5))});
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'reader-action';
      remove.textContent = 'ลบบันทึกส่วนตัว';
      remove.addEventListener('click', () => {
        localStorage.setItem(key, JSON.stringify(entries.filter(item => item !== entry)));
        entries.splice(entries.indexOf(entry), 1);
        article.remove();
        local.hidden = !entries.length;
      }, {signal});
      article.append(remove);
      archive.append(article);
    }
  } catch {
    local.hidden = true;
  }
}
