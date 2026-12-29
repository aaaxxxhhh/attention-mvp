// F-AI-02 취향 추천 — AI 기능명세서 2장·3장
// v0.2 개선(2026.12.14 페르소나 테스트 반영)
//  3) 소장품 이름과 출처 분리 — AI에는 작품 이름만, 결과 문장의 출처 표시는 자동 삭제
//  4) 고른 작품 우선 — 소장품 점수 상한, 소장품 언급은 추천의 3분의 1까지
//  5) 결과가 3점 미만이면 예산을 한 단계 넓힌 작품, 0점이면 이번 주 선정 작품
import { generate, guard, MODEL } from '../lib/gemini.js';
import { BUDGETS, OWNED } from '../lib/catalog.js';
import { catalog } from '../lib/site.js'; // 관리자 페이지 설정(진단 작품·추천 후보·대체 작품·숫자) 반영, 2026-12-29

const KEYS = [['medium', '재료'], ['subject', '주제'], ['tone', '톤']];
const BANNED = ['투자 가치', '투자가치', '가격 상승', '재테크', '수익률', '오를'];
const ALT_SHOW = 3;
const OWNED_WEIGHT = 0.5; // 테스트 규칙 — 명세서 미반영
const BUDGET_KEYS = Object.keys(BUDGETS);
const SOURCE_LABEL = /\s*\((?:직접 등록|앱 구매)\)/g;

// 겹친 속성: 고른 작품(picked)과 소장품(owned)을 따로 셈
function overlaps(c, picked, owned) {
  const out = [];
  for (const [k, label] of KEYS) {
    const n = picked.filter((p) => p[k] === c[k]).length;
    const o = owned.filter((p) => p[k] === c[k]).map((x) => x.title);
    if (n || o.length) out.push({ key: k, label, value: c[k], picked: n, fromOwned: o });
  }
  return out;
}

