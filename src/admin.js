// attention 관리자 페이지(2026-12-29) · aaa.attn
// 로그인: Firebase 로그인(이메일·비밀번호) → 서버 /api/admin이 관리자 이메일(ADMIN_EMAILS)인지 확인
// 저장: 작품은 고칠 때마다 바로 저장, 큐레이터 선정·홈 배너·기능 설정은 [저장하고 사이트에 반영하기]로 저장
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const BADGE = { ai: 'AI MADE', human: 'HUMAN MADE', none: '표시 안 함' };
  const STATUS = { sale: '판매 중', sold: '판매 완료', hidden: '숨김' };
  const TO = { taste: '취향 진단', artist: '작가 소개글', cur: '큐레이터 선정 목록' };
  const PAGE = 30;

  let auth = null, W = [], BY = {}, S = null, SAVED = null, META = {}, editing = null, page = 0, pickFor = null, imgFor = null;

  /* ---------- 공통 ---------- */
  let msgT = null, msgAt = 0;
  function say(text, bad) {
    msgAt = Date.now();
    const m = $('msg'); m.textContent = (bad ? '' : '✓ ') + text; m.classList.toggle('bad', !!bad); m.hidden = false;
    clearTimeout(msgT); msgT = setTimeout(() => { m.hidden = true; }, bad ? 7000 : 3500);
  }
  async function api(action, extra = {}) {
    const u = auth && auth.currentUser;
    if (!u) throw Object.assign(new Error('다시 로그인해 주세요'), { code: 'login' });
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (await u.getIdToken()) }, body: JSON.stringify({ action, ...extra }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.message || d.error || '잠시 문제가 생겼어요. 다시 해 주세요'), { code: d.error, status: r.status });
    return d;
  }
  const origin = (w) => w.origin || 'new';
  const catLabel = (w) => (w.medium === '기타' && w.catEtc ? '기타 · ' + w.catEtc : w.medium);
  const priceText = (p) => (p === null || p === undefined || p === '' ? '가격 없음' : Number(p).toLocaleString('ko-KR'));
  const thumbHtml = (w, cls = '') => (w && w.img ? `<img src="${esc(w.img)}" alt="" loading="lazy" class="${cls}">` : `<span class="ph ${cls}" style="display:block;background:${esc((w && w.color) || '#EDEBE6')}"></span>`);
  const setDirty = () => {
    const d = S && SAVED && JSON.stringify(S) !== JSON.stringify(SAVED);
    document.querySelectorAll('.save-set').forEach((b) => { b.textContent = d ? '저장하고 사이트에 반영하기 · 변경 있음' : '저장하고 사이트에 반영하기'; });
    return d;
  };
  window.addEventListener('beforeunload', (e) => { if (setDirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- 로그인 ---------- */
  function showLogin(err) {
    $('vApp').hidden = true; $('vLogin').hidden = false; $('lErr').textContent = err || '';
  }
  async function start() {
    try {
      const d = await api('load');
      W = d.works; BY = Object.fromEntries(W.map((w) => [w.id, w]));
      S = clone(d.settings); SAVED = clone(d.settings); META = d;
      $('who').textContent = d.email;
      $('warn').innerHTML = d.blob ? '' : '<div class="warn">이미지 저장소(Vercel Blob)가 아직 연결되지 않아 이미지를 올릴 수 없어요. 작품 정보·설정 저장은 할 수 있어요.</div>';
      $('fCat').innerHTML = '<option value="">전체</option>' + d.lists.CATS.map((c) => `<option>${esc(c)}</option>`).join('');
      $('artistList').innerHTML = [...new Set(W.map((w) => w.artist))].sort().map((a) => `<option value="${esc(a)}">`).join('');
      $('vLogin').hidden = true; $('vApp').hidden = false;
      route();
    } catch (e) {
      if (e.code === 'not_admin' || e.code === 'login') { await auth.signOut(); showLogin(e.message); return; }
      showLogin(e.message);
    }
  }
  $('lForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('lErr').textContent = ''; $('lGo').disabled = true;
    try { await auth.signInWithEmailAndPassword($('lEmail').value.trim(), $('lPw').value); }
    catch (er) { $('lErr').textContent = /invalid|wrong|not-found/.test(er.code || '') ? '이메일 또는 비밀번호가 맞지 않아요.' : er.code === 'auth/too-many-requests' ? '시도가 많아 잠시 막혔어요. 잠시 후 다시 해 주세요.' : '로그인하지 못했어요. 다시 해 주세요.'; }
    finally { $('lGo').disabled = false; }
  });
  $('logout').onclick = () => { if (setDirty() && !confirm('저장하지 않은 변경이 있어요. 그래도 로그아웃할까요?')) return; auth.signOut(); };

  /* ---------- 화면 이동 ---------- */
  function route() {
    if (!S) return;
    if (Date.now() - msgAt > 400) $('msg').hidden = true;
    const [tab, arg] = (location.hash.slice(1) || 'works').split('/');
    const t = ['works', 'edit', 'curation', 'hero', 'artists', 'features'].includes(tab) ? tab : 'works';
    document.querySelectorAll('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== t; });
    document.querySelectorAll('[data-tab]').forEach((a) => a.setAttribute('aria-current', a.dataset.tab === t ? 'page' : 'false'));
    ({ works: drawWorks, edit: () => openEdit(arg ? decodeURIComponent(arg) : ''), curation: drawCuration, hero: drawHero, artists: drawArtists, features: drawFeatures })[t]();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* ---------- 작품 저장 ---------- */
  async function saveWork(w, text) {
    const d = await api('saveWork', { work: w });
    const nw = { ...w, id: d.id, origin: w.origin };
    if (!BY[d.id]) W.unshift(nw);
    else W[W.findIndex((x) => x.id === d.id)] = nw;
    BY[d.id] = nw;
    if (text) say(text);
    return nw;
  }
  async function saveSettings(text) {
    await api('saveSettings', { settings: S });
    SAVED = clone(S); setDirty();
    say(text || '저장했어요. 사이트를 새로고침하면 반영돼요(최대 1분)');
  }
  document.querySelectorAll('.save-set').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      if (S.quiz.length < 3) throw new Error('취향 진단 작품은 3점 이상 필요해요');
      await saveSettings();
    } catch (e) { say(e.message, true); } finally { b.disabled = false; }
  }));

  /* ---------- 이미지 올리기: 긴 변 1600px JPEG로 줄여 올림 ---------- */
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('JPG·PNG·WEBP 이미지만 올릴 수 있어요');
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('이미지를 읽지 못했어요')); img.src = url; });
      const ow = img.naturalWidth, oh = img.naturalHeight, k = Math.min(1, 1600 / Math.max(ow, oh));
      const w = Math.round(ow * k), h = Math.round(oh * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      let q = 0.86, data = c.toDataURL('image/jpeg', q);
      while (data.length > 3.3 * 1024 * 1024 * 1.37 && q > 0.5) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
      return { data, ar: `${w} / ${h}`, ow, oh };
    } finally { URL.revokeObjectURL(url); }
  }
  async function upload(file, id) {
    const s = await shrink(file);
    const d = await api('upload', { data: s.data, id });
    return { url: d.url, ar: s.ar, ow: s.ow, oh: s.oh };
  }

  /* ---------- 작품 관리(목록) ---------- */
  ['fQ', 'fOrigin', 'fCat', 'fBadge', 'fStatus'].forEach((id) => $(id).addEventListener('input', () => { page = 0; drawWorks(); }));
  function filtered() {
    const q = $('fQ').value.trim().toLowerCase(), o = $('fOrigin').value, c = $('fCat').value, b = $('fBadge').value, st = $('fStatus').value;
    return W.filter((w) => (!q || (w.title + ' ' + w.artist).toLowerCase().includes(q)) && (!o || origin(w) === o) && (!c || w.medium === c) && (!b || w.badge === b) && (!st || w.status === st));
  }
  function cell(w, f, cls) {
    const raw = f === 'price' ? (w.price ?? '') : (w[f] ?? '');
    if (editing && editing.id === w.id && editing.f === f) {
      return `<div class="edit"><input class="in" data-in="${f}" value="${esc(raw)}" aria-label="${f}" ${f === 'price' ? 'inputmode="numeric"' : ''}>`
        + `<div class="row" style="gap:4px"><button type="button" class="mini on" data-save="${f}">저장</button><button type="button" class="mini" data-cancel>취소</button></div></div>`;
    }
    return `<button type="button" class="ed ${cls || ''}" data-ed="${f}">${esc(f === 'price' ? priceText(w.price) : raw || '—')}</button>`;
  }
  function rowHtml(w) {
    const cur = S.curated.includes(w.id), cats = META.lists.CATS;
    return `<tr data-id="${esc(w.id)}" class="${w.status === 'hidden' ? 'hid' : ''}">`
      + `<td><div class="wcell"><button type="button" class="thumb" data-img aria-label="${esc(w.title)} 이미지 바꾸기">${thumbHtml(w)}<span class="ov">이미지<br>바꾸기</span></button>`
      + `<div style="flex:1;min-width:0">${cell(w, 'title', 'b')}${cell(w, 'artist', 's')}</div></div></td>`
      + `<td>${cell(w, 'year')}</td>`
      + `<td><select class="sel" data-sel="medium" aria-label="분류">${cats.map((c) => `<option${c === w.medium ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>`
      + (w.medium === '기타' ? `<input class="in" data-etc value="${esc(w.catEtc || '')}" placeholder="직접 입력 후 Enter" aria-label="기타 분류 직접 입력" style="margin-top:4px">` : '') + '</td>'
      + `<td>${cell(w, 'size')}</td><td>${cell(w, 'price', 'b')}</td>`
      + `<td><select class="sel" data-sel="badge" aria-label="배지">${Object.entries(BADGE).map(([k, v]) => `<option value="${k}"${k === w.badge ? ' selected' : ''}>${v}</option>`).join('')}</select></td>`
      + `<td><select class="sel" data-sel="status" aria-label="상태">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === w.status ? ' selected' : ''}>${v}</option>`).join('')}</select></td>`
      + `<td><button type="button" class="sw" data-sw="home" aria-pressed="${w.home !== false}" aria-label="홈 공개"></button></td>`
      + `<td><button type="button" class="sw" data-sw="cur" aria-pressed="${cur}" aria-label="큐레이터 선정"></button></td>`
      + `<td><button type="button" class="sw" data-sw="rec" aria-pressed="${!!w.rec}" aria-label="추천 후보"></button> <a href="#edit/${encodeURIComponent(w.id)}" style="font-size:12px;margin-left:4px">수정</a></td></tr>`;
  }
  function drawWorks() {
    const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PAGE));
    page = Math.min(page, pages - 1);
    const ours = W.filter((w) => origin(w) === 'ours').length, met = W.filter((w) => origin(w) === 'met').length, nw = W.filter((w) => origin(w) === 'new').length;
    $('wSub').textContent = `등록 작품 ${W.length}점 · 가상 작가 ${ours}점 · The Met ${met}점 · 새로 등록 ${nw}점`;
    const n = (f) => W.filter(f).length;
    $('wSum').innerHTML = [['홈 공개', n((w) => w.home !== false && w.status !== 'hidden')], ['큐레이터 선정', S.curated.filter((id) => BY[id]).length], ['추천 후보', n((w) => w.rec && w.status !== 'hidden')], ['AI MADE · HUMAN MADE', n((w) => w.badge === 'ai') + ' · ' + n((w) => w.badge === 'human')]]
      .map(([k, v]) => `<div><p>${k}</p><b>${v}${typeof v === 'number' ? '점' : ''}</b></div>`).join('');
    $('wBody').innerHTML = list.slice(page * PAGE, page * PAGE + PAGE).map(rowHtml).join('') || '<tr><td colspan="10" style="text-align:center;color:#66665F;padding:28px">조건에 맞는 작품이 없어요</td></tr>';
    $('wPager').innerHTML = `<span>${list.length ? page * PAGE + 1 : 0}–${Math.min(list.length, (page + 1) * PAGE)} / ${list.length}점</span>`
      + `<button class="mini" data-pg="-1" ${page ? '' : 'disabled'}>← 이전</button><button class="mini" data-pg="1" ${page < pages - 1 ? '' : 'disabled'}>다음 →</button>`;
    const inp = $('wBody').querySelector('[data-in]'); if (inp) { inp.focus(); inp.select(); }
  }
  $('wPager').addEventListener('click', (e) => { const b = e.target.closest('[data-pg]'); if (!b) return; page += Number(b.dataset.pg); editing = null; drawWorks(); });
  const rowOf = (el) => { const tr = el.closest('tr[data-id]'); return tr ? BY[tr.dataset.id] : null; };
  function redrawRow(id) { const tr = $('wBody').querySelector(`tr[data-id="${CSS.escape(id)}"]`); if (tr && BY[id]) { tr.outerHTML = rowHtml(BY[id]); const inp = $('wBody').querySelector('[data-in]'); if (inp) { inp.focus(); inp.select(); } } }
  async function patch(w, ch, text) {
    try { await saveWork({ ...w, ...ch }, text); } catch (e) { say(e.message, true); }
    drawWorks();
  }
  const LABEL = { title: '작품명', artist: '작가명', year: '제작 연도', size: '크기', price: '가격' };
  async function commitEdit(w, f, v) {
    v = v.trim();
    if ((f === 'title' || f === 'artist') && !v) { say(LABEL[f] + '을(를) 입력해 주세요', true); return; }
    if (f === 'price' && v && !/^\d+$/.test(v.replace(/,/g, ''))) { say('가격은 숫자(만 원)로 입력해 주세요', true); return; }
    editing = null;
    await patch(w, { [f]: f === 'price' ? (v ? Number(v.replace(/,/g, '')) : null) : v }, `${w.title} · ${LABEL[f]}을(를) 저장했어요`);
  }
  $('wBody').addEventListener('click', async (e) => {
    const w = rowOf(e.target); if (!w) return;
    const ed = e.target.closest('[data-ed]');
    if (ed) { editing = { id: w.id, f: ed.dataset.ed }; redrawRow(w.id); return; }
    if (e.target.closest('[data-cancel]')) { editing = null; redrawRow(w.id); return; }
    const sv = e.target.closest('[data-save]');
    if (sv) { const inp = e.target.closest('td').querySelector('[data-in]'); await commitEdit(w, sv.dataset.save, inp.value); return; }
    const sw = e.target.closest('[data-sw]');
    if (sw) {
      const k = sw.dataset.sw;
      if (k === 'cur') {
        const on = S.curated.includes(w.id);
        const prev = clone(S.curated);
        S.curated = on ? S.curated.filter((x) => x !== w.id) : [...S.curated, w.id];
        try { await api('saveSettings', { settings: { ...SAVED, curated: S.curated } }); SAVED.curated = clone(S.curated); setDirty(); say(`${w.title} · 큐레이터 선정 ${on ? '해제' : '적용'}`); }
        catch (er) { S.curated = prev; say(er.message, true); }
        drawWorks(); return;
      }
      const on = k === 'home' ? w.home !== false : !!w.rec;
      await patch(w, { [k]: !on }, `${w.title} · ${k === 'home' ? '홈 공개' : '추천 후보'} ${on ? '해제' : '적용'}`);
      return;
    }
    if (e.target.closest('[data-img]')) {
      if (!META.blob) { say('이미지 저장소(Vercel Blob)가 연결되지 않아 이미지를 바꿀 수 없어요', true); return; }
      imgFor = w.id; $('imgPick').value = ''; $('imgPick').click();
    }
  });
  $('wBody').addEventListener('keydown', async (e) => {
    const inp = e.target.closest('[data-in], [data-etc]'); if (!inp) return;
    const w = rowOf(inp);
    if (e.key === 'Escape') { editing = null; redrawRow(w.id); }
    if (e.key === 'Enter') { e.preventDefault(); if (inp.dataset.in) await commitEdit(w, inp.dataset.in, inp.value); else await patch(w, { catEtc: inp.value.trim() }, `${w.title} · 분류를 저장했어요`); }
  });
  $('wBody').addEventListener('change', async (e) => {
    const s = e.target.closest('[data-sel]'); if (!s) return;
    const w = rowOf(s), f = s.dataset.sel, v = s.value;
    const label = f === 'medium' ? '분류' : f === 'badge' ? '배지' : '상태';
    const shown = f === 'badge' ? BADGE[v] : f === 'status' ? STATUS[v] : v;
    await patch(w, { [f]: v }, `${w.title} · ${label}를 ${shown}(으)로 저장했어요`);
  });
  $('imgPick').addEventListener('change', async () => {
    const f = $('imgPick').files[0], w = BY[imgFor]; if (!f || !w) return;
    const tr = $('wBody').querySelector(`tr[data-id="${CSS.escape(w.id)}"] .thumb`);
    if (tr) { tr.classList.add('busy'); tr.querySelector('.ov').textContent = '올리는 중'; }
    try { const u = await upload(f, w.id); await patch(w, { img: u.url, ar: u.ar }, `${w.title} · 이미지를 바꿨어요`); }
    catch (e) { say(e.message, true); redrawRow(w.id); }
  });

  /* ---------- 작품 정보 입력 ---------- */
  const F = { 1: [22.7, 15.8], 2: [25.8, 17.9], 3: [27.3, 22], 4: [33.4, 24.2], 6: [40.9, 31.8], 8: [45.5, 37.9], 10: [53, 45.5], 12: [60.6, 50], 15: [65.1, 53], 20: [72.7, 60.6], 25: [80.3, 65.1], 30: [90.9, 72.7], 40: [100, 80.3], 50: [116.8, 91], 60: [130.3, 97], 80: [145.5, 112.1], 100: [162.2, 130.3] };
  const P = { 4: [33.4, 21.2], 6: [40.9, 27.3], 8: [45.5, 33.4], 10: [53, 40.9], 12: [60.6, 45.5], 15: [65.1, 50], 20: [72.7, 53], 25: [80.3, 60.6], 30: [90.9, 65.1], 40: [100, 72.7], 50: [116.8, 80.3], 60: [130.3, 89.4], 80: [145.5, 97], 100: [162.2, 112.1] };
  const M = { 4: [33.4, 19], 6: [40.9, 24.2], 8: [45.5, 27.3], 10: [53, 33.4], 12: [60.6, 40.9], 15: [65.1, 45.5], 20: [72.7, 50], 25: [80.3, 53], 30: [90.9, 60.6], 40: [100, 65.1], 50: [116.8, 72.7], 60: [130.3, 80.3], 80: [145.5, 89.4], 100: [162.2, 97] };
  let E = null, eNew = false, eHo = 0;
  function chips(id, list, cur, key, labels) {
    $(id).innerHTML = list.map((v) => `<button type="button" class="chip" data-k="${key}" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(labels ? labels[v] : v)}</button>`).join('');
  }
  function openEdit(id) {
    const w = id && BY[id];
    eNew = !w; eHo = 0;
    if (id && !w) say('작품을 찾지 못해 새 작품 입력으로 열었어요', true);
    E = w ? clone(w) : { id: '', title: '', artist: '', year: String(new Date().getFullYear()), medium: '유화', catEtc: '', mat: '', size: '', price: null, subject: '사물', tone: '따뜻한 톤', place: '거실', status: 'sale', badge: 'human', home: true, rec: true, note: '', intro: '', img: '', ar: '4 / 5' };
    E.cur = S.curated.includes(E.id); E.quiz = S.quiz.includes(E.id);
    $('eCrumb').textContent = eNew ? '새 작품' : E.title; $('eDel').hidden = eNew;
    $('eTitle').value = E.title; $('eArtist').value = E.artist; $('eYear').value = E.year || ''; $('eMat').value = E.mat || '';
    $('eSize').value = E.size || ''; $('ePrice').value = E.price ?? ''; $('ePerHo').value = ''; $('eNote').value = E.note || ''; $('eIntro').value = E.intro || '';
    $('eCatEtc').value = E.catEtc || ''; $('hH').value = ''; $('hW').value = ''; $('hMsg').textContent = ''; $('ePriceMsg').textContent = ''; $('eImgInfo').textContent = '';
    drawEdit();
  }
  function drawEdit() {
    const L = META.lists;
    chips('eCat', L.CATS, E.medium, 'medium'); $('eCatEtc').hidden = E.medium !== '기타';
    chips('eStatus', Object.keys(STATUS), E.status, 'status', STATUS);
    chips('eSubject', L.SUBJECTS, E.subject, 'subject'); chips('eTone', L.TONES, E.tone, 'tone'); chips('ePlace', L.PLACES, E.place, 'place');
    chips('eBadge', Object.keys(BADGE), E.badge, 'badge', BADGE);
    [['eHome', 'home'], ['eCur', 'cur'], ['eRec', 'rec'], ['eQuiz', 'quiz']].forEach(([el, k]) => $(el).setAttribute('aria-pressed', String(k === 'home' ? E.home !== false : !!E[k])));
    $('eImg').hidden = !E.img; $('eImgPh').hidden = !!E.img; if (E.img) $('eImg').src = E.img;
    drawPrev();
  }
  function readForm() {
    E.title = $('eTitle').value.trim(); E.artist = $('eArtist').value.trim(); E.year = $('eYear').value.trim(); E.mat = $('eMat').value.trim();
    E.size = $('eSize').value.trim(); E.note = $('eNote').value.trim(); E.intro = $('eIntro').value.trim(); E.catEtc = $('eCatEtc').value.trim();
    const p = $('ePrice').value.replace(/,/g, '').trim(); E.price = p === '' ? null : Number(p);
  }
  function drawPrev() {
    readForm();
    const priceOk = E.price === null || (Number.isFinite(E.price) && E.price >= 0);
    $('ePrev').innerHTML = (E.img ? `<img src="${esc(E.img)}" alt="">` : '<span class="ph" style="display:block"></span>')
      + `<div style="margin-top:6px">${E.cur ? '<span class="badge cur">큐레이터 선정</span>' : ''}${E.badge !== 'none' ? `<span class="badge mk">${BADGE[E.badge]}</span>` : ''}</div>`
      + `<p style="margin:4px 0 0;font-size:12px;color:#66665F">${esc(E.artist || '작가명')}</p><p style="margin:0;font-family:'Noto Serif KR',serif;font-size:16px">${esc(E.title || '작품명')}</p>`
      + `<p style="margin:0;font-size:12px;color:#66665F">${esc(E.mat || catLabel(E))}</p><p style="margin:0;font-size:14px;font-weight:600">${E.status === 'sold' ? '판매 완료' : E.price !== null && priceOk ? E.price.toLocaleString('ko-KR') + '만 원' : ''}</p>`;
    const req = [['작품명', E.title], ['작가명', E.artist], ['작품 이미지', E.img], ['분류', E.medium !== '기타' || E.catEtc]];
    const miss = req.filter((x) => !x[1]).map((x) => x[0]);
    $('eCheck').innerHTML = (miss.length ? `<p class="chk no">○ 아직 없음: ${miss.join(', ')}</p>` : '<p class="chk">✓ 필수 항목을 모두 입력했어요</p>')
      + (priceOk ? '' : '<p class="chk no">○ 가격은 숫자(만 원)로 입력해 주세요</p>')
      + (E.status === 'hidden' ? '<p class="chk no">○ 숨김 상태라 사이트에 보이지 않아요</p>' : '')
      + (E.rec && E.status !== 'hidden' ? '<p class="chk">✓ 취향 추천 후보에 들어가요</p>' : '<p class="chk no">○ 추천 결과에는 나오지 않아요</p>');
  }
  ['eTitle', 'eArtist', 'eMat', 'ePrice', 'eCatEtc', 'eSize'].forEach((id) => $(id).addEventListener('input', drawPrev));
  document.querySelector('[data-view="edit"]').addEventListener('click', (e) => {
    const c = e.target.closest('.chip[data-k]');
    if (c) { E[c.dataset.k] = c.dataset.v; if (c.dataset.k === 'badge' && c.dataset.v === 'ai' && !$('eNote').value) $('eNote').value = 'AI MADE · 가상 작가의 테스트용 작품이며 판매하지 않습니다'; readForm(); drawEdit(); return; }
    const s = e.target.closest('.sw');
    if (s) { const k = { eHome: 'home', eCur: 'cur', eRec: 'rec', eQuiz: 'quiz' }[s.id]; E[k] = k === 'home' ? E.home === false : !E[k]; readForm(); drawEdit(); }
  });
  $('eFile').addEventListener('change', async () => {
    const f = $('eFile').files[0]; if (!f) return;
    if (!META.blob) { say('이미지 저장소(Vercel Blob)가 연결되지 않아 이미지를 올릴 수 없어요', true); return; }
    $('eImgInfo').textContent = '올리는 중…';
    try {
      const u = await upload(f, E.id || 'new');
      E.img = u.url; E.ar = u.ar;
      $('eImgInfo').textContent = `올린 파일 · ${u.ow}×${u.oh}px${Math.max(u.ow, u.oh) < 1200 ? ' · 1200px보다 작아 크게 보면 흐릴 수 있어요' : ''}`;
      readForm(); drawEdit();
    } catch (er) { $('eImgInfo').textContent = ''; say(er.message, true); }
    $('eFile').value = '';
  });
  $('hGo').onclick = () => {
    const h = parseFloat($('hH').value), w = parseFloat($('hW').value), t = $('hT').value;
    if (!(h > 0 && w > 0)) { $('hMsg').textContent = '세로와 가로를 cm로 입력해 주세요'; return; }
    const lo = Math.max(h, w), sh = Math.min(h, w), tbl = t === 'P' ? P : t === 'M' ? M : F;
    let n = 0;
    Object.entries(tbl).forEach(([k, [a, b]]) => { const bb = t === 'S' ? a : b; if (!n && Math.abs(a - lo) <= 1 && Math.abs(bb - sh) <= 1) n = Number(k); });
    eHo = n;
    $('eSize').value = `${h}×${w}cm` + (n ? ` (${n}호 ${t}형)` : '');
    $('hMsg').textContent = n ? `${n}호 ${t}형으로 찾았어요` : '맞는 호수가 없어 크기만 채웠어요';
    calcPrice(); drawPrev();
  };
  function calcPrice() {
    const per = Number($('ePerHo').value);
    if (!(per > 0) || !eHo) { if (per > 0) $('ePriceMsg').textContent = '호수 찾기를 먼저 하면 가격을 계산해요'; return; }
    const f = eHo < 10 ? 1.2 : eHo >= 40 ? 0.9 : 1;
    const p = Math.round((per * eHo * f) / 5) * 5;
    $('ePrice').value = p;
    $('ePriceMsg').textContent = `호당 ${per}만 원 × ${eHo}호${f !== 1 ? ` × ${f}(${eHo < 10 ? '10호 미만' : '40호 이상'})` : ''} = ${p}만 원 (5만 원 단위)`;
  }
  $('ePerHo').addEventListener('input', () => { calcPrice(); drawPrev(); });
  $('eSave').onclick = async () => {
    readForm();
    if (!E.title || !E.artist) { say('작품명과 작가명을 입력해 주세요', true); return; }
    if (E.price !== null && !(Number.isFinite(E.price) && E.price >= 0)) { say('가격은 숫자(만 원)로 입력해 주세요', true); return; }
    if (eNew && !E.img) { say('작품 이미지를 올려 주세요', true); return; }
    $('eSave').disabled = true;
    try {
      const { cur, quiz, ...work } = E;
      const saved = await saveWork(work);
      const before = JSON.stringify([SAVED.curated, SAVED.quiz]);
      const c = SAVED.curated.filter((x) => x !== saved.id), q = SAVED.quiz.filter((x) => x !== saved.id);
      const nc = cur ? (SAVED.curated.includes(saved.id) ? SAVED.curated : [...c, saved.id]) : c;
      const nq = quiz ? (SAVED.quiz.includes(saved.id) ? SAVED.quiz : [...q, saved.id]) : q;
      if (JSON.stringify([nc, nq]) !== before) { S.curated = nc; S.quiz = nq; await api('saveSettings', { settings: { ...SAVED, curated: nc, quiz: nq } }); SAVED.curated = clone(nc); SAVED.quiz = clone(nq); setDirty(); }
      say(`${saved.title} · 저장했어요. 사이트에 반영돼요(최대 1분)`);
      location.hash = '#works';
    } catch (er) { say(er.message, true); } finally { $('eSave').disabled = false; }
  };
  $('eDel').onclick = async () => {
    if (!E.id || !confirm(`'${E.title}' 작품을 삭제할까요? 사이트에서 바로 사라지고, 되돌리려면 다시 등록해야 해요.`)) return;
    try {
      await api('deleteWork', { id: E.id });
      W = W.filter((w) => w.id !== E.id); delete BY[E.id];
      if (S.curated.includes(E.id) || S.quiz.includes(E.id) || S.weekly.includes(E.id)) {
        ['curated', 'quiz', 'weekly'].forEach((k) => { S[k] = S[k].filter((x) => x !== E.id); SAVED[k] = clone(S[k]); });
        await api('saveSettings', { settings: SAVED });
      }
      say(`${E.title} · 삭제했어요`); location.hash = '#works';
    } catch (er) { say(er.message, true); }
  };

  /* ---------- 작품 고르기 창 ---------- */
  function openPick(title, test, done) {
    pickFor = { test, done }; $('pT').textContent = title; $('pQ').value = ''; $('pick').hidden = false; drawPick(); $('pQ').focus();
  }
  function drawPick() {
    const q = $('pQ').value.trim().toLowerCase();
    const list = W.filter((w) => w.status !== 'hidden' && (!q || (w.title + ' ' + w.artist).toLowerCase().includes(q))).slice(0, 120);
    $('pList').innerHTML = list.map((w) => { const why = pickFor.test(w); return `<button type="button" class="pitem" data-pid="${esc(w.id)}" ${why ? 'disabled title="' + esc(why) + '"' : ''}>${w.img ? `<img src="${esc(w.img)}" alt="" loading="lazy">` : `<span class="ph2" style="display:block;background:${esc(w.color)}"></span>`}<span><b>${esc(w.title)}</b></span><span>${esc(w.artist)} · ${esc(catLabel(w))}</span>${why ? `<span>${esc(why)}</span>` : ''}</button>`; }).join('') || '<p class="hint">찾는 작품이 없어요</p>';
  }
  $('pQ').addEventListener('input', drawPick);
  $('pList').addEventListener('click', (e) => { const b = e.target.closest('[data-pid]'); if (!b || b.disabled) return; const fn = pickFor.done; $('pick').hidden = true; fn(b.dataset.pid); });
  $('pClose').onclick = () => { $('pick').hidden = true; };
  $('pick').addEventListener('click', (e) => { if (e.target === $('pick')) $('pick').hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('pick').hidden) $('pick').hidden = true; });

  /* ---------- 큐레이터 선정 ---------- */
  const LIMIT = { curated: 12, quiz: 12, weekly: 6 };
  function slotsHtml(key) {
    const arr = S[key];
    return arr.map((id, i) => { const w = BY[id]; return `<div class="slot">${thumbHtml(w)}<p class="ti">${esc(w ? w.title : '삭제된 작품')}</p><p class="su">${esc(w ? w.artist + ' · ' + catLabel(w) : id)}</p>`
      + `<div class="row"><button type="button" class="mini" data-mv="${key}:${i}:-1" aria-label="앞으로" ${i ? '' : 'disabled'}>←</button><button type="button" class="mini" data-mv="${key}:${i}:1" aria-label="뒤로" ${i < arr.length - 1 ? '' : 'disabled'}>→</button><button type="button" class="mini" data-rm="${key}:${i}" aria-label="빼기">×</button></div></div>`; }).join('')
      + (arr.length < LIMIT[key] ? `<button type="button" class="add" data-add="${key}">+ 작품 추가</button>` : '');
  }
  function drawCuration() {
    $('cCur').innerHTML = slotsHtml('curated'); $('cQuiz').innerHTML = slotsHtml('quiz'); $('cWeek').innerHTML = slotsHtml('weekly');
    $('cCurCnt').textContent = `${S.curated.length}점 · 홈 위쪽에 이 순서대로 보여요`; $('cQuizCnt').textContent = `${S.quiz.length}점`; $('cWeekCnt').textContent = `${S.weekly.length}점`;
    const ws = S.quiz.map((id) => BY[id]).filter(Boolean), u = (k) => new Set(ws.map((w) => w[k])).size;
    $('cQuizMix').textContent = `재료 ${u('medium')}종 · 주제 ${u('subject')}종 · 톤 ${u('tone')}종`;
    const per = {}; S.curated.forEach((id) => { const w = BY[id]; if (w) per[w.artist] = (per[w.artist] || 0) + 1; });
    const many = Object.entries(per).filter(([, n]) => n > 2).map(([a, n]) => `${a} ${n}점`);
    $('cCurHint').textContent = '같은 작가는 2점까지 권장' + (many.length ? ' · 지금 ' + many.join(', ') : '');
    $('cFrom').value = S.curFrom || ''; $('cTo').value = S.curTo || '';
    setDirty();
  }
  document.querySelector('[data-view="curation"]').addEventListener('click', (e) => {
    const mv = e.target.closest('[data-mv]'), rm = e.target.closest('[data-rm]'), add = e.target.closest('[data-add]');
    if (mv) { const [k, i, d] = mv.dataset.mv.split(':'); const a = S[k], x = Number(i), y = x + Number(d); [a[x], a[y]] = [a[y], a[x]]; drawCuration(); }
    if (rm) { const [k, i] = rm.dataset.rm.split(':'); S[k].splice(Number(i), 1); drawCuration(); }
    if (add) {
      const k = add.dataset.add;
      openPick({ curated: '큐레이터 선정 작품 추가', quiz: '취향 진단 작품 추가', weekly: '추천이 비었을 때 보여 줄 작품 추가' }[k],
        (w) => (S[k].includes(w.id) ? '이미 들어 있어요' : k === 'weekly' && !w.rec ? '추천 후보가 아니에요' : ''),
        (id) => { S[k].push(id); drawCuration(); });
    }
  });
  $('cFrom').addEventListener('change', () => { S.curFrom = $('cFrom').value; setDirty(); });
  $('cTo').addEventListener('change', () => { S.curTo = $('cTo').value; setDirty(); });

  /* ---------- 작가 정보 ---------- */
  const AR_FIELDS = [['edu', '학력', 2, 400, '예: 2018 ○○대학교 회화과 졸업'], ['show', '이력 · 전시', 4, 1500, '예: 2025 개인전 「○○」, ○○갤러리'], ['award', '수상', 2, 800, '예: 2024 ○○미술상'], ['own', '소장', 2, 800, '예: ○○미술관'], ['bio', '작가 소개 (작품 소개글과 별도)', 4, 1500, '작가가 어떤 작업을 해 왔는지 소개하는 글']];
  function drawArtists() {
    S.artists = S.artists || {};
    const names = [...new Set(W.filter((w) => !w.src && w.artist).map((w) => w.artist))].sort((a, b) => a.localeCompare(b, 'ko'));
    Object.keys(S.artists).forEach((n) => { if (!names.includes(n)) names.push(n); });
    $('arList').innerHTML = names.map((n) => { const a = S.artists[n] || {}, cnt = W.filter((w) => w.artist === n).length, filled = AR_FIELDS.filter(([k]) => a[k]).length;
      return `<section class="card" data-ar="${esc(n)}"><div class="row" style="justify-content:space-between"><b>${esc(n)}</b><span class="tag">작품 ${cnt}점 · ${filled}/${AR_FIELDS.length}칸 입력</span></div>`
        + AR_FIELDS.map(([k, label, rows, max, ph]) => `<label class="lb">${label}<textarea class="f" data-af="${k}" rows="${rows}" maxlength="${max}" placeholder="${esc(ph)}">${esc(a[k] || '')}</textarea></label>`).join('') + '</section>'; }).join('')
      || '<p class="sub">등록된 작가가 없어요</p>';
    setDirty();
  }
  $('arList').addEventListener('input', (e) => {
    const f = e.target.closest('[data-af]'); if (!f) return;
    const n = f.closest('[data-ar]').dataset.ar;
    S.artists = S.artists || {}; S.artists[n] = { ...(S.artists[n] || {}), [f.dataset.af]: f.value };
    setDirty();
  });

  /* ---------- 홈 배너 ---------- */
  function drawHero() {
    $('hList').innerHTML = S.hero.map((h, i) => { const w = BY[h.work]; return `<section class="card hcard ${h.show ? '' : 'off'}" data-h="${i}">`
      + `<div class="fm"><div class="htop"><button type="button" class="sw" data-hf="show" aria-pressed="${!!h.show}" aria-label="배너 노출"></button><b>${esc(h.who || '새 배너')}</b>`
      + `<span class="tag">${h.show ? '노출 중' : '숨김'}</span><div class="row"><button type="button" class="mini" data-hmv="-1" ${i ? '' : 'disabled'}>위로</button><button type="button" class="mini" data-hmv="1" ${i < S.hero.length - 1 ? '' : 'disabled'}>아래로</button><button type="button" class="mini" data-hdel>삭제</button></div></div>`
      + `<div class="g2"><label class="lb">대상 문구<input class="f" data-hf="who" value="${esc(h.who)}" maxlength="30"></label>`
      + `<div class="lb">작품<div class="row" style="flex-wrap:nowrap"><span style="font-weight:400;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(w ? w.title + ' · ' + w.artist : '고르지 않음')}</span><button type="button" class="btn sm" data-hwork>작품 바꾸기</button></div></div></div>`
      + `<label class="lb">제목 (줄바꿈으로 3줄 권장)<textarea class="f" data-hf="title" rows="3" maxlength="80">${esc(h.title)}</textarea></label>`
      + `<label class="lb">설명<input class="f" data-hf="desc" value="${esc(h.desc)}" maxlength="200"></label>`
      + `<div class="g2"><label class="lb">버튼 문구<input class="f" data-hf="btn" value="${esc(h.btn)}" maxlength="40"></label>`
      + `<label class="lb">버튼 이동 위치<select class="f" data-hf="to">${Object.entries(TO).map(([k, v]) => `<option value="${k}"${k === h.to ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div></div>`
      + `<div class="hprev"><p class="hint" style="margin:0">미리보기</p><p class="hint" style="margin:0">${esc(h.who)}</p><p class="t1">${esc(h.title)}</p>${w && w.img ? `<img src="${esc(w.img)}" alt="">` : ''}<span class="pb">${esc(h.btn)}</span></div></section>`; }).join('');
    setDirty();
  }
  const heroOf = (el) => { const c = el.closest('[data-h]'); return c ? Number(c.dataset.h) : -1; };
  $('hList').addEventListener('input', (e) => {
    const f = e.target.closest('[data-hf]'); if (!f || f.tagName === 'BUTTON') return;
    const i = heroOf(f); S.hero[i][f.dataset.hf] = f.value;
    const card = f.closest('[data-h]'), h = S.hero[i];
    card.querySelector('.hprev .hint + .hint').textContent = h.who; card.querySelector('.t1').textContent = h.title; card.querySelector('.pb').textContent = h.btn; card.querySelector('.htop b').textContent = h.who || '새 배너';
    setDirty();
  });
  $('hList').addEventListener('click', (e) => {
    const i = heroOf(e.target); if (i < 0) return;
    if (e.target.closest('[data-hf="show"]')) { S.hero[i].show = !S.hero[i].show; drawHero(); }
    const mv = e.target.closest('[data-hmv]');
    if (mv) { const j = i + Number(mv.dataset.hmv); [S.hero[i], S.hero[j]] = [S.hero[j], S.hero[i]]; drawHero(); }
    if (e.target.closest('[data-hdel]') && confirm('이 배너를 삭제할까요? 저장해야 사이트에 반영돼요.')) { S.hero.splice(i, 1); drawHero(); }
    if (e.target.closest('[data-hwork]')) openPick('배너 작품 고르기', () => '', (id) => { S.hero[i].work = id; drawHero(); });
  });
  $('hAdd').onclick = () => { S.hero.push({ id: 'b' + Date.now().toString(36), show: false, who: '', title: '', desc: '', btn: '', to: 'taste', work: S.curated[0] || '' }); drawHero(); };

  /* ---------- 기능 설정 ---------- */
  function drawFeatures() {
    const groups = {};
    META.features.forEach(([k, nm, ds, , g]) => { (groups[g] = groups[g] || []).push({ k, nm, ds }); });
    META.soon.forEach(([k, nm, ds, g]) => { (groups[g] = groups[g] || []).push({ k, nm, ds, soon: true }); });
    const on = META.features.filter(([k]) => S.features[k] !== false).length;
    $('fSub').textContent = `켜면 적용, 끄면 해제돼요 · 적용 ${on}개 · 해제 ${META.features.length - on}개 · 준비 중 ${META.soon.length}개`;
    $('fList').innerHTML = Object.entries(groups).map(([g, items]) => `<section class="card"><h2>${esc(g)}</h2>`
      + items.map((x) => { const v = !x.soon && S.features[x.k] !== false; return `<div class="frow"><div class="tx"><p class="nm">${esc(x.nm)}${x.soon ? '<span class="soon">준비 중</span>' : ''}</p><p class="ds">${esc(x.ds)}</p></div>`
        + `<span class="st ${v ? 'y' : ''}">${x.soon ? '' : v ? '적용' : '해제'}</span><button type="button" class="sw" data-fk="${x.k}" aria-pressed="${v}" aria-label="${esc(x.nm)}" ${x.soon ? 'disabled' : ''}></button></div>`; }).join('')
      + (g === '취향 진단 · 추천' ? `<div class="nums"><label>추천 작품 수<input data-num="show" inputmode="numeric" value="${S.nums.show}"></label><label>같은 작가 최대<input data-num="maxPerArtist" inputmode="numeric" value="${S.nums.maxPerArtist}"></label><label>이보다 적으면 조건 넓히기<input data-num="minResult" inputmode="numeric" value="${S.nums.minResult}"></label></div>` : '')
      + '</section>').join('');
    setDirty();
  }
  $('fList').addEventListener('click', (e) => { const s = e.target.closest('[data-fk]'); if (!s || s.disabled) return; S.features[s.dataset.fk] = S.features[s.dataset.fk] === false; drawFeatures(); });
  $('fList').addEventListener('input', (e) => { const n = e.target.closest('[data-num]'); if (!n) return; S.nums[n.dataset.num] = Number(n.value.replace(/\D/g, '')) || 0; setDirty(); });
  $('fReset').onclick = () => { S.features = clone(SAVED.features); S.nums = clone(SAVED.nums); drawFeatures(); say('저장된 설정으로 되돌렸어요'); };

  /* ---------- 마우스를 올리면 크게 보기: 작품 관리 목록 · 큐레이터 선정 · 작품 고르기 창 ---------- */
  // 0.3초 머무르면 커서 옆에 큰 이미지 + 작품명·작가·원본 크기(px). 마우스가 없는 화면에서는 동작하지 않음
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let zT = null, zEl = null;
  const zoomWork = (el) => {
    const tr = el.closest('tr[data-id]'); if (tr) return BY[tr.dataset.id];
    const pi = el.closest('[data-pid]'); if (pi) return BY[pi.dataset.pid];
    const sl = el.closest('.slot'); if (!sl) return null;
    const b = sl.querySelector('[data-rm]'); if (!b) return null;
    const [k, i] = b.dataset.rm.split(':'); return BY[S[k][Number(i)]];
  };
  function placeZoom(x, y) {
    const z = $('zoom'), w = z.offsetWidth, h = z.offsetHeight, m = 16;
    let left = x + 24, top = y - h / 2;
    if (left + w > innerWidth - m) left = x - w - 24;
    top = Math.max(m, Math.min(top, innerHeight - h - m));
    z.style.left = Math.max(m, left) + 'px'; z.style.top = top + 'px';
  }
  function hideZoom() { clearTimeout(zT); zEl = null; $('zoom').hidden = true; }
  if (canHover) {
    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest('.thumb, .slot img, .pitem img');
      if (el === zEl) return;
      hideZoom(); if (!el) return;
      const w = zoomWork(el); if (!w || !w.img) return;
      zEl = el;
      zT = setTimeout(() => {
        const img = $('zImg');
        $('zT').textContent = w.title; $('zS').textContent = w.artist + ' · ' + catLabel(w) + (w.size ? ' · ' + w.size : '');
        img.onload = () => { $('zS').textContent = w.artist + ' · ' + catLabel(w) + ' · 이미지 ' + img.naturalWidth + '×' + img.naturalHeight + 'px'; placeZoom(zx, zy); };
        img.src = w.img; $('zoom').hidden = false; placeZoom(zx, zy);
      }, 300);
    });
    let zx = 0, zy = 0;
    document.addEventListener('mousemove', (e) => { zx = e.clientX; zy = e.clientY; if (!$('zoom').hidden) placeZoom(zx, zy); });
    ['scroll', 'mousedown', 'keydown'].forEach((t) => document.addEventListener(t, hideZoom, true));
  }

  /* ---------- 시작 ---------- */
  if (!window.firebase || !window.ATTN_FB) { showLogin('로그인 도구를 불러오지 못했어요. 새로고침해 주세요.'); return; }
  firebase.initializeApp(window.ATTN_FB);
  auth = firebase.auth();
  auth.onAuthStateChanged((u) => { if (u) start(); else { S = null; showLogin(''); } });
})();
