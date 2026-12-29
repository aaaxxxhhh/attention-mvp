// 사이트 시작(2026-12-29): 관리자 페이지에서 저장한 작품·설정(/api/site)을 받아 넣은 뒤 app.js 실행
// 2.5초 안에 못 받으면 기본 작품 목록(works.js)과 기본 설정으로 바로 시작
(function () {
  let started = false;
  const start = () => {
    if (started) return; started = true;
    const s = document.createElement('script'); s.src = '/app.js'; document.body.appendChild(s);
  };
  const timer = setTimeout(start, 2500);
  fetch('/api/site').then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (started || !d) return;
    if (Array.isArray(d.works) && d.works.length) window.ATTN_WORKS = d.works;
    if (d.settings) window.ATTN_SET = d.settings;
  }).catch(() => {}).finally(() => { clearTimeout(timer); start(); });
})();
