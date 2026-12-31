// attention MVP v1 · aaa.attn
// 화면: 홈(C0-01) · 작가 소개글(A2-01→A2-02) · 고객 취향 추천(C1-01→C2-01)
// AI 3장면: 대기(3단계 진행 문구·취소) · 결과(배지·핵심 3줄·복사·면책 고지) · 오류(다시 시도·대체 수단)
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 작품 그림: 이미지가 있으면 사진, 없으면 색 블록
  const art = (w, cls, label) => w.img
    ? `<img class="${cls}" src="${esc(w.img)}" alt="${label ? esc(label) : ''}" loading="lazy" style="aspect-ratio:${w.ar}">`
    : `<div class="${cls}" style="aspect-ratio:${w.ar};background:${w.color}"></div>`;
  const len = (s) => [...String(s || '').trim()].length;
  const MIN_WAIT = 2400; // 대기 장면을 2~3초 보여 줌(진행 문구 3단계)
  // 관리자 페이지 설정(2026-12-29, /api/site → boot.js가 window.ATTN_SET에 넣음). 없으면 모든 기능 켬
  const SET = window.ATTN_SET || {};
  const ARTISTS = SET.artists && typeof SET.artists === 'object' ? SET.artists : {};
  const FEAT = (k) => !SET.features || SET.features[k] !== false;
  Object.keys(SET.features || {}).forEach((k) => { if (SET.features[k] === false) document.body.classList.add('off-' + k); });

  /* ---------- 측정: dataLayer 이벤트 (AI 지표 정의서·이벤트 추적 계획서 v1) ---------- */
  // 이름·이메일·답변 원문·소개글 원문은 보내지 않음. 이벤트 이름은 영어 소문자+밑줄, 값은 매개변수로만 보냄
  // 매개변수는 매번 전부 다시 넣어(빈 값은 undefined) 이전 이벤트 값이 남지 않게 함
  // screen: 지금 화면 이름(GA4 주소에는 #/taste 같은 화면 부분이 남지 않아 매개변수로 보냄, 2026-12-29)
  const PARAMS = ['feature', 'user_type', 'input_count', 'result_source', 'latency_ms', 'item_count', 'text_type', 'use_type', 'was_edited', 'item_id', 'ui_from', 'error_type', 'preset', 'duration_sec', 'display_mode', 'orientation', 'marketing_opt_in', 'screen', 'ecommerce'];
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } } };
  if (/[?&]test=1(&|$)/.test(location.search)) ss.set('attn.test', '1'); // 내부 점검: 주소 뒤에 ?test=1을 붙이면 이 창에서는 테스트로 기록
  let curView = 'home';
  // item_id는 화면 안 저장 키(c0·a0·rm…) 대신 작품 번호(m…)로 보냄 → 목록 순서가 바뀌어도 같은 작품으로 집계
  const workId = (k) => { try { return (ITEMS[k] && ITEMS[k].id) || k; } catch { return k; } };
  function track(event, params = {}) {
    const row = { event };
    PARAMS.forEach((k) => { row[k] = params[k]; });
    if (row.item_id) row.item_id = workId(row.item_id);
    if (!row.screen) row.screen = curView;
    row.is_test = !!params.is_test || ss.get('attn.test') === '1';
    (window.dataLayer = window.dataLayer || []).push(row);
    collect(row);
  }
  /* ---------- 이용 기록 저장(서비스 개선 분석용, /api/collect → Firestore events, 이벤트 1건 = 문서 1개) ----------
     GA4와 같은 이벤트를 묶어서 보냄. 실제 주소에서만, '사이트 개선' 동의를 끄면 보내지 않음. IP·이름·이메일은 보내지 않음 */
  const COLLECT_HOST = 'attention-mvp-seven.vercel.app';
  const cq = []; let cOff = location.hostname !== COLLECT_HOST, cT = 0;
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } };
  const rid = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  const analyticsOn = () => { try { const c = JSON.parse(lsGet('attn.consent')); return !c || c.an !== false; } catch { return true; } };
  function cSession() {
    let vid = lsGet('attn.vid'); if (!vid) { vid = rid(); lsSet('attn.vid', vid); }
    let sid = ss.get('attn.sid'), snum = Number(lsGet('attn.snum') || 0), src = null;
    if (!sid) {
      sid = rid(); snum += 1; lsSet('attn.snum', String(snum)); ss.set('attn.sid', sid);
      const q = new URLSearchParams(location.search), ref = (() => { try { return document.referrer ? new URL(document.referrer).hostname : ''; } catch { return ''; } })();
      src = q.get('utm_source') ? { source: q.get('utm_source'), medium: q.get('utm_medium') || '(not set)', campaign: q.get('utm_campaign') || '(not set)', content: q.get('utm_content') || '(not set)' }
        : ref && ref !== location.hostname ? { source: ref, medium: 'referral', campaign: '(not set)', content: '(not set)' }
        : { source: '(direct)', medium: '(none)', campaign: '(not set)', content: '(not set)' };
      ss.set('attn.src', JSON.stringify(src));
    }
    try { src = src || JSON.parse(ss.get('attn.src')) || {}; } catch { src = {}; }
    const device = matchMedia('(hover: none)').matches && innerWidth < 900 ? 'mobile' : innerWidth < 1100 && matchMedia('(hover: none)').matches ? 'tablet' : 'desktop';
    return { vid, sid, snum: snum || 1, device, ...src };
  }
  function collect(row) {
    if (cOff || !analyticsOn()) return;
    const e = { event: row.event, t: Date.now() };
    Object.keys(row).forEach((k) => { if (k !== 'event' && k !== 'ecommerce' && row[k] !== undefined) e[k] = row[k]; });
    cq.push(e);
    if (cq.length >= 20) cFlush(); else { clearTimeout(cT); cT = setTimeout(cFlush, 5000); }
  }
  function cFlush(beacon) {
    if (cOff || !cq.length) return;
    const body = JSON.stringify({ session: cSession(), events: cq.splice(0, 50) });
    if (!FEAT('collect')) return; // 관리자 기능 설정에서 '이용 기록 저장'을 끈 경우
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon('/api/collect', new Blob([body], { type: 'application/json' })); return; }
    fetch('/api/collect', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true })
      .then((r) => { if (r.status === 503) cOff = true; }).catch(() => { /* 저장 실패는 화면 동작에 영향 없음 */ });
  }
  addEventListener('pagehide', () => cFlush(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cFlush(true); });
  // 같은 창(세션)에서 AI 화면 노출은 기능별 1회만 기록(새로고침 포함)
  function trackView(feature) {
    const key = 'attn.viewed.' + feature;
    if (ss.get(key)) return;
    ss.set(key, '1');
    track('ai_feature_view', { feature, user_type: feature === 'draft' ? 'artist' : 'customer' });
  }

  /* ---------- 공통: 라우팅·알림·면책 ---------- */
  const DISC = {
    artist: 'AI 초안은 작가님 답변만으로 만들었어요. 게시 전 작가님 확인과 큐레이터 검토를 거쳐 고객에게 소개돼요. 수상·전시 이력처럼 작가님이 말하지 않은 사실은 넣지 않아요.',
    taste: '추천은 큐레이터가 선정한 판매 작품 안에서, 고르신 작품과의 공통점을 근거로 고른 참고 정보예요. 작품 가치나 투자 수익을 보장하지 않아요.'
  };
  function showDisc(key) {
    $('disc').hidden = !key; document.body.classList.toggle('has-disc', !!key);
    if (key) $('discText').textContent = DISC[key];
  }
  let toastT = null;
  function toast(html, ms = 2000) {
    clearTimeout(toastT); $('toast').innerHTML = html; $('toast').hidden = false;
    toastT = setTimeout(() => { $('toast').hidden = true; }, ms);
  }
  let scrT = 0;
  function route() {
    const v = (location.hash.replace('#/', '') || 'home').split('?')[0];
    let view = ['home', 'artist', 'taste', 'login', 'signup', 'my', 'privacy', 'attention', 'custom'].includes(v) ? v : 'home';
    if (['my', 'attention', 'custom'].includes(view) && !auth.on) { loginBack = view === 'my' ? '#/my' : '#/attention'; loginY = 0; location.replace('#/login'); return; }
    if (view === 'custom' && !openCustom()) { location.replace('#/attention'); return; }
    if (view === 'attention') renderAttn();
    if ((view === 'login' || view === 'signup') && auth.on) { location.replace('#/my'); return; }
    // GA4 화면 기록: 화면이 바뀔 때마다 1회(첫 화면 포함). 담기를 누르다 로그인 화면으로 온 경우 ui_from=save
    if (view !== curView || !route.sent) { curView = view; route.sent = true; track('view_screen', { screen: view, ui_from: view === 'login' && pendingKey ? 'save' : undefined }); }
    if (view === 'artist') trackView('draft');
    if (view === 'taste') trackView('recommend');
    document.querySelectorAll('[data-view]').forEach((el) => { el.hidden = el.dataset.view !== view; });
    document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === (view === 'custom' ? 'attention' : view)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    showDisc(view === 'artist' && !$('aResult').hidden ? 'artist' : view === 'taste' && !$('cResult').hidden ? 'taste' : null);
    const y = restoreY; restoreY = null;
    window.scrollTo(0, y ?? 0);
    // Clarity는 해시 화면을 같은 주소(/)로 묶으므로 화면 이름을 맞춤 태그로 보냄(열 지도 필터 → 맞춤 태그 screen)
    clearTimeout(scrT); scrT = setTimeout(() => { if (window.clarity) window.clarity('set', 'screen', view); }, 500);
  }
  let restoreY = null;
  window.addEventListener('hashchange', route);
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-to]'); if (!t) return;
    e.preventDefault(); const el = $(t.dataset.to); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  async function post(url, body, signal) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data.message || '잠시 문제가 생겼어요'); e.code = data.error; throw e; }
    return data;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // 대기 장면: 단계 문구를 순서대로 진행
  function runSteps(listId, labels) {
    const el = $(listId);
    const draw = (k) => { el.innerHTML = labels.map((t, i) => `<li class="${i < k ? 'done' : i === k ? 'now' : ''}"><span>${esc(t)}</span><span class="mono">${i < k ? '완료' : i === k ? '진행 중' : '대기'}</span></li>`).join(''); };
    draw(0);
    const t1 = setTimeout(() => draw(1), 800), t2 = setTimeout(() => draw(2), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); draw(labels.length); };
  }
  function metaHtml(m, extra) {
    if (!m) return '';
    const rows = [['모델', m.model || '-'], ['걸린 시간', m.ms != null ? (m.ms / 1000).toFixed(1) + '초' : '-'],
      ['시도 기록', (m.log || []).map((l) => `${l.try}차 ${esc(l.model || '')} ${(l.ms / 1000).toFixed(1)}초 · ${esc(l.result)}`).join('<br>') || '-'], ...(extra || [])];
    return '<summary>테스트 정보 (발표·검수용)</summary><table>' + rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('') + '</table>';
  }

  /* ---------- 체험 로그인·마이 어텐션 담기 (정책서 P-01: 로그인 전에는 로그인 안내, 로그인 후 담기·빼기) ---------- */
  // 체험용: 이 브라우저 창(세션)에서만 보관
  const store = { get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가 환경은 메모리로만 */ } } };
  const auth = { on: store.get('attn.login', false) };
  const saved = new Set(store.get('attn.saved', ['c0', 'c3', 'a1', 'a6']));
  const ITEMS = {}; // 마이 어텐션에 보여 줄 작품 정보(key → 작품)
  let pendingKey = null, loginBack = '#/', loginY = 0;
  const isOn = (key) => auth.on && saved.has(key);
  const CL = window.cloud && window.cloud.ok ? window.cloud : null; // Firebase 연결 시에만 사용
  const persist = () => { store.set('attn.login', auth.on); store.set('attn.saved', [...saved]); if (CL && auth.on) CL.save({ saved: [...saved] }); };
  function earHtml(key, name) {
    const on = isOn(key);
    return `<button type="button" class="ear" data-ear="${esc(key)}" data-name="${esc(name)}" aria-pressed="${on}" aria-label="${esc(name)} ${on ? '마이 어텐션에서 빼기' : '마이 어텐션에 담기'}"><span class="cut"></span><span class="fw"><span class="flap"></span></span></button>`;
  }
  const EAR_OFF = '+ 마이 어텐션에 담기', EAR_ON = '✓ 마이 어텐션에 담김';
  function syncEars(only) {
    document.querySelectorAll(only ? `[data-ear="${CSS.escape(only)}"]` : '[data-ear]').forEach((x) => {
      const on = isOn(x.dataset.ear);
      x.setAttribute('aria-pressed', String(on)); x.setAttribute('aria-label', `${x.dataset.name} ${on ? '마이 어텐션에서 빼기' : '마이 어텐션에 담기'}`);
      if (x.classList.contains('pill-ear')) x.textContent = on ? EAR_ON : EAR_OFF;
    });
  }
  function syncNav() {
    $('navLogin').hidden = auth.on; $('navMy').hidden = !auth.on;
    const n = [...saved].filter((k) => ITEMS[k]).length;
    $('navCnt').textContent = n ? String(n) : '';
  }
  // 마이 어텐션 담기(add_to_wishlist): 켜질 때만 기록. 빼기·로그인 전 클릭은 기록하지 않음
  // GA4 전자상거래 권장 형식: 이전 ecommerce를 비운 뒤 items·value·currency를 함께 보냄(이번에 담은 1점 기준)
  const won = (price) => { const n = parseFloat(String(price || '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? Math.round(n * 10000) : 0; }; // '220만 원' → 2200000
  function trackSave(k) {
    const w = ITEMS[k] || {}, source = k[0] === 'r' ? 'recommend' : 'home', value = won(w.price);
    (window.dataLayer = window.dataLayer || []).push({ ecommerce: null });
    track('add_to_wishlist', { item_id: k, ui_from: source, ecommerce: { currency: 'KRW', value, items: [{ item_id: workId(k), item_name: w.title || k, item_brand: w.artist, item_list_id: source, price: value, quantity: 1 }] } });
  }
  function goLogin() { loginBack = location.hash || '#/'; loginY = window.scrollY; location.hash = '#/login'; }
  document.addEventListener('click', (e) => {
    const login = e.target.closest('[data-login]');
    if (login) { e.preventDefault(); goLogin(); return; }
    const b = e.target.closest('[data-ear]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const k = b.dataset.ear;
    if (!auth.on) {
      pendingKey = k;
      toast('로그인하면 마음에 둔 작품을 마이 어텐션에 모아 볼 수 있어요 <a href="#/login" data-login>로그인하고 담기</a>', 4000);
      return;
    }
    const on = !saved.has(k);
    on ? saved.add(k) : saved.delete(k);
    persist(); syncEars(k); syncNav();
    if (on) { trackSave(k); saveNotice(); }
    else {
      track('remove_from_wishlist', { item_id: k, ui_from: b.closest('#v-attention') ? 'my_attention' : k[0] === 'r' ? 'recommend' : 'home' });
      toast('마이 어텐션에서 뺐어요', 2400);
    }
    if (!$('v-attention').hidden) renderAttn();
    if (oneK) drawOneInfo(); // 작품 그림은 다시 그리지 않음(담기·빼기 때 화면이 움직이지 않게)
  });
  // 담기 안내: 처음 3번은 설명 한 줄을 함께, 4번째부터는 '마이 어텐션 +1'만 보여 줌(이 기기 기준)
  const local = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } } };
  function saveNotice() {
    const n = local.get('attn.saveNotice', 0); local.set('attn.saveNotice', n + 1);
    toast(`<a class="tlink" href="#/attention" data-notice><b>마이 어텐션 +1</b>${n < 3 ? '<span>상단 마이 어텐션에서 내 화면에 작품을 띄워 볼 수 있어요</span>' : ''}</a>`, n < 3 ? 4000 : 2400);
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-notice]')) { track('notice_click', { ui_from: 'save_toast' }); $('toast').hidden = true; } });
  $('navLogin').addEventListener('click', (e) => { e.preventDefault(); goLogin(); });
  function afterLogin() {
    const added = pendingKey && !saved.has(pendingKey); if (added) { saved.add(pendingKey); trackSave(pendingKey); }
    pendingKey = null; persist(); syncEars(); syncNav();
    const back = loginBack && loginBack !== '#/login' ? loginBack : '#/';
    restoreY = loginY; location.hash = back;
    if (added) saveNotice(); else toast('로그인했어요', 2400);
  }
  $('loginGo').onclick = () => { auth.on = true; afterLogin(); };
  /* ---------- 구매 문의(준비 중): 로그인한 사람에게만 버튼 표시, 누르면 오픈 안내 메일 약속 ---------- */
  const maskEmail = (m) => { const [u, d] = m.split('@'); return `${u.slice(0, 1)}***@${d}`; };
  const inqList = () => store.get('attn.inq', []);
  let inqKey = null;
  function inqCard() {
    const em = store.get('attn.email', null), mkt = store.get('attn.mkt', false);
    const head = '<i class="grab" aria-hidden="true"></i><button type="button" class="oneclose inqx" data-inqclose aria-label="닫기">×</button>'
      + '<h3 id="inqT">이 작품, 문의가 열리면 <br class="mbr">바로 알려 드릴게요</h3>';
    const tail = `<button type="button" class="later" data-inqclose>다음에 할게요</button><p class="inote">${CL ? '테스트 기간이라 실제 메일은 발송되지 않아요.' : '체험 버전이라 실제 메일은 발송되지 않아요.'}</p>`;
    if (!em) return head + '<p class="ibd">구매 문의는 아직 준비 중이에요. <br class="dbr">회원가입하면 문의가 열리는 날 이메일로 소식을 보내 드려요.</p>'
      + '<a class="pill pill-on" href="#/signup">회원가입하고 알림 받기</a>' + tail;
    return head + `<p class="ibd">구매 문의는 아직 준비 중이에요. <br class="dbr">문의가 열리는 날, 회원가입 때 입력한 이메일(${esc(maskEmail(em))})로 소식을 보내 드려요.</p>`
      + (mkt ? '' : '<p class="icons">알림을 받으려면 [선택] 서비스 안내 메일 수신 동의가 필요해요. <br class="dbr">오픈 소식과 취향에 맞는 새 작품 소식을 함께 보내 드려요. <a class="txt" href="#/privacy" data-to="p1">내용 보기</a></p>')
      + `<button type="button" class="pill pill-on" data-inqgo>${mkt ? '알림 받기' : '동의하고 알림 받기'}</button>` + tail;
  }
  function openInq(k) {
    inqKey = k; const l = $('inqLayer');
    l.querySelector('.inqcard').innerHTML = inqCard(); l.hidden = false;
    const f = l.querySelector('[data-inqgo], .pill'); if (f) f.focus({ preventScroll: true });
  }
  function closeInq() { if ($('inqLayer').hidden) return false; $('inqLayer').hidden = true; inqKey = null; const b = document.querySelector('#oneInfo [data-inq]'); if (b) b.focus({ preventScroll: true }); return true; }
  document.addEventListener('click', (e) => {
    const q = e.target.closest('[data-inq]');
    if (q) { track('inquire_purchase', { item_id: q.dataset.inq, ui_from: 'one_view', marketing_opt_in: store.get('attn.mkt', false) ? 'yes' : 'no' }); openInq(q.dataset.inq); return; }
    if (e.target.closest('[data-inqclose]') || e.target === $('inqLayer')) { closeInq(); return; }
    if (e.target.closest('[data-inqgo]') && inqKey) {
      if (!store.get('attn.mkt', false)) { store.set('attn.mkt', true); track('marketing_opt_in', { ui_from: 'purchase_inquiry' }); }
      const l = inqList(); if (!l.includes(inqKey)) store.set('attn.inq', [...l, inqKey]);
      if (CL) { CL.save({ mkt: true, inq: inqList() }); CL.log('notify', { item_id: inqKey }); }
      track('notify_signup', { item_id: inqKey, ui_from: 'one_view' });
      $('inqLayer').hidden = true; inqKey = null; if (oneK) drawOne();
      const d = document.querySelector('#oneInfo .pill.done'); if (d) d.focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && closeInq()) e.stopImmediatePropagation(); }, true);
  window.addEventListener('hashchange', () => { $('inqLayer').hidden = true; inqKey = null; });
  /* ---------- 동의 배너: 첫 방문 1회, 고른 값은 localStorage attn.consent, Google 동의 모드·Clarity에 바로 알림 ---------- */
  const adOn = () => Date.now() >= Date.parse('2026-12-30T00:00:00+09:00') || /[?&]test=1(&|$)/.test(location.search);
  function applyConsent(an, ad) {
    local.set('attn.consent', { an, ad, at: new Date().toISOString(), v: 1 });
    const A = an ? 'granted' : 'denied', D = ad && adOn() ? 'granted' : 'denied';
    gtag('consent', 'update', { analytics_storage: A, ad_storage: D, ad_user_data: D, ad_personalization: D });
    window.clarity('consentv2', { ad_Storage: D, analytics_Storage: A });
    if (!an) window.clarity('consent', false); // 사이트 개선 거부 시 Clarity 쿠키 삭제
    $('cBanner').hidden = true;
  }
  function openConsent(detail) {
    const c = local.get('attn.consent', null);
    $('cbAn').checked = !!(c && c.an); $('cbAd').checked = !!(c && c.ad);
    $('cbMain').hidden = !!detail; $('cbOpts').hidden = !detail; $('cBanner').hidden = false;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cb]'); if (!b) return;
    const a = b.dataset.cb;
    if (a === 'settings') openConsent(true);
    else if (a === 'open') { $('cbMain').hidden = true; $('cbOpts').hidden = false; }
    else if (a === 'back') { $('cbOpts').hidden = true; $('cbMain').hidden = false; }
    else if (a === 'allow') applyConsent(true, true);
    else if (a === 'deny') applyConsent(false, false);
    else if (a === 'save') applyConsent($('cbAn').checked, $('cbAd').checked);
  });
  if (!local.get('attn.consent', null) && FEAT('consent')) openConsent(false);
  /* ---------- 회원가입(체험용): 입력값은 서버로 보내지 않고 이 창(sessionStorage)에만 보관 ---------- */
  const ags = [...document.querySelectorAll('.ag')];
  $('agAll').onchange = (e) => ags.forEach((c) => { c.checked = e.target.checked; });
  ags.forEach((c) => { c.onchange = () => { $('agAll').checked = ags.every((x) => x.checked); }; });
  $('suForm').onsubmit = async (e) => {
    e.preventDefault();
    const em = $('suEmail').value.trim(), pw = $('suPw').value, err = (m) => { $('suErr').textContent = m; $('suErr').hidden = false; };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return err('이메일 주소를 다시 확인해 주세요.');
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return err('비밀번호는 영문과 숫자를 섞어 8자 이상으로 만들어 주세요.');
    if (pw !== $('suPw2').value) return err('비밀번호 확인이 일치하지 않아요.');
    if (ags.some((c) => c.dataset.req && !c.checked)) return err('[필수] 항목에 동의해야 가입할 수 있어요.');
    $('suErr').hidden = true;
    const mkt = $('agMkt').checked;
    if (CL) {
      $('suGo').disabled = true;
      try {
        const w = waitAuth();
        await CL.signUp(em, pw, { mkt, agreedAt: new Date().toISOString(), agree: { age14: true, privacy: true, mkt } });
        await w;
      } catch (x) { $('suGo').disabled = false; return err(CL.errText(x)); }
      $('suGo').disabled = false;
    }
    store.set('attn.email', em); store.set('attn.mkt', mkt);
    track('sign_up', { method: 'email', marketing_opt_in: $('agMkt').checked ? 'yes' : 'no' });
    $('suForm').reset();
    if (CL) { auth.on = true; afterLogin(); } else $('loginGo').click();
  };
  const leaveLogin = (e) => { e.preventDefault(); pendingKey = null; restoreY = loginY; location.hash = loginBack && loginBack !== '#/login' ? loginBack : '#/'; };
  $('loginBack').onclick = leaveLogin;
  document.querySelectorAll('[data-loginback]').forEach((a) => { a.onclick = leaveLogin; });
  $('logout').onclick = () => { if (CL) CL.signOut(); auth.on = false; store.set('attn.email', null); store.set('attn.mkt', false); persist(); syncEars(); syncNav(); location.hash = '#/'; toast('로그아웃했어요'); };
  /* ---------- Firebase 로그인·저장(사용자 테스트): 설정값이 있을 때만 켜짐 ---------- */
  let authDone = null;
  const waitAuth = () => new Promise((r) => { authDone = r; setTimeout(r, 8000); });
  if (CL) {
    $('loginForm').hidden = false; $('loginTrial').hidden = true; $('suNoteTrial').hidden = true; $('suNoteCloud').hidden = false;
    auth.on = false; saved.clear(); persist();
    CL.onAuth(async (u) => {
      if (u) {
        const d = (await CL.load().catch(() => null)) || {};
        saved.clear(); (d.saved || []).forEach((k) => saved.add(k));
        store.set('attn.email', u.email); store.set('attn.mkt', !!d.mkt); store.set('attn.inq', d.inq || []); store.set('attn.preset', d.presets || {});
        auth.on = true;
      } else {
        auth.on = false; saved.clear();
        store.set('attn.email', null); store.set('attn.mkt', false); store.set('attn.inq', []); store.set('attn.preset', {});
      }
      store.set('attn.login', auth.on); store.set('attn.saved', [...saved]);
      $('myName').textContent = u ? u.email.split('@')[0] : '체험 계정';
      syncEars(); syncNav(); if (oneK) drawOne();
      if (!u && /^#\/(my|attention|custom)/.test(location.hash)) route();
      if (authDone) { const r = authDone; authDone = null; r(); }
    });
    $('loginForm').onsubmit = async (e) => {
      e.preventDefault();
      const em = $('liEmail').value.trim(), pw = $('liPw').value, er = $('liErr');
      if (!em || !pw) { er.textContent = '이메일과 비밀번호를 입력해 주세요.'; er.hidden = false; return; }
      er.hidden = true; $('liGo').disabled = true;
      try { const w = waitAuth(); await CL.signIn(em, pw); await w; } catch (x) { er.textContent = CL.errText(x); er.hidden = false; $('liGo').disabled = false; return; }
      $('liGo').disabled = false; $('loginForm').reset();
      auth.on = true; afterLogin();
    };
  }
  /* ---------- 마이 어텐션: 보관함 · 액자 커스텀 · ON(전체 화면) ---------- */
  // 액자 커스텀: 액자·매트·매트 종이·벽 색을 각각 고름. 하나를 고르면 그 항목만 바뀜
  // 액자 폭·매트 여백은 작품 높이에 대한 비율(실제 액자처럼 작품이 커지면 함께 커짐). 매트 종이는 매트에만 적용(작품 이미지는 그대로)
  // 옵션 구성 근거(2026-12-22 리서치): 플로터·금박(캔버스 원화), 윈도 매트·플로트 마운트, 100% 코튼 뮤지엄 보드 색, 갤러리 벽 색
  const OPT = {
    frame: { label: '액자', list: [['none', '없음', 0, '', ''], ['oak', '오크 원목', 0.065, '#B88A5A', 'wood'], ['walnut', '월넛 원목', 0.065, '#5C3D2E', 'wood'], ['black', '블랙 원목', 0.055, '#26231F', 'wood'], ['white', '화이트 원목', 0.05, '#EDEBE6', 'paint'], ['leaf', '골드 리프', 0.09, '#B8974E', 'leaf'], ['alu', '실버 알루미늄', 0.025, '#A9ADB2', 'metal'], ['floater', '플로터 (캔버스용)', 0.035, '#B88A5A', 'wood']] },
    mat: { label: '매트', hint: '작품과 액자 사이 여백', list: [['none', '없음', 0], ['narrow', '좁게 (3cm)', 0.07], ['normal', '보통 (7cm)', 0.12], ['wide', '넓게 (12cm)', 0.18], ['float', '플로트 마운트', 0.12]] },
    mcolor: { label: '매트 색', hint: '코튼 뮤지엄 보드', list: [['museum', '뮤지엄 화이트', '#F7F7F3'], ['antique', '앤티크 화이트', '#F0EADC'], ['cream', '크림', '#ECE2C6'], ['black', '블랙', '#1F1F1F']] },
    paper: { label: '종이 질감', hint: '매트 종이', list: [['cotton', '코튼지'], ['hanji', '한지'], ['linen', '리넨 캔버스']] },
    wall: { label: '벽 색', list: [['gallery', '갤러리 화이트', '#F3F3F1'], ['warm', '웜 화이트', '#EFEBE3'], ['greige', '그레이지', '#D9D5CE'], ['charcoal', '차콜 그레이', '#3A3B3D'], ['bluegrey', '딥 블루그레이', '#3E4B57']] }
  };
  const KEYS = Object.keys(OPT), MAT_ONLY = ['mcolor', 'paper'];
  const DEF = { frame: 'none', mat: 'none', mcolor: 'museum', paper: 'cotton', wall: 'gallery' };
  const opt = (key, id) => OPT[key].list.find((o) => o[0] === id) || OPT[key].list[0];
  // 이전에 저장한 값 → 새 옵션 이름으로 옮김
  const RENAME = { frame: { blackmetal: 'black', silvermetal: 'alu', whitewood: 'white', gold: 'leaf' }, paper: { matte: 'cotton' }, wall: { white: 'gallery', ivory: 'warm', sage: 'greige', dark: 'charcoal' } };
  const OLD = { white: { frame: 'whitewood', mat: 'wide', wall: 'white' }, wood: { frame: 'oak', mat: 'normal' }, black: { frame: 'blackmetal', mat: 'wide', wall: 'greige' }, gold: { frame: 'gold', mat: 'normal', paper: 'linen', wall: 'dark' }, vintage: { frame: 'walnut', mat: 'narrow', paper: 'hanji' } };
  function cfgOf(k) {
    const v = store.get('attn.preset', {})[k];
    const c = { ...DEF, ...(v && typeof v === 'object' ? v : OLD[v] || {}) };
    KEYS.forEach((key) => { const rn = RENAME[key] && RENAME[key][c[key]]; if (rn) c[key] = rn; if (!OPT[key].list.some((o) => o[0] === c[key])) c[key] = DEF[key]; });
    return c;
  }
  const frameLabel = (c) => c.frame === 'none' ? '액자 없음' : opt('frame', c.frame)[1].replace(' (캔버스용)', '');
  const ratio = (ar) => { const [a, b] = String(ar || '4 / 5').split('/').map(Number); return a && b ? a / b : 0.8; };
  // 액자에 넣은 작품. h = 작품 높이 기준(CSS 길이), maxW = 작품 가로 한계, s = 액자·매트 배율
  // 액자: 네 변을 45도로 이어 붙이고(재질별 결·빛 방향 음영), 매트에 액자 그림자를 드리움
  function frameBox(fr, fw, inner, shadow) {
    if (!fw) return `<div class="frame" style="box-shadow:${shadow}">${inner}</div>`;
    return `<div class="frame framed" data-mat="${fr[4]}" style="--fw:${fw};--base:${fr[3]};box-shadow:${shadow}"><i class="fs t"></i><i class="fs r"></i><i class="fs b"></i><i class="fs l"></i>${inner}</div>`;
  }
  function picOf(w, artStyle) {
    return w.img ? `<img src="${esc(w.img)}" alt="${esc(w.title)}" style="${artStyle};object-fit:cover;display:block">`
      : `<div role="img" aria-label="${esc(w.title)}" style="${artStyle};background:${w.color}"></div>`;
  }
  // H·W = 액자까지 포함한 전체가 들어갈 높이·가로(CSS 길이). 액자·매트 비율만큼 작품을 줄여 전체가 넘치지 않게 함
  function scene(w, c, H, W, s) {
    const fr = opt('frame', c.frame), mt = opt('mat', c.mat), pp = opt('paper', c.paper), mc = opt('mcolor', c.mcolor);
    const gap = c.frame === 'floater' ? 0.03 : 0, side = fr[2] + mt[2] + gap; // 플로터: 캔버스와 액자 사이 띄움 틈
    const k = (1 + 2 * side).toFixed(3), h = `calc(${H} / ${k})`, maxW = `calc(${W} - ${H} * ${(2 * side).toFixed(3)} / ${k})`;
    const r = ratio(w.ar), artStyle = `width:min(calc(${h} * ${r.toFixed(3)}), ${maxW});aspect-ratio:${w.ar}`;
    const fw = fr[2] ? `calc(${h} * ${fr[2]})` : 0, pad = mt[2] ? `calc(${h} * ${mt[2]})` : 0;
    let inner = `<div class="mat${pad ? '' : ' nomat'}${c.mat === 'float' ? ' float' : ''}"${pad ? ` data-paper="${pp[0]}"` : ''} style="padding:${pad || 0};background-color:${pad ? mc[2] : 'transparent'}"><div class="surface">${picOf(w, artStyle)}</div></div>`;
    if (gap) inner = `<div class="gap" style="padding:calc(${h} * ${gap})">${inner}</div>`;
    const shadow = fw ? `0 ${Math.round(16 * s)}px ${Math.round(34 * s)}px rgba(0,0,0,.26), 0 2px 4px rgba(0,0,0,.18)` : '0 10px 24px rgba(0,0,0,.16)';
    return frameBox(fr, fw, inner, shadow);
  }
  const wallOf = (c) => opt('wall', c.wall)[2];
  const lum = (hex) => { const n = parseInt(String(hex).replace('#', ''), 16); if (!Number.isFinite(n)) return 1; return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; }; // 밝기 0~1, 체크 표시 반전용
  const savedList = () => [...saved].map((k) => ITEMS[k] && { k, ...ITEMS[k] }).filter(Boolean);
  function renderAttn() {
    const list = savedList();
    $('attnCount').textContent = list.length ? `작품 ${list.length}점` : '';
    $('attnEmpty').hidden = list.length > 0;
    $('attnCards').innerHTML = list.map((w) => {
      const c = cfgOf(w.k);
      return `<article class="acard"><div class="aprev" style="background:${wallOf(c)}">${scene(w, c, '236px', '210px', 0.6)}${earHtml(w.k, w.title)}</div>`
        + `<div class="ainfo"><div class="ahead"><div><p class="t">${esc(w.title)}</p><p class="p">${esc(w.artist)}</p></div><span class="pchip">${esc(frameLabel(c))}</span></div>`
        + `<div class="abtns"><a class="pill sm" href="#/custom?k=${encodeURIComponent(w.k)}">액자 커스텀</a><button type="button" class="pill sm" data-on="${esc(w.k)}">마이 어텐션 ON</button></div>`
        + `<button type="button" class="pill sm soon" disabled><b>프린트 주문하기</b><span>판매 오픈 후 제공</span></button></div></article>`;
    }).join('');
  }
  let curK = null;
  function openCustom() {
    const k = new URLSearchParams(location.hash.split('?')[1] || '').get('k');
    if (!k || !ITEMS[k] || !saved.has(k)) return false;
    curK = k; drawCustom(); return true;
  }
  function drawCustom() {
    const w = { k: curK, ...ITEMS[curK] }, c = cfgOf(curK), noMat = c.mat === 'none';
    $('cName').textContent = `${w.title} · ${w.artist}`;
    $('cStage').style.background = wallOf(c);
    $('cStage').innerHTML = scene(w, c, 'min(56vh, 520px)', 'min(52vw, 560px)', 1);
    // 위쪽 큰 버튼: 액자만 고름(벽 색·매트는 그대로)
    $('cPresets').innerHTML = OPT.frame.list.map((o) => `<button type="button" role="radio" aria-checked="${c.frame === o[0]}" aria-label="${esc(o[1])}" data-opt="frame" data-val="${o[0]}"><span class="sw" style="background:${wallOf(c)}"><i class="pck ${lum(wallOf(c)) > 0.5 ? 'pck-l' : 'pck-d'}" aria-hidden="true">✓</i>${frameBox(o, o[2] ? `calc(34px * ${Math.max(o[2], 0.06) * 1.4})` : 0, `<div class="mat nomat"><div class="surface">${picOf(w, 'width:26px;height:34px')}</div></div>`, '0 2px 5px rgba(0,0,0,.25)')}</span>${esc(o[1].replace(' (캔버스용)', ''))}</button>`).join('');
    $('cDetail').innerHTML = KEYS.filter((key) => key !== 'frame').map((key) => {
      const off = MAT_ONLY.includes(key) && noMat;
      return `<div class="drow${off ? ' off' : ''}" role="radiogroup" aria-label="${OPT[key].label}"><dt>${OPT[key].label}${OPT[key].hint ? `<small>${off ? '매트를 고르면 바꿀 수 있어요' : OPT[key].hint}</small>` : ''}</dt><dd>`
        + OPT[key].list.map((o) => `<button type="button" class="ochip" role="radio" aria-checked="${c[key] === o[0]}" data-opt="${key}" data-val="${o[0]}"${off ? ' disabled' : ''}>${o[2] && (key === 'wall' || key === 'mcolor') ? `<i style="background:${o[2]}"></i>` : ''}${esc(o[1])}</button>`).join('')
        + '</dd></div>';
    }).join('');
  }
  document.querySelector('.cpanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-opt]'); if (!b || b.disabled || !curK) return;
    const c = cfgOf(curK), key = b.dataset.opt; if (c[key] === b.dataset.val) return;
    c[key] = b.dataset.val;
    const all = store.get('attn.preset', {}) || {}; all[curK] = c; store.set('attn.preset', all);
    if (CL && auth.on) CL.save({ presets: all });
    track('frame_customize', { item_id: curK, preset: c.frame, ui_from: key });
    drawCustom();
  });
  $('cOn').onclick = () => { if (curK) showOn(curK); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-on]'); if (b) showOn(b.dataset.on); });
  // ON: 작품만 화면 가득. 화면을 누르거나 Esc를 누르면 돌아감. 안내 문구는 처음 3번만 3초 보여 줌(이 기기 기준)
  let onState = null, hintT = null;
  function showOn(k) {
    const w = { k, ...ITEMS[k] }, c = cfgOf(k), pid = c.frame, v = $('onView');
    v.style.background = wallOf(c);
    const fs = Math.min(1.5, Math.max(0.6, Math.min(innerWidth, innerHeight) / 600)); // 작은 화면은 액자·매트를 얇게
    $('onArt').innerHTML = scene(w, c, '86vh', '88vw', fs);
    v.hidden = false; v.focus({ preventScroll: true });
    document.body.classList.add('on-lock');
    const n = local.get('attn.onHint', 0);
    clearTimeout(hintT); $('onHint').hidden = n >= 3;
    if (n < 3) {
      local.set('attn.onHint', n + 1);
      $('onHint').textContent = matchMedia('(pointer: coarse)').matches ? '화면을 터치하면 돌아가요' : '화면을 클릭하면 돌아가요';
      hintT = setTimeout(() => { $('onHint').hidden = true; }, 3000);
    }
    onState = { k, preset: pid, t: Date.now() };
    // 브라우저 전체 화면 기능은 쓰지 않음(크롬이 화면 위에 사이트 주소 안내를 띄우기 때문). 창 안을 꽉 채우는 화면 덮개로 보여 줌
    const src = location.hash.startsWith('#/custom') ? 'custom' : oneK ? 'home' : 'my_attention';
    track('my_attention_on', { item_id: k, preset: pid, ui_from: src, display_mode: 'in_app', orientation: innerWidth >= innerHeight ? 'landscape' : 'portrait' });
  }
  function hideOn() {
    if (!onState) return;
    const s = onState; onState = null;
    $('onView').hidden = true; document.body.classList.remove('on-lock'); clearTimeout(hintT);
    track('my_attention_off', { item_id: s.k, preset: s.preset, duration_sec: Math.round((Date.now() - s.t) / 1000) });
  }
  $('onView').addEventListener('click', hideOn);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideOn(); });
  window.addEventListener('hashchange', hideOn);

  /* ---------- 홈 ---------- */
  // 테스트 작품: src/works.js(자동 생성). v… = 가상 작가 테스트 작품(AI 이미지, 판매하지 않음, 2026-12-29), m… = The Met 공개 소장품(CC0, 가격 없음)
  const WORKS = window.ATTN_WORKS || [];
  const WBY = Object.fromEntries(WORKS.map((w) => [w.id, w]));
  const toItem = (w, key) => ({ key, id: w.id, title: w.title, artist: w.artist, price: Number.isFinite(w.price) ? Number(w.price).toLocaleString('ko-KR') + '만 원' : '', medium: w.mat, size: w.size, year: w.year, ar: w.ar, color: w.color, hm: w.badge ? w.badge === 'human' : !w.ai, ai: w.badge ? w.badge === 'ai' : !!w.ai, note: w.note || '', sold: w.status === 'sold', img: w.img, src: w.src, cat: w.medium, bio: w.bio || '' });
  // 이번 주 큐레이터 선정 8점(c0은 컬렉터 배너, c2는 작가 배너 작품)
  const CUR_IDS = Array.isArray(SET.curated) ? SET.curated : ['m436528', 'm437680', 'm56915', 'm910524', 'm11120', 'm438551', 'm40445', 'm261941'];
  const QUIZ_IDS = Array.isArray(SET.quiz) ? SET.quiz : ['m436535', 'm39799', 'm42301', 'm11121', 'm437881', 'm283626', 'm50486', 'm438417', 'm436964'];
  const CUR = CUR_IDS.filter((id) => WBY[id]).map((id, i) => toItem(WBY[id], 'c' + i));
  CUR.forEach((w) => { ITEMS[w.key] = w; });
  const ALL = WORKS.filter((w) => w.home !== false && !CUR_IDS.includes(w.id) && !QUIZ_IDS.includes(w.id)).map((w, i) => toItem(w, 'a' + i));
  const ALL_MAX = FEAT('allScroll') ? ALL.length : Math.min(12, ALL.length), ALL_STEP = 8;
  ALL.forEach((w) => { ITEMS[w.key] = w; });

  // 히어로 캐러셀: 배너마다 대상 1명·버튼 1개. 자동으로 넘기지 않음(직접 넘김: 화살표·막대·밀기)
  // 관리자 페이지가 생기면 이 목록(노출 여부·순서·작품·문구·버튼)을 관리자 설정에서 불러옴
  const HERO_DEF = [
    { id: 'collector', show: true, who: '컬렉터님께', title: '내 취향,\n내가 아는 것보다\n더 깊이', desc: '마음이 가는 작품 3점만 골라 주세요. 그 안에 숨은 취향을 읽고, 내 공간에 어울릴 작품을 찾아 드려요.', btn: '작품 3점 고르고 내 취향 작품 찾기', to: 'taste', work: CUR_IDS[0] },
    { id: 'artist', show: true, who: '작가님께', title: '작업 이야기,\n말로는 되는데\n글로는 막막했다면', desc: '대화하듯 질문에 답하면, 작가님의 말 속 이야기를 더 깊이 끌어내 소개글로 완성해요. attention이 고객에게 소개할게요.', btn: '작가님이신가요? 작품 소개하기', to: 'artist', work: CUR_IDS[2] }
  ];
  const HERO = (Array.isArray(SET.hero) && SET.hero.length ? SET.hero : HERO_DEF)
    .filter((h) => h.show && (h.to !== 'artist' || FEAT('artistMenu')))
    .map((h, i) => {
      const key = 'h' + i;
      if (WBY[h.work]) ITEMS[key] = toItem(WBY[h.work], key);
      return { id: h.id || key, who: h.who || '', title: String(h.title || '').split('\n'), desc: h.desc || '', btn: h.btn || '보러 가기',
        href: h.to === 'artist' ? '#/artist' : h.to === 'cur' ? '#/' : '#/taste', to: h.to === 'cur' ? 'galCur' : undefined, work: ITEMS[key] ? key : 'c0' };
    });
  let heroI = 0;
  function drawHero() {
    const h = HERO[heroI], w = ITEMS[h.work] || CUR[0] || ALL[0];
    $('heroText').innerHTML = `<p class="eyebrow">${esc(h.who)}</p><h1>${h.title.map(esc).join('<br>')}</h1><p class="sub">${esc(h.desc)}</p>`
      + `<div class="row"><a class="pill pill-on" href="${h.href || '#/'}"${h.to ? ` data-to="${h.to}"` : ''} data-hero="${h.id}">${esc(h.btn)}</a></div>`;
    $('heroFig').innerHTML = `${art(w, 'img', `${w.title} · ${w.artist}`)}<figcaption class="hcap"><b>${esc(w.artist)}</b> · <span class="ti">${esc(w.title)}</span> · ${esc(w.medium)}</figcaption>`;
    $('heroBars').innerHTML = HERO.map((x, i) => `<button type="button" class="bar" aria-label="${i + 1}번째 배너 보기" aria-current="${i === heroI}" data-bar="${i}"></button>`).join('');
    $('heroCtl').hidden = HERO.length < 2;
  }
  const heroGo = (d) => { heroI = (heroI + d + HERO.length) % HERO.length; drawHero(); };
  $('heroPrev').onclick = () => heroGo(-1);
  $('heroNext').onclick = () => heroGo(1);
  $('heroBars').addEventListener('click', (e) => { const b = e.target.closest('[data-bar]'); if (b) { heroI = Number(b.dataset.bar); drawHero(); } });
  $('hero').addEventListener('click', (e) => { const a = e.target.closest('[data-hero]'); if (a) track('select_promotion', { ui_from: 'hero_' + a.dataset.hero }); });
  let tx = null;
  $('hero').addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  $('hero').addEventListener('touchend', (e) => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) heroGo(dx < 0 ? 1 : -1); });
  if (HERO.length) drawHero(); else $('hero').hidden = true;

  // 작품 목록(주목 모드): 같은 폭 칸·위쪽 정렬. 기본은 작품만 보임
  // 마우스를 0.25초 올리면 그 작품에 주목(옅은 붉은 라인·작가명·작품명), 나머지는 천천히 옅어짐. 칸 위치는 그대로. 클릭하면 한 점 보기(정보 전체)
  // 오른쪽 위 모서리에 올릴 때만 옅게 접힘 → 누르면 마이 어텐션에 담김(버건디). 터치 화면은 누르면 바로 한 점 보기
  const touchOnly = () => matchMedia('(hover: none)').matches;
  const labelHtml = (w) => `<p class="wa">${esc(w.artist)}</p><p class="wt">${esc(w.title)}</p>`;
  // 작품 칸(홈·취향 추천 공통): 같은 높이 상자(4:5) 가운데에 작품, 정보는 왼쪽 정렬
  // 정보 시작선은 작품 왼쪽 선보다 살짝 안쪽(8px). 세로로 좁은 작품은 작품 왼쪽 선 기준
  const BOX = 0.8;
  function boxHtml(w, i, src) {
    const r = ratio(w.ar), narrow = r < BOX, inset = narrow ? ((1 - r / BOX) / 2 * 100).toFixed(2) : '0';
    return { inset: `calc(${inset}% + 8px)`, html: `<div class="abox"><div class="cardw" style="aspect-ratio:${w.ar};${narrow ? 'height:100%' : 'width:100%'}"><button type="button" class="thumb" data-i="${i}" data-k="${esc(w.key)}" data-src="${src}" aria-label="${esc(w.title)} · ${esc(w.artist)} 크게 보기">${art(w, 'img')}</button>${earHtml(w.key, w.title)}</div></div>` };
  }
  function gallery(sec, getItems, mode) {
    const body = sec.querySelector('[data-body]');
    let focus = -1, timer = null;
    const grid = () => body.querySelector('.grid');
    function setFocus(i) {
      focus = i; const g = grid(); if (!g) return;
      g.classList.toggle('focusing', i >= 0);
      g.querySelectorAll('.it').forEach((el, n) => el.classList.toggle('on', n === i));
    }
    function draw() {
      body.innerHTML = '<div class="grid">' + getItems().map((w, i) => { const b = boxHtml(w, i, mode); return `<div class="it" data-i="${i}">${b.html}<div class="wl" aria-hidden="true" style="padding-left:${b.inset}">${labelHtml(w)}</div></div>`; }).join('') + '</div>';
      setFocus(focus < getItems().length ? focus : -1);
      if (mode === 'all') moreState();
    }
    body.addEventListener('mouseover', (e) => {
      if (touchOnly()) return;
      const it = e.target.closest('.it'); if (!it) return;
      const i = Number(it.dataset.i); clearTimeout(timer);
      if (i !== focus) timer = setTimeout(() => setFocus(i), focus >= 0 ? 0 : 250);
    });
    body.addEventListener('mouseleave', () => { clearTimeout(timer); setFocus(-1); });
    body.addEventListener('click', (e) => {
      const t = e.target.closest('.thumb'); if (!t) return;
      const i = Number(t.dataset.i); clearTimeout(timer);
      openOne(getItems()[i].key, mode);
    });
    document.addEventListener('click', (e) => { if (focus >= 0 && !body.contains(e.target) && !e.target.closest('#oneView, #toast, #onView')) setFocus(-1); });
    draw();
    return { draw, reset: () => { focus = -1; draw(); } };
  }

  // 한 점 보기: 벽에 건 것처럼 크게 + 작품 정보 전체. 담은 작품은 바로 마이 어텐션 ON·액자 커스텀
  let oneK = null, oneSrc = 'home';
  function drawOne() {
    const w = { k: oneK, ...ITEMS[oneK] }, c = cfgOf(oneK);
    $('oneStage').style.background = wallOf(c);
    $('oneStage').innerHTML = scene(w, c, innerWidth <= 900 ? 'min(38vh, 400px)' : 'min(58vh, 540px)', innerWidth <= 900 ? 'min(76vw, 460px)' : 'min(46vw, 520px)', 1);
    const surf = $('oneStage').querySelector('.surface');
    if (surf) { surf.classList.add('oneart'); surf.insertAdjacentHTML('beforeend', earHtml(oneK, w.title)); }
    drawOneInfo();
  }
  // 오른쪽 정보: 위쪽 버튼(담기 → ON·액자 → 구매 문의)은 늘 같은 자리. 아래로 내리면 작품 정보 · 구매 방법 · 작가 정보
  function drawOneInfo() {
    const w = { k: oneK, ...ITEMS[oneK] }, on = isOn(oneK), cur = oneK[0] === 'c', met = !!w.src;
    const done = auth.on && inqList().includes(oneK);
    const seen = new Set([w.id]);
    const same = Object.values(ITEMS).filter((x) => x.artist === w.artist && !seen.has(x.id) && seen.add(x.id));
    const row = (k, v) => (v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '');
    // 작가 기본 정보(관리자 페이지 '작가 정보'): 채운 칸만 보임. 작가 소개는 작품 소개글과 별도
    const ap = { ...(ARTISTS[w.artist] || {}) }; if (!ap.bio && w.bio) ap.bio = w.bio;
    const prof = [['학력', ap.edu], ['이력 · 전시', ap.show], ['수상', ap.award], ['소장', ap.own], ['작가 소개', ap.bio]].filter(([, v]) => v && String(v).trim());
    const priceTxt = w.sold ? '판매 완료' : met ? '판매하지 않는 작품' : w.price || '가격 문의';
    $('oneInfo').innerHTML = `<div class="bdgs">${cur ? '<span class="badge cur">큐레이터 선정</span>' : ''}${FEAT('madeBadge') && w.hm ? '<span class="badge mk">HUMAN MADE</span>' : ''}${FEAT('madeBadge') && w.ai ? '<span class="badge mk">AI MADE</span>' : ''}</div>`
      + `<p class="wa">${esc(w.artist)}</p><h2 class="wt" id="oneTitle">${esc(w.title)}</h2>`
      + `<p class="wm">${esc(w.medium)}${w.size ? ' · ' + esc(w.size) : ''}${w.year ? ' · ' + esc(w.year) : ''}</p>${w.sold ? '<p class="wp">판매 완료</p>' : w.price ? `<p class="wp">${esc(w.price)}</p>` : ''}`
      + '<div class="oacts">'
      + (FEAT('wish') ? `<button type="button" class="pill pill-ear" data-ear="${esc(oneK)}" data-name="${esc(w.title)}" aria-pressed="${on}">${on ? EAR_ON : EAR_OFF}</button>` : '')
      + (auth.on ? `<div class="orow"><button type="button" class="pill" data-on="${esc(oneK)}"${on ? '' : ' disabled'}>마이 어텐션 ON</button>`
        + (on ? `<a class="pill" href="#/custom?k=${encodeURIComponent(oneK)}">액자 커스텀</a>` : '<button type="button" class="pill" disabled>액자 커스텀</button>') + '</div>' : '')
      + (auth.on ? (done ? '<button type="button" class="pill done" disabled>✓ 알림 신청 완료</button><p class="okline">문의가 열리면 이메일로 바로 알려 드릴게요</p>'
        : `<button type="button" class="pill" data-inq="${esc(oneK)}">구매 문의하기</button>`) : '')
      + '</div>'
      + `<p class="ohint">${on ? '마이 어텐션 ON으로 내 화면에 작품을 띄우고, 액자 커스텀으로 액자를 바꿔 볼 수 있어요' : auth.on ? '담으면 마이 어텐션 ON과 액자 커스텀을 쓸 수 있어요 · 작품 오른쪽 위 귀퉁이를 눌러도 담겨요' : '작품 오른쪽 위 귀퉁이를 눌러도 담을 수 있어요'}</p>`
      + '<section class="osec" aria-labelledby="oiWork"><h3 id="oiWork">작품 정보</h3><dl class="odl">'
      + row('작가', w.artist) + row('작품명', w.title) + row('재료·기법', w.medium) + row('크기', w.size) + row('제작 연도', w.year) + row('가격', priceTxt)
      + '</dl></section>'
      + (met ? '' : '<section class="osec" aria-labelledby="oiBuy"><h3 id="oiBuy">구매 방법</h3><ol class="ohow"><li>\'구매 문의하기\'를 눌러 판매 알림을 신청해요</li><li>판매가 열리면 이메일로 알려 드려요</li><li>안내 메일에서 가격·배송 방법을 확인하고 구매해요</li></ol></section>')
      + `<section class="osec" aria-labelledby="oiArtist"><h3 id="oiArtist">작가 정보</h3>`
      + (prof.length ? `<dl class="odl">${prof.map(([k, v]) => `<dt>${k}</dt><dd class="opre">${esc(v)}</dd>`).join('')}</dl>` : '<p class="omt" style="margin-top:0">작가가 기본 정보(학력 · 이력·전시 · 수상 · 소장 · 작가 소개)를 등록하면 여기에 보여요.</p>')
      + (same.length ? `<p class="omt">이 작가의 다른 작품</p><div class="omore">${same.slice(0, 4).map((x) => `<button type="button" class="othumb" data-one="${esc(x.key)}" data-src="${esc(oneSrc)}" aria-label="${esc(x.title)} 크게 보기">${art(x, 'img')}<span>${esc(x.title)}</span></button>`).join('')}</div>` : '')
      + (met ? `<a class="osrcl" href="${esc(w.src)}" target="_blank" rel="noopener">The Met 소장품 정보 원문 보기 ↗</a>` : '')
      + '</section>'
      + (w.src && FEAT('metNote') ? '<p class="osrc">이미지·작품 정보: The Met 공개 소장품(CC0) · 취향 진단을 위한 작품</p>' : '')
      + (w.note && FEAT('aiNote') ? `<p class="osrc">${esc(w.note)}</p>` : '');
  }
  function openOne(k, src) {
    if (!ITEMS[k]) return;
    oneK = k; oneSrc = src; drawOne(); $('oneInfo').scrollTop = 0;
    $('oneView').hidden = false; document.body.classList.add('one-lock'); $('oneView').focus({ preventScroll: true });
    track('view_item', { item_id: k, ui_from: src === 'cur' ? 'home_curator' : src === 'all' ? 'home_all' : 'recommend' });
  }
  function closeOne() { if ($('oneView').hidden) return; $('oneView').hidden = true; oneK = null; document.body.classList.remove('one-lock'); }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-one]'); if (b) openOne(b.dataset.one, b.dataset.src); });
  document.addEventListener('click', (e) => { const t = e.target.closest('.rgrid .thumb'); if (t) openOne(t.dataset.k, 'recommend'); });
  $('oneClose').onclick = closeOne;
  $('oneView').addEventListener('click', (e) => { if (e.target === $('oneView')) closeOne(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !onState) closeOne(); });
  window.addEventListener('hashchange', closeOne);

  gallery($('galCur'), () => CUR, 'cur');
  // 모든 작품: 아래로 내리면 8점씩 이어서 불러옴(무한 스크롤). 정렬: 최신순 · 높은 가격순 · 낮은 가격순
  // 나중 순서(저장소 연결 후): 최신순 → 많이 본 순 → 마이 어텐션 많은 순 → 높은 가격순 → 낮은 가격순
  let allCount = 12, loading = false, sortBy = 'new';
  const more = $('allMore');
  // 가격이 없는 작품(The Met)은 가격 정렬에서 항상 뒤로
  const sortedAll = () => sortBy === 'new' ? ALL : [...ALL].sort((a, b) => (!a.price - !b.price) || (sortBy === 'high' ? won(b.price) - won(a.price) : won(a.price) - won(b.price)));
  function moreState() {
    more.innerHTML = allCount < ALL_MAX
      ? '<span class="dots" aria-hidden="true"><span></span><span></span><span></span></span><span class="hint" style="margin:0">아래로 내리면 작품이 계속 이어져요</span>'
      : '<span class="hint" style="margin:0">소개된 작품을 모두 둘러보셨어요. <a href="#/taste" style="text-decoration:underline">취향 진단으로 나에게 꼭 맞는 작품을 찾아보세요 →</a></span>';
  }
  const allGal = gallery($('galAll'), () => sortedAll().slice(0, allCount), 'all');
  // 가격이 있는 작품이 없으면(The Met 테스트 작품) 가격 정렬을 숨김
  if (!ALL.some((w) => w.price)) { const sw = $('allSort').closest('.sortw'); if (sw) sw.hidden = true; }
  $('allSort').onchange = (e) => { sortBy = e.target.value; allCount = 12; allGal.reset(); track('sort_select', { ui_from: sortBy }); };
  const io = new IntersectionObserver((ents) => {
    if (!ents[0].isIntersecting || loading || allCount >= ALL_MAX || $('v-home').hidden) return;
    loading = true;
    setTimeout(() => { allCount = Math.min(ALL_MAX, allCount + ALL_STEP); loading = false; allGal.draw(); io.unobserve(more); io.observe(more); }, 600);
  }, { rootMargin: '200px' });
  io.observe(more);

  /* ---------- 작가: 소개글 (한 번에 하나씩 + AI 꼬리 질문, 질문 흐름 설계 v1) ---------- */
  // 주제 6개의 첫 질문은 고정, 그 뒤는 작가의 답에서 표현 하나를 집어 AI가 꼬리 질문을 만듦(한 주제 최대 2번)
  // AI가 실패하거나 늦으면(9초) 미리 정해 둔 꼬리 질문(f)으로 이어감. 답변은 늘 화면에 보관(정책서 P-18)
  const BASE_QS = [
    { t: '시작한 장면', q: '이 작품을 시작하게 된 장면이 있다면, 그때 무엇이 보였나요?', f: '그 장면에서 가장 먼저 눈에 들어온 색은 무엇이었나요?' },
    { t: '재료와 기법', q: '이 재료와 기법을 고른 이유가 있나요?', f: '다른 재료로 했다면 무엇이 달라졌을까요?' },
    { t: '오래 붙잡은 부분', q: '작업하면서 가장 오래 붙잡고 있던 부분은 어디인가요?', f: '그 부분이 어떻게 바뀌었을 때 손을 멈췄나요?' },
    { t: '걸릴 공간', q: '이 작품이 어떤 공간에 걸리면 좋겠나요?', f: '그 공간의 빛은 어떤 빛이었으면 하나요?' },
    { t: '전하고 싶은 마음', q: '작품을 보는 사람이 무엇을 느끼면 좋겠나요?', f: '그 느낌을 처음 받았던 순간이 있었나요?' },
    { t: '한 문장', q: '이 작품을 한 문장으로 소개한다면 뭐라고 말하고 싶나요?', f: '그 문장에서 가장 중요한 단어 하나를 고른다면요?' }
  ];
  const EX = {
    work: ['골목의 체온', '캔버스에 유채', '90.9×72.7cm', '2026'],
    notes: '오래된 골목을 걸으며 남은 온기를 그리는 연작을 하고 있어요. 2025년 서울에서 첫 개인전을 열었어요.',
    a: ['퇴근길에 본 골목이요. 해가 지는데 벽 한쪽만 주황빛으로 물들어 있었어요.', '유화는 천천히 마르니까 색을 오래 섞고 겹칠 수 있어서 골라요. 따뜻한 주황과 회색을 여러 번 겹쳤어요.', '벽에 비친 빛의 경계요. 너무 선명하면 차갑고 흐리면 온기가 사라져서 열 번 넘게 고쳤어요.', '저녁에 조명을 낮춘 거실이요. 하루를 마치고 앉는 소파 맞은편 벽이면 좋겠어요.', '오늘도 수고했다는 위로 같은 마음이요. 지나온 하루가 따뜻하게 남아 있다는 느낌을 받았으면 해요.', '해 질 녘 골목 담벼락에 남은 하루의 온기를 그린 그림이에요.']
  };
  // 작품 이미지를 올리면 AI가 그림을 보고 같은 6개 주제의 질문을 다시 씀(2026-12-30). 실패·이미지 없음이면 기본 질문
  let QS = BASE_QS, qSource = 'base', artImg = { data: '', url: '' };
  const MAX_FOLLOW = 2, FOLLOW_WAIT = 9000; // 한 주제 꼬리 질문 수·AI 대기 한계(목표 가설, 검증 전)
  // 주제별 기록: a = 첫 답, turns = 꼬리 질문과 답
  let iv = { t: 0, depth: 0, cur: '', exMode: false, quotes: [], items: QS.map(() => ({ a: '', turns: [] })), done: false };
  const iItem = () => iv.items[iv.t];
  function iBars() { $('iBars').innerHTML = QS.map((_, i) => `<i class="${i < iv.t ? 'on' : i === iv.t ? 'now' : ''}"></i>`).join(''); }
  function iThread() {
    $('iThread').innerHTML = iv.items.slice(0, iv.t + 1).flatMap((x, i) => {
      const out = [];
      if (x.a) out.push([QS[i].q, x.a]);
      x.turns.forEach((tt) => out.push([tt.q, tt.a]));
      return out;
    }).map(([q, a]) => `<li><p class="tq">${esc(q)}</p><p class="ta">${esc(a)}</p></li>`).join('');
  }
  function ask(q, label, prev) {
    iv.cur = q; iBars(); iThread();
    $('iTheme').textContent = label;
    $('iPrev').hidden = !prev; if (prev) $('iPrev').innerHTML = prev;
    $('iQuestion').textContent = q;
    $('iAns').value = iv.depth === 0 && iv.exMode ? EX.a[iv.t] : '';
    $('iSkip').textContent = iv.depth === 0 ? '이 질문 넘기기' : '다음 주제로';
    $('iAsk').hidden = false; $('iThink').hidden = true; $('aErr').textContent = '';
    $('iAns').focus({ preventScroll: true });
    $('aChat').scrollIntoView({ block: 'start' });
  }
  const askBase = () => { iv.depth = 0; ask(QS[iv.t].q, QS[iv.t].t); };
  function nextTheme() {
    iv.t++; iv.depth = 0;
    if (iv.t >= QS.length) finishInterview(); else askBase();
  }
  // 작가가 쓴 표현을 밑줄로 보여 주는 앞 답 미리보기
  function quoteHtml(text, quote) {
    const t = esc(text.length > 90 ? '…' + text.slice(-88) : text);
    if (!quote) return t;
    const qq = esc(quote);
    return t.includes(qq) ? t.replace(qq, `<mark>${qq}</mark>`) : t;
  }
  async function followUp() {
    const x = iItem(), last = x.turns.length ? x.turns[x.turns.length - 1].a : x.a;
    const turns = [{ q: QS[iv.t].q, a: x.a }, ...x.turns].filter((tt) => tt.a);
    $('iAsk').hidden = true; $('iThink').hidden = false;
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), FOLLOW_WAIT);
    try {
      const r = await post('/api/followup', { theme: QS[iv.t].t, turns, depth: iv.depth, simulate: simOn('aSim') ? 'fail' : undefined }, ctrl.signal);
      if (!r.need) { nextTheme(); return; }
      if (r.quote) iv.quotes.push(r.quote);
      iv.depth++;
      track('followup_view', { feature: 'draft', user_type: 'artist', result_source: 'ai', item_count: iv.depth, is_test: simOn('aSim') });
      ask(r.question, `${QS[iv.t].t} · 조금 더 깊이`, quoteHtml(last, r.quote));
    } catch {
      // 대체: 첫 꼬리 질문만 고정 문구로, 두 번째부터는 다음 주제로
      if (iv.depth === 0) {
        iv.depth++;
        track('followup_view', { feature: 'draft', user_type: 'artist', result_source: 'fallback', item_count: iv.depth, is_test: simOn('aSim') });
        ask(QS[iv.t].f, `${QS[iv.t].t} · 조금 더 깊이`, quoteHtml(last));
      } else nextTheme();
    } finally { clearTimeout(timer); }
  }
  function sendAnswer() {
    const v = $('iAns').value.trim();
    if (!v) { $('aErr').textContent = '한 줄이라도 적어 주세요. 넘기려면 [' + $('iSkip').textContent + ']를 눌러 주세요.'; return; }
    const x = iItem();
    if (iv.depth === 0) x.a = v; else x.turns.push({ q: iv.cur, a: v });
    iThread();
    if (iv.depth >= MAX_FOLLOW || !FEAT('followup')) nextTheme(); else followUp(); // 꼬리 질문을 끄면 기본 질문만
  }
  // 작품 이미지: 긴 변 1280px JPEG로 줄여서 보냄(업로드 크기·AI 처리 시간 줄이기)
  function shrink(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85));
      };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error('img')); };
      im.src = url;
    });
  }
  $('wImgReq').hidden = !FEAT('artImgSkip');
  $('wDrop').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('wImg').click(); } });
  $('wImg').onchange = async () => {
    const f = $('wImg').files[0]; if (!f) return;
    $('aErr').textContent = '';
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { $('aErr').textContent = 'JPG·PNG·WEBP 이미지만 올릴 수 있어요.'; return; }
    try {
      artImg = { data: await shrink(f), url: '' }; qSource = 'base'; QS = BASE_QS;
      $('wPrev').src = artImg.data; $('wPrev').hidden = false; $('wDropTx').hidden = true; $('wDrop').classList.add('has');
      $('wImgHint').textContent = '이미지를 바꾸려면 사진을 다시 눌러 주세요.';
    } catch { $('aErr').textContent = '이미지를 읽지 못했어요. 다른 사진으로 해 주세요.'; }
  };
  // 그림을 보고 질문 만들기 + 이미지 저장(로그인한 경우). 최대 16초 기다리고 안 되면 기본 질문
  async function imageQuestions() {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 16000);
    const started = Date.now();
    try {
      const tk = CL && CL.token ? await CL.token().catch(() => null) : null;
      const res = await fetch('/api/artwork', { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', ...(tk ? { authorization: 'Bearer ' + tk } : {}) },
        body: JSON.stringify({ image: artImg.data, work: { title: $('wTitle').value, medium: $('wMedium').value, size: $('wSize').value, year: $('wYear').value } }) });
      const r = await res.json().catch(() => ({}));
      if (r.img) artImg.url = r.img;
      if (res.ok && r.source === 'image' && Array.isArray(r.questions) && r.questions.length === BASE_QS.length) { QS = r.questions; qSource = 'image'; }
    } catch { /* 기본 질문으로 진행 */ } finally { clearTimeout(timer); }
    track('ai_feature_view', { feature: 'draft_image_q', user_type: 'artist', result_source: qSource === 'image' ? 'ai' : 'fallback', latency_ms: Date.now() - started, is_test: simOn('aSim') });
  }
  async function startInterview() {
    $('aErr').textContent = '';
    if (!$('wTitle').value.trim()) { $('aErr').textContent = '작품명을 입력해 주세요.'; $('wTitle').focus(); return; }
    if (!artImg.data && !iv.exMode && !FEAT('artImgSkip') && !iv.done) { $('aErr').textContent = '작품 이미지를 올려 주세요. 그림을 보고 질문을 드려요.'; $('wDrop').scrollIntoView({ block: 'center' }); return; }
    if (iv.done) { $('aStart').hidden = true; $('aWrap').hidden = true; $('aChat').hidden = false; iv.done = false; iv.t = QS.length - 1; iv.depth = 1; ask('빠뜨린 이야기가 있다면 더 들려주세요.', '더 들려주고 싶은 이야기'); return; }
    if (artImg.data && !iv.exMode && qSource !== 'image') {
      $('iStart').disabled = true; const label = $('iStart').textContent; $('iStart').textContent = '그림을 살펴보고 질문을 준비하고 있어요…';
      await imageQuestions();
      $('iStart').disabled = false; $('iStart').textContent = label;
    }
    if (iv.exMode) { QS = BASE_QS; qSource = 'base'; }
    $('aStart').hidden = true; $('aWrap').hidden = true; $('aChat').hidden = false;
    iv.t = 0; askBase();
  }
  function finishInterview() {
    iv.done = true; iv.t = QS.length;
    $('aChat').hidden = true; $('aWrap').hidden = false;
    const answered = iv.items.filter((x) => x.a || x.turns.length).length;
    const words = [...new Set(iv.quotes)].slice(0, 10);
    $('iWords').innerHTML = (words.length >= 3 ? words : QS.filter((_, i) => iv.items[i].a || iv.items[i].turns.length).map((x) => x.t)).map((w) => `<span>${esc(w)}</span>`).join('');
    renderEdit();
    track('interview_complete', { feature: 'draft', user_type: 'artist', input_count: answered, item_count: iv.items.reduce((n, x) => n + x.turns.length, 0), is_test: simOn('aSim') });
    $('aWrite').scrollIntoView({ block: 'start' });
  }
  // 마무리 화면: 모든 답을 다시 보고 고칠 수 있음
  function renderEdit() {
    $('iEditList').innerHTML = iv.items.map((x, i) => {
      const rows = [];
      rows.push(`<label class="f">${esc(QS[i].q)}<textarea class="in" rows="2" data-ie="${i}">${esc(x.a)}</textarea></label>`);
      x.turns.forEach((tt, k) => rows.push(`<label class="f">${esc(tt.q)}<textarea class="in" rows="2" data-ie="${i}" data-k="${k}">${esc(tt.a)}</textarea></label>`));
      return rows.join('');
    }).join('');
  }
  $('iEditList').addEventListener('input', (e) => {
    const ta = e.target.closest('[data-ie]'); if (!ta) return;
    const x = iv.items[Number(ta.dataset.ie)];
    if (ta.dataset.k === undefined) x.a = ta.value; else x.turns[Number(ta.dataset.k)].a = ta.value;
  });
  $('iStart').onclick = startInterview;
  $('iMore').onclick = startInterview;
  $('iSend').onclick = sendAnswer;
  $('iAns').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sendAnswer(); });
  $('iSkip').onclick = () => {
    track('question_skip', { feature: 'draft', user_type: 'artist', ui_from: iv.depth === 0 ? 'base' : 'followup' });
    if (iv.done || iv.t >= QS.length - 1 && iv.depth > 0 && iv.cur.startsWith('빠뜨린')) { finishInterview(); return; }
    nextTheme();
  };
  $('aEx').onclick = () => {
    ['wTitle', 'wMedium', 'wSize', 'wYear'].forEach((id, k) => { $(id).value = EX.work[k]; });
    $('wNotes').value = EX.notes; iv.exMode = true;
    toast('예시 작품으로 채웠어요. [이야기 시작하기]를 눌러 보세요');
  };

  const aShow = (id) => { ['aWrite', 'aLoad', 'aResult', 'aFail'].forEach((x) => { $(x).hidden = x !== id; }); showDisc(id === 'aResult' ? 'artist' : null); window.scrollTo(0, 0); };
  let draft = null, kind = 'short', editing = false, aCtrl = null;
  const payload = () => ({
    work: { title: $('wTitle').value, medium: $('wMedium').value, size: $('wSize').value, year: $('wYear').value, img: artImg.url, qSource },
    notes: $('wNotes').value,
    artist: Object.fromEntries([['edu', 'pEdu'], ['show', 'pShow'], ['award', 'pAward'], ['own', 'pOwn'], ['bio', 'pBio']].map(([k, id]) => [k, ($(id) && $(id).value.trim()) || ''])), // 작가 기본 정보(작품 소개글과 별도)
    answers: QS.map((x, i) => ({ q: x.q, a: iv.items[i].a, followQ: iv.items[i].turns.map((tt) => tt.q).join(' / '), followA: iv.items[i].turns.map((tt) => tt.a).join(' / ') }))
  });

  // [발표용] 오류 체험 토글: AI를 부르지 않고 실패 화면을 보여 줌. 실제 출시 배포 전 이 블록과 index.html의 토글을 삭제
  const simOn = (id) => !!$(id) && $(id).getAttribute('aria-pressed') === 'true';
  const simOff = (id) => { if ($(id)) $(id).setAttribute('aria-pressed', 'false'); };
  ['aSim', 'cSim'].forEach((id) => { if (!$(id)) return; $(id).onclick = () => { const on = !simOn(id); $(id).setAttribute('aria-pressed', String(on)); toast(on ? '오류 체험을 켰어요. AI가 실패했을 때 화면을 보여 드려요' : '오류 체험을 껐어요'); }; });

  async function makeDraft(trigger = 'submit') {
    $('aErr').textContent = '';
    const p = payload();
    if (!p.work.title.trim()) { $('aErr').textContent = '작품명을 입력해 주세요.'; return; }
    if (!p.answers.some((x) => x.a.trim() || x.followA.trim())) { $('aErr').textContent = '질문에 하나 이상 답해 주세요. [더 이야기하기]로 이어서 답할 수 있어요.'; return; }
    const isTest = simOn('aSim');
    if (trigger === 'regenerate') track('prompt_regenerate', { feature: 'draft', user_type: 'artist', is_test: isTest });
    else track('prompt_submit', { feature: 'draft', user_type: 'artist', input_count: p.answers.filter((x) => x.a.trim() || x.followA.trim()).length, is_test: isTest });
    const t0 = Date.now();
    $('aGo').disabled = true; aShow('aLoad');
    const stop = runSteps('aSteps', ['답변을 확인하고 있어요', 'AI가 작가님의 말로 초안을 엮고 있어요', '짧은 글·긴 글로 정리하고 있어요']);
    $('aCancel').hidden = true; const tc = setTimeout(() => { $('aCancel').hidden = false; }, 2000);
    aCtrl = new AbortController();
    try {
      const [d] = await Promise.all([post('/api/draft', { ...p, simulate: simOn('aSim') ? 'fail' : undefined }, aCtrl.signal), wait(MIN_WAIT)]);
      stop(); draft = d; draft.edited = { short: d.short, long: d.long }; kind = d.fallback ? 'long' : 'short'; editing = false;
      draft.source = d.fallback ? 'fallback' : 'ai'; draft.test = isTest;
      track('response_complete', { feature: 'draft', user_type: 'artist', result_source: draft.source, latency_ms: Date.now() - t0, is_test: isTest });
      if (CL) CL.log('interview', { work: p.work, answers: p.answers, short: d.short || '', long: d.long || '', result_source: draft.source });
      d.fallback ? renderFail(d) : renderDraft();
    } catch (e) {
      stop();
      track('response_error', { feature: 'draft', user_type: 'artist', error_type: e.name === 'AbortError' ? 'cancel' : e.code === 'too_many' ? 'rate_limit' : 'server', is_test: isTest });
      if (e.name === 'AbortError') { aShow('aWrite'); return; }
      draft = null; renderFail(null, e);
    } finally { clearTimeout(tc); $('aGo').disabled = false; }
  }
  function highlight(text, words) {
    let html = esc(text);
    [...words].sort((a, b) => b.length - a.length).forEach((w) => {
      if (!w) return;
      const re = new RegExp(esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      html = html.replace(re, (m) => `<mark>${m}</mark>`);
    });
    return html;
  }
  function renderDraft() {
    aShow('aResult');
    const d = draft, m = d.meta || {};
    $('aBadge').textContent = '답변 반영도 ' + (d.badge || '보통');
    $('aPoints').innerHTML = (d.points || []).map((x) => `<li>${esc(x)}</li>`).join('');
    $('aPointsBox').hidden = !(d.points || []).length;
    document.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.kind === kind)));
    const text = d.edited[kind] || '';
    $('draftView').className = kind === 'short' ? 'short' : 'long';
    $('draftView').innerHTML = highlight(text, d.used_words || []);
    $('draftEdit').value = text; $('draftEdit').rows = kind === 'short' ? 2 : 12;
    $('viewBox').hidden = editing; $('draftEdit').hidden = !editing;
    $('aEdit').textContent = editing ? '고친 내용 저장하기' : '직접 고치기';
    $('countLine').textContent = `${len(text)}자` + (kind === 'short' ? ' · 피드 카드에 보여요' : ' · 작품 상세에 보여요');
    $('legend').hidden = !(d.used_words || []).length;
    $('aBrief').hidden = !d.brief;
    $('aMeta').innerHTML = metaHtml(m, [
      ['답변 분량', `${m.amount ?? '-'}자 → ${m.brief ? '짧게 쓰기' : '기본'} (목표 ${esc(m.target || '-')})`],
      ['자동 재생성', m.regenerated ? `1회(${esc(m.regenerated)})` : '없음'],
      ['근거 없어 뺀 문장', (m.unsupported || []).length ? m.unsupported.map(esc).join('<br>') : '없음'],
      ['작가 글의 이력', (m.facts || []).length ? esc(m.facts.join(' / ')) + ((m.appended || []).length ? ' · 그대로 덧붙임' : ' · 반영됨') : '없음']
    ]);
  }
  function renderFail(d, e) {
    aShow('aFail');
    $('aFailMsg').textContent = e && e.code === 'too_many' ? '잠시 동안 요청이 많았어요. 1~2분 뒤 다시 시도해 주세요. 작성한 답변은 그대로 있어요.'
      : d && d.simulated ? '오류 체험 중이에요. 실제로 AI 연결이 불안정하면 이렇게 안내하고, 작성한 답변은 그대로 저장해요.'
      : '연결이 잠시 불안정해요. 작성한 답변은 그대로 저장되어 있어요.';
    const pile = payload().answers.filter((x) => x.a.trim()).map((x) => [x.a, x.followA].filter(Boolean).join(' '));
    $('aPile').innerHTML = pile.map((x) => `<li>${esc(x)}</li>`).join('');
    $('aFailMeta').innerHTML = d ? metaHtml(d.meta, [['결과', '대체 처리(답변 모음)']]) : '';
  }
  document.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { if (editing) draft.edited[kind] = $('draftEdit').value; kind = b.dataset.kind; renderDraft(); }));
  // 직접 고친 내용 저장: 바뀐 내용이 있을 때만 response_edit 기록
  function saveEdit() {
    const v = $('draftEdit').value, changed = v !== draft.edited[kind];
    draft.edited[kind] = v;
    if (changed) track('response_edit', { feature: 'draft', user_type: 'artist', text_type: kind, result_source: draft.source, is_test: draft.test });
  }
  const wasEdited = () => draft.edited.short !== (draft.short || '') || draft.edited.long !== (draft.long || '');
  const trackUse = (use) => track('ai_result_use', { feature: 'draft', user_type: 'artist', use_type: use, result_source: draft.source, was_edited: wasEdited(), is_test: draft.test });
  $('aEdit').onclick = () => { if (editing) { saveEdit(); toast('고친 내용을 저장했어요'); } editing = !editing; renderDraft(); if (editing) $('draftEdit').focus(); };
  $('aCopy').onclick = async () => {
    const text = editing ? $('draftEdit').value : draft.edited[kind];
    try { await navigator.clipboard.writeText(text); toast('소개글을 복사했어요'); trackUse('copy'); }
    catch {
      // 클립보드 권한이 없는 브라우저용 대체 복사
      const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove();
      toast(ok ? '소개글을 복사했어요' : '복사하지 못했어요. 글을 길게 눌러 복사해 주세요');
      if (ok) trackUse('copy');
    }
  };
  $('aSubmit').onclick = () => { if (editing) { saveEdit(); editing = false; renderDraft(); } trackUse('submit'); toast('게시 요청을 보냈어요 · MVP라 실제로 저장되지는 않아요'); };
  $('aSelf').onclick = () => { draft = { short: '', long: [...$('aPile').querySelectorAll('li')].map((li) => li.textContent).join('\n\n'), used_words: [], points: [], badge: '직접 작성', meta: null, source: 'fallback', test: draft ? draft.test : false }; draft.edited = { short: '', long: draft.long }; kind = 'long'; editing = true; renderDraft(); $('aMeta').innerHTML = ''; };
  $('aAsk').onclick = () => toast('큐레이터 작성 요청을 보냈어요 · MVP라 실제로 저장되지는 않아요');
  $('aGo').onclick = () => makeDraft(); $('aRegen').onclick = () => makeDraft('regenerate'); $('aRetry').onclick = () => { simOff('aSim'); makeDraft(); };
  $('aCancel').onclick = () => aCtrl && aCtrl.abort();
  document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { editing = false; aShow('aWrite'); if (iv.done) { renderEdit(); $('iEditList').closest('details').open = true; } }));

  /* ---------- 고객: 취향 추천 ---------- */
  let QUIZ = [], BUDGETS = [], OWNED = [], owned = [], picked = [], sel = { mats: [], budgets: [], places: [] }, cCtrl = null;
  const GROUPS = [['mats', '재료별', ['유화', '아크릴', '수채', '사진', '한국화', '도자', '판화', '프린트']], ['budgets', '예산별', null], ['places', '장소별', ['거실', '침실', '서재·작업실', '사무실']]];
  const cShow = (id) => { ['cQuiz', 'cLoad', 'cResult', 'cErrBox'].forEach((x) => { $(x).hidden = x !== id; }); showDisc(id === 'cResult' ? 'taste' : null); window.scrollTo(0, 0); };
  function renderQuiz() {
    $('quiz').innerHTML = QUIZ.map((w) => { const k = picked.indexOf(w.id); return `<button type="button" data-w="${w.id}" aria-pressed="${k >= 0}" aria-label="${esc((w.artist || '') + ' ' + (w.title || '') + ' ' + w.medium + ' ' + w.subject + ' ' + w.tone)}">${art(w, 'sw')}<span class="n">${k + 1}</span><span class="qi"><span class="qa">${esc(w.artist || '')}</span><span class="qt">${esc(w.title || '')}</span><span class="tg">${esc(w.mat || w.medium)}${w.year ? ' · ' + esc(w.year) : ''}</span><span class="tg">${esc(w.medium)} · ${esc(w.subject)} · ${esc(w.tone)}</span></span></button>`; }).join('');
    const left = Math.max(0, 3 - picked.length);
    $('cGo').disabled = left > 0;
    $('cCount').textContent = left ? `${left}점을 더 골라 주세요` : `${picked.length}점 골랐어요`;
  }
  $('quiz').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (!b) return; const id = b.dataset.w; picked = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]; renderQuiz(); });
  function renderGroups() {
    $('groups').innerHTML = GROUPS.filter(([k]) => (k !== 'budgets' || BUDGETS.length) && FEAT(k === 'budgets' ? 'budget' : k)).map(([k, name, opts]) => `<p class="hint" style="margin-top:14px;color:var(--ink);font-weight:500">${name}</p><div class="opts">${(opts || BUDGETS).map((o) => `<button type="button" class="chip" data-g="${k}" data-o="${esc(o)}" aria-pressed="${sel[k].includes(o)}">${esc(o)}</button>`).join('')}</div>`).join('');
  }
  $('groups').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; const k = b.dataset.g, o = b.dataset.o; sel[k] = sel[k].includes(o) ? sel[k].filter((x) => x !== o) : [...sel[k], o]; renderGroups(); });
  if (!FEAT('owned')) { const ob = $('ownedBox'); [ob, ob.previousElementSibling, ob.previousElementSibling && ob.previousElementSibling.previousElementSibling].forEach((el) => { if (el) el.hidden = true; }); }
  function renderOwned() {
    $('ownedBox').innerHTML = OWNED.map((o) => `<button type="button" class="chip" data-own="${o.id}" aria-pressed="${owned.includes(o.id)}">${esc(o.title)}<span class="tag">${esc(o.source)} · ${esc(o.medium)}</span></button>`).join('');
  }
  $('ownedBox').addEventListener('click', (e) => { const b = e.target.closest('[data-own]'); if (!b) return; const id = b.dataset.own; owned = owned.includes(id) ? owned.filter((x) => x !== id) : [...owned, id]; renderOwned(); });
  $('cEx').onclick = () => { picked = ['q1', 'q3', 'q8']; sel = { mats: ['유화'], budgets: BUDGETS.includes('150만~300만 원') ? ['150만~300만 원'] : [], places: ['거실'] }; owned = ['m335190']; renderQuiz(); renderGroups(); renderOwned(); toast('예시 선택을 채웠어요'); };
  fetch('/api/catalog').then((r) => r.json()).then((d) => { QUIZ = d.quiz; BUDGETS = d.budgets; OWNED = d.owned || []; renderQuiz(); renderGroups(); renderOwned(); })
    .catch(() => { $('cErr').textContent = '작품 목록을 불러오지 못했어요. 새로고침해 주세요.'; });

  // 추천 카드: 홈과 같은 작품 칸 + 정보는 늘 보임(큐레이터 선정 · 작가 · 작품명 · 재료·가격 · 추천 이유). 누르면 한 점 보기
  const cardHtml = (c, pre) => {
    const k = pre + c.id, full = WBY[c.id], w = full ? toItem(full, k) : { key: k, title: c.title, artist: c.artist, price: Number.isFinite(c.price) ? Number(c.price).toLocaleString('ko-KR') + '만 원' : '', medium: c.medium, size: c.size || '', hm: c.hm, ai: c.ai, ar: c.ar, color: c.color, img: c.img };
    ITEMS[k] = w;
    const b = boxHtml(w, 0, 'recommend');
    return `<div class="it">${b.html}<div class="wl show" style="padding-left:${b.inset}"><div class="bdgs"><span class="badge cur">큐레이터 선정</span>${FEAT('madeBadge') && w.ai ? '<span class="badge mk">AI MADE</span>' : ''}${FEAT('madeBadge') && w.hm && full ? '<span class="badge mk">HUMAN MADE</span>' : ''}</div><p class="wa">${esc(w.artist)}</p><p class="wt">${esc(w.title)}</p><p class="wm">${esc(w.medium)}</p>${w.price ? `<p class="wp">${esc(w.price)}</p>` : ''}<p class="wr">${esc(c.reason)}</p></div></div>`;
  };
  async function recommend(force, trigger = 'submit') {
    $('cErr').textContent = '';
    const isTest = force !== 'real' && simOn('cSim');
    if (trigger === 'regenerate') track('prompt_regenerate', { feature: 'recommend', user_type: 'customer', is_test: isTest });
    else track('prompt_submit', { feature: 'recommend', user_type: 'customer', input_count: picked.length, is_test: isTest });
    const t0 = Date.now();
    $('cGo').disabled = true; cShow('cLoad');
    const stop = runSteps('cSteps', ['고르신 작품을 확인하고 있어요', '비슷한 결의 작품을 찾고 있어요', '추천 이유를 정리하고 있어요']);
    $('cCancel').hidden = true; const tc = setTimeout(() => { $('cCancel').hidden = false; }, 2000);
    cCtrl = new AbortController();
    try {
      const [d] = await Promise.all([post('/api/recommend', { picked, owned, ...sel, simulate: force !== 'real' && simOn('cSim') ? 'fail' : undefined }, cCtrl.signal), wait(MIN_WAIT)]);
      stop();
      const items = d.items || [], alt = d.alt && (d.alt.items || []).length ? d.alt : null;
      track('response_complete', { feature: 'recommend', user_type: 'customer', result_source: d.fallback ? 'fallback' : 'ai', latency_ms: Date.now() - t0, item_count: items.length + (alt ? alt.items.length : 0), is_test: isTest });
      if (CL) CL.log('taste', { picked: [...picked], owned: [...owned], sel, items: items.map((x) => x.id || x.key || x.title || ''), summary: d.summary || '', result_source: d.fallback ? 'fallback' : 'ai' });
      cShow('cResult');
      $('cBadge').textContent = d.badge || '추천 결과';
      $('cSummary').textContent = d.empty ? '조건을 조금 넓혀 볼까요?' : (d.summary || '고르신 작품의 공통점을 찾았어요');
      $('cPoints').innerHTML = (d.summary3 || []).map((x) => `<li>${esc(x)}</li>`).join('');
      $('cFb').hidden = !d.fallback;
      $('cEmpty').hidden = items.length > 0;
      $('cards').innerHTML = items.map((c) => cardHtml(c, 'r')).join('');
      $('cAlt').hidden = !alt;
      $('cAltTitle').textContent = alt ? (alt.kind === 'weekly' ? '이번 주 큐레이터가 고른 작품이에요' : '예산을 조금 넓히면 이런 작품도 있어요') : '';
      $('altCards').innerHTML = alt ? alt.items.map((c) => cardHtml(c, 'r')).join('') : '';
      const m = d.meta || {};
      $('cMeta').innerHTML = metaHtml(m, [
        ['결과', (d.fallback ? '대체 처리(고정 문구) · ' : '') + `추천 ${items.length}점` + (alt ? ` + ${alt.kind === 'weekly' ? '이번 주 선정' : '예산 넓힘'} ${alt.items.length}점` : '')],
        ['겹친 속성', esc([...items, ...(alt ? alt.items : [])].map((c) => `${c.title}: ${c.overlaps.join(', ')}`).join(' / ') || '-')],
        ['소장품 언급 허용', esc(m.ownedQuota || '-')], ['제외한 판매 완료', esc((m.excludedSold || []).join(', ') || '-')], ['제외한 소장품', esc((m.excludedOwned || []).join(', ') || '-')]
      ]);
    } catch (e) {
      stop();
      track('response_error', { feature: 'recommend', user_type: 'customer', error_type: e.name === 'AbortError' ? 'cancel' : e.code === 'too_many' ? 'rate_limit' : 'server', is_test: isTest });
      if (e.name === 'AbortError') { cShow('cQuiz'); return; }
      cShow('cErrBox');
    } finally { clearTimeout(tc); renderQuiz(); }
  }
  $('cGo').onclick = () => recommend(); $('cAgain').onclick = () => recommend(undefined, 'regenerate'); $('cRetry').onclick = () => recommend();
  $('cRetry2').onclick = () => { simOff('cSim'); recommend('real'); };
  $('cCancel').onclick = () => cCtrl && cCtrl.abort();
  document.querySelectorAll('[data-requiz]').forEach((b) => b.addEventListener('click', () => cShow('cQuiz')));

  syncNav();
  route();
})();