const SYSTEM = `너는 미술 작품 큐레이터다. 주어진 '겹친 속성'만 근거로 한국어 추천 이유를 쓴다.
규칙:
1. 각 추천 이유는 30자 안팎 한 문장, 해요체.
2. 추천 이유는 고객이 이번에 고른 작품과 겹친 속성을 먼저 근거로 쓴다.
3. '소장품 언급: 가능'인 작품만 '소장하신 ○○처럼'처럼 소장품 이름을 쓸 수 있다. '불가'인 작품은 소장품을 언급하지 않는다.
4. 겹친 속성 밖의 내용, 투자 가치·가격 상승 같은 재테크 표현, 다른 작가 이름은 쓰지 않는다.
출력:
- summary: '이번에 고르신'으로 시작하는 해요체 한 문장. 고른 작품에서 가장 많이 겹친 속성 1~2개를 담는다. 소장품은 넣더라도 뒤에 짧게만.
- items: 작품 id와 reason.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, reason: { type: 'STRING' } }, required: ['id', 'reason'] } }
  },
  required: ['summary', 'items']
};

function mode(arr, k = 1) {
  const m = {};
  arr.forEach((x) => { m[x] = (m[x] || 0) + 1; });
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, k).map((x) => x[0]);
}

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const { settings, QUIZ, CANDIDATES, WEEKLY, HAS_PRICE } = await catalog();
  const N = settings.nums, F = settings.features;
  const SHOW = Math.min(12, Math.max(1, Number(N.show) || 6)), MAX_PER_ARTIST = Math.max(1, Number(N.maxPerArtist) || 2), MIN_RESULT = Math.max(0, Number.isFinite(Number(N.minResult)) ? Number(N.minResult) : 3); // MIN_RESULT보다 적으면 대안 묶음
  const b = req.body || {};
  const picked = QUIZ.filter((q) => Array.isArray(b.picked) && b.picked.includes(q.id));
  if (picked.length < 3) return res.status(400).json({ error: 'need_three', message: '끌리는 작품을 3개 이상 골라 주세요' });
  const budgets = HAS_PRICE ? (Array.isArray(b.budgets) ? b.budgets : []).filter((x) => BUDGETS[x]) : [];
  const mats = Array.isArray(b.mats) ? b.mats.map(String) : [];
  const places = Array.isArray(b.places) ? b.places.map(String) : [];
  const owned = OWNED.filter((o) => Array.isArray(b.owned) && b.owned.includes(o.id));

  const inBudget = (c, keys) => !keys.length || keys.some((k) => c.price >= BUDGETS[k][0] && c.price <= BUDGETS[k][1]);
  // 판매 가능 + 소장하지 않은 작품 (명세서 2-4 4번)
  const base = CANDIDATES.filter((c) => c.status === 'sale' && !owned.some((o) => o.id === c.id))
    .map((c) => {
      const ov = overlaps(c, picked, owned);
      const P = ov.reduce((s, o) => s + o.picked, 0);
      const O = Math.min(ov.reduce((s, o) => s + o.fromOwned.length * OWNED_WEIGHT, 0), P); // 소장품 점수는 고른 작품 점수를 넘지 않음
      return { ...c, ov, P, O, score: P + O + (mats.includes(c.medium) ? 2 : 0) + (places.includes(c.place) ? 1 : 0) };
    });
  const perArtist = {};
  // 고른 작품과 겹친 속성이 1개 이상인 작품만, 점수순, 같은 작가 최대 2점(대안 묶음 포함)
  const take = (list, n) => {
    const out = [];
    for (const c of list.filter((x) => x.P >= 1).sort((a, b2) => b2.score - a.score)) {
      if (out.length >= n) break;
      if ((perArtist[c.artist] || 0) >= MAX_PER_ARTIST) continue;
      perArtist[c.artist] = (perArtist[c.artist] || 0) + 1;
      out.push(c);
    }
    return out;
  };

  const main = take(base.filter((c) => inBudget(c, budgets)), SHOW);
  let alt = [], altKind = '';
  if (main.length < MIN_RESULT && budgets.length) {
    const idx = budgets.map((k) => BUDGET_KEYS.indexOf(k));
    const wider = [...new Set(idx.flatMap((i) => [i - 1, i, i + 1]))].filter((i) => i >= 0 && i < BUDGET_KEYS.length).map((i) => BUDGET_KEYS[i]);
    alt = take(base.filter((c) => !inBudget(c, budgets) && inBudget(c, wider) && !main.includes(c)), ALT_SHOW);
    if (alt.length) altKind = 'budget';
  }
  if (!main.length && !alt.length) {
    alt = WEEKLY.map((id) => base.find((c) => c.id === id)).filter(Boolean);
    if (alt.length) altKind = 'weekly';
  }
  if (!main.length && !alt.length) return res.status(200).json({ empty: true, items: [], alt: null, meta: { model: MODEL } });

  // 소장품 언급 허용: 전체 추천의 3분의 1까지, 소장품과 많이 겹친 작품 순
  const all = [...main, ...alt];
  const withOwned = all.filter((c) => c.ov.some((o) => o.fromOwned.length));
  const quota = Math.floor(all.length / 3);
  const allowOwned = new Set(withOwned.sort((a, b2) => b2.O - a.O).slice(0, quota).map((c) => c.id));

  const ovText = (c) => c.ov.map((o) => {
    const parts = [];
    if (o.picked) parts.push(`고른 작품 ${o.picked}점과 같음`);
    if (o.fromOwned.length && allowOwned.has(c.id)) parts.push(`소장품 ${o.fromOwned.join('·')}와 같음`);
    return parts.length ? `${o.label}=${o.value}(${parts.join(', ')})` : '';
  }).filter(Boolean).join(', ');
  const fixedReason = (c) => c.P ? `고르신 작품과 같은 ${c.ov.filter((o) => o.picked).map((o) => o.value).slice(0, 2).join('·')}이에요` : '이번 주 큐레이터가 고른 작품이에요';
  const aiTargets = all.filter((c) => c.P >= 1);
  const topPicked = mode(KEYS.flatMap(([k]) => picked.map((p) => p[k])), 2);

  const card = (c, reason) => ({
    id: c.id, title: c.title, artist: c.artist, price: c.price, color: c.color, ar: c.ar, medium: c.medium, img: c.img || '', badge: c.badge || '', mat: c.mat || '', size: c.size || '', ai: !!c.ai,
    overlaps: c.ov.map((o) => `${o.label} ${o.value}${o.picked ? `(고른 작품 ${o.picked})` : ''}${o.fromOwned.length ? `(소장품: ${o.fromOwned.join('·')})` : ''}`),
    ownedMention: allowOwned.has(c.id), reason: String(reason || '').replace(SOURCE_LABEL, '').trim()
  });
  const metaBase = () => ({
    excludedSold: CANDIDATES.filter((c) => c.status === 'sold').map((c) => c.title),
    excludedOwned: owned.filter((o) => o.id.startsWith('m')).map((o) => o.title),
    ownedQuota: `${allowOwned.size}/${all.length}점`, altKind
  });
  const fallbackSummary = `이번에 고르신 작품에는 ${topPicked.join(', ')} 같은 특징이 자주 보여요`;

  // 취향 공통점 3줄과 일치도 배지(규칙 기반, AI 결과와 무관하게 항상 같은 값)
  const summary3 = KEYS.map(([k, label]) => { const top = mode(picked.map((p) => p[k]), 1)[0]; const n = picked.filter((p) => p[k] === top).length; return `${label} · ${top} (고르신 ${picked.length}점 중 ${n}점)`; });
  const avgP = main.length ? main.reduce((s, c) => s + c.P, 0) / main.length : 0;
  const badge = !main.length ? '조건을 넓혀 찾았어요' : avgP >= 2 ? '취향 일치도 높음' : '취향 일치도 보통';
  const extra = { summary3, badge };
  if (b.simulate === 'fail') {
    return res.status(200).json({ fallback: true, simulated: true, summary: fallbackSummary, ...extra, items: main.map((c) => card(c, fixedReason(c))), alt: altKind ? { kind: altKind, items: alt.map((c) => card(c, fixedReason(c))) } : null, meta: { model: '-', ms: 0, log: [{ try: 1, model: '-', ms: 0, result: '오류 체험(강제 실패)' }], ...metaBase() } });
  }
  if (!aiTargets.length || F.aiReason === false) { // AI 추천 이유를 끈 경우(관리자 기능 설정)도 규칙 기반 문구
    return res.status(200).json({ fallback: false, summary: fallbackSummary, ...extra, items: main.map((c) => card(c, fixedReason(c))), alt: altKind ? { kind: altKind, items: alt.map((c) => card(c, fixedReason(c))) } : null, meta: { model: '-', ms: 0, log: [], ...metaBase() } });
  }

  const prompt = [
    '고객이 이번에 고른 작품: ' + picked.map((p) => `${p.medium}·${p.subject}·${p.tone}`).join(' / '),
    `고른 작품에서 가장 많이 겹친 속성: ${topPicked.join(', ')}`,
    owned.length ? '고객의 소장품: ' + owned.map((o) => `${o.title}(${o.medium}·${o.subject}·${o.tone})`).join(' / ') : '고객의 소장품: 없음',
    '추천 작품과 겹친 속성:',
    ...aiTargets.map((c) => `- id ${c.id}: ${c.title} (${c.medium}, ${c.subject}, ${c.tone}) / 소장품 언급: ${allowOwned.has(c.id) ? '가능' : '불가'} / 겹친 속성: ${ovText(c)}`)
  ].join('\n');

  const validate = (o) => {
    if (!o || !Array.isArray(o.items)) return '항목 누락';
    for (const it of o.items) {
      if (!aiTargets.some((x) => x.id === it.id)) return `후보에 없는 작품 ${it.id}`;
      if (BANNED.some((w) => String(it.reason).includes(w))) return '금지 표현';
      if (/\b[wq]\d{1,2}\b/i.test(String(it.reason))) return '작품 번호 노출';
    }
    return null;
  };

  const started = Date.now();
  const r = await generate({ system: SYSTEM, prompt, schema: SCHEMA, temperature: 0.4 }, validate);
  if (!r.ok) {
    // 2차: 규칙 기반 고정 문구 — 명세서 3-1
    return res.status(200).json({ fallback: true, summary: fallbackSummary, ...extra, items: main.map((c) => card(c, fixedReason(c))), alt: altKind ? { kind: altKind, items: alt.map((c) => card(c, fixedReason(c))) } : null, meta: { model: (r.log.at(-1) || {}).model || MODEL, ms: Date.now() - started, log: r.log, ...metaBase() } });
  }

  // 결과 검사: 출처 표시 삭제, 소장품 언급 불가 작품이 소장품을 말하면 고정 문구로 교체
  const fixed = [];
  const reasons = Object.fromEntries(r.out.items.map((it) => {
    let t = String(it.reason).replace(SOURCE_LABEL, '').trim();
    if (!allowOwned.has(it.id) && t.includes('소장')) { fixed.push(it.id); t = ''; }
    return [it.id, t];
  }));
  const pick = (c) => card(c, reasons[c.id] || fixedReason(c));
  let summary = String(r.out.summary || '').replace(SOURCE_LABEL, '').trim();
  if (!summary.startsWith('이번에 고르신')) summary = fallbackSummary;

  res.status(200).json({
    fallback: false, summary, ...extra,
    items: main.map(pick),
    alt: altKind ? { kind: altKind, items: alt.map(pick) } : null,
    meta: { model: r.model || MODEL, ms: Date.now() - started, log: r.log, ...metaBase(), replacedReasons: fixed }
  });
}
