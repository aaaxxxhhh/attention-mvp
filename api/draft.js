// F-AI-01 작가 소개글 초안 — AI 기능명세서 1장·3장
// v0.2 개선(2026.12.14 페르소나 테스트 반영)
//  1) 답변이 적으면 짧게 쓰기 + 근거 없는 문장 자동 삭제
//  2) 작가 기존 글의 이력(전시·수상 등)은 그대로 반영
import { generate, guard, MODEL } from '../lib/gemini.js';

const BANNED = ['걸작', '압도적', '최고의', '천재', '거장', '투자 가치', '투자가치', '가격 상승', '재테크', '수익률', '희소가치'];
const FACT_WORDS = ['수상', '개인전', '단체전', '전시', '비엔날레', '아트페어', '소장처', '미술관 소장', '레지던시'];

// 목표 가설, 검증 전: 답변 합계 300자 미만이면 짧게 쓰기(긴 글 200~400자), 아니면 400~800자
const BRIEF_UNDER = 300;
const RANGE = { brief: [200, 400], full: [400, 800] };
// 목표 가설, 검증 전: 문장 글자 묶음 중 근거 답변에 있는 비율이 이보다 낮으면 근거 없는 문장으로 봄
const SUPPORT_MIN = 0.3;

// v0.3 (2026-12-31 사용자 테스트 반영): 답을 질문 순서대로 나열하지 않고, 답을 재료로 작가의 글을 재구성·재편집
const systemFor = ([lo, hi], facts) => `너는 미술 작품 소개글 편집자다. 작가가 질문에 답한 내용을 재료로 삼아, 작가가 처음부터 직접 쓴 것처럼 읽히는 한 편의 한국어 소개글로 재구성·재편집한다.
글의 짜임(답이 없는 문단은 건너뛴다):
- 1문단 · 이 작품: 무엇을 담은 작품인지, 작업을 시작하게 된 장면이나 계기
- 2문단 · 만든 과정: 재료와 기법을 고른 이유, 오래 붙잡고 다듬은 부분
- 3문단 · 보는 사람에게: 어울리는 공간, 보는 사람에게 전하고 싶은 마음
편집 원칙:
1. 답변을 질문 순서대로 옮기거나 문장을 나열하지 않는다. 같은 문단의 문장은 앞 문장을 받아 이어지게 쓴다(그때, 그래서, 그 장면을, 이 작품에서는 같은 연결).
2. 각 문단은 2~4문장으로, 문단마다 하나의 이야기를 끝맺는다. 같은 내용을 두 번 쓰지 않는다.
3. 작가가 쓴 핵심 표현(장면·사물·색·재료·감정을 가리키는 말)은 살리되, 문장은 읽기 좋게 다시 쓴다.
4. 질문 문장을 되풀이하거나 '질문에 답하자면', '첫 번째로' 같은 표현을 쓰지 않는다.
5. 작가가 말하지 않은 사실(수상·전시 이력, 작품의 의미 해석, 작업 과정, 감정)을 만들지 않는다. 내용이 부족하면 억지로 늘리지 말고 짧게 끝낸다.
6. 과장 형용사와 평가어(걸작, 압도적인 등), 가격·정산 금액, 다른 작가·작품 이름을 쓰지 않는다.
7. 작가 1인칭, 부드러운 해요체로 쓴다.
8. 작가의 기존 글에 있는 이력(연도·전시명·수상)은 바꾸지 말고 그대로 한 번 넣는다.${facts.length ? `\n   이번에 꼭 넣을 이력: ${facts.join(' / ')}` : ''}
출력:
- short: 피드 카드용 한 문장. 이 작품의 핵심을 담은 완결된 문장, 공백 포함 40자 이내
- sentences: 긴 소개글을 문장 단위로. p는 문단 번호(위 짜임의 1~3, 답이 많으면 4까지), s는 문장, src는 그 문장의 근거 번호 목록(0=작품 정보, 1~6=질문 번호, 7=작가의 기존 글). 연결 문장도 앞뒤 문장의 근거 번호를 적는다. 근거가 없는 문장은 쓰지 않는다. 전체 공백 포함 ${lo}~${hi}자
- used_words: 초안에 살린 작가 답변 속 표현 3~10개
- points: 이 작품의 핵심 3줄. 각 줄 25자 이내, 작가 답변에 있는 말로만(예: 주제, 재료·기법, 어울리는 공간)`;

// 2단계 다듬기: 검사를 통과한 문장만으로 문단을 다시 이어 씀(새 사실 금지)
const POLISH_SYSTEM = `너는 미술 작품 소개글 편집자다. 아래 초안 문장들만 재료로, 문단마다 자연스럽게 이어지는 글로 다시 다듬는다.
규칙: 초안에 없는 사실·장면·감정·해석을 더하지 않는다. 문장을 나열하지 말고 앞 문장을 받아 이어 쓴다. 문단 수와 순서는 그대로 둔다. 작가 1인칭 해요체. 작가가 쓴 핵심 표현은 그대로 살린다. 금지: 과장 평가어, 가격, 다른 작가 이름.
출력: paragraphs(문단 글 목록)`;
const POLISH_SCHEMA = { type: 'OBJECT', properties: { paragraphs: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['paragraphs'] };
// 목표 가설, 검증 전: 다듬은 문단이 근거 글(답변 전체)과 겹치는 비율이 이보다 낮으면 다듬기 결과를 버림
const POLISH_SUPPORT_MIN = 0.5;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    short: { type: 'STRING' },
    sentences: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { p: { type: 'INTEGER' }, s: { type: 'STRING' }, src: { type: 'ARRAY', items: { type: 'INTEGER' } } },
        required: ['p', 's', 'src']
      }
    },
    used_words: { type: 'ARRAY', items: { type: 'STRING' } },
    points: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: ['short', 'sentences', 'used_words', 'points']
};

const clean = (s, max) => String(s ?? '').replace(/\s+$/g, '').slice(0, max);
const len = (s) => [...String(s).trim()].length;
const bare = (s) => String(s).replace(/[\s.,!?·'"“”‘’()~\-]/g, '');
const grams = (s) => { const t = bare(s); const out = new Set(); for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2)); return out; };

// 문장을 이루는 글자 묶음(2글자) 중 근거 글에 있는 비율
function support(sentence, srcText) {
  const g = grams(sentence);
  if (!g.size) return 1;
  const src = bare(srcText);
  let hit = 0;
  g.forEach((x) => { if (src.includes(x)) hit++; });
  return hit / g.size;
}

function joinSentences(list) {
  const byP = new Map();
  list.forEach((x) => { const p = Number(x.p) || 1; byP.set(p, [...(byP.get(p) || []), String(x.s).trim()]); });
  return [...byP.keys()].sort((a, b) => a - b).map((p) => byP.get(p).join(' ')).join('\n\n').trim();
}

// 작가 기존 글에서 이력 문장 뽑기
function factsFrom(notes) {
  return String(notes || '').split(/(?<=[.!?。])\s+|\n+/).map((s) => s.trim())
    .filter((s) => s && FACT_WORDS.some((w) => s.includes(w))).slice(0, 3);
}
// 이력이 결과에 들어갔는지: 이력 단어 + (있으면) 연도가 모두 있어야 함
function factIncluded(fact, text) {
  const words = FACT_WORDS.filter((w) => fact.includes(w));
  const years = fact.match(/(19|20)\d{2}/g) || [];
  return words.some((w) => text.includes(w)) && years.every((y) => text.includes(y));
}

function findIssues(text, source) {
  const banned = BANNED.filter((w) => text.includes(w));
  const facts = FACT_WORDS.filter((w) => text.includes(w) && !source.includes(w));
  return { banned, facts };
}

const hasAny = (s, words) => words.some((w) => s.includes(w));

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const b = req.body || {};
  const work = b.work || {};
  const answers = Array.isArray(b.answers) ? b.answers.slice(0, 6) : [];
  const qa = answers.map((a) => ({ q: clean(a?.q, 200), a: clean(a?.a, 1000), f: clean(a?.followQ, 400), fa: clean(a?.followA, 1200) }));
  const filled = qa.filter((x) => x.a.trim());
  if (!clean(work.title, 100).trim()) return res.status(400).json({ error: 'need_title', message: '작품명을 입력해 주세요' });
  if (!filled.length) return res.status(400).json({ error: 'need_answer', message: '질문에 하나 이상 답해 주세요' });

  const notes = clean(b.notes, 2000);
  const info = [work.title, work.medium, work.size, work.year].map((x) => clean(x, 100)).join(' ');
  // 근거 번호별 원문: 0 작품 정보, 1~6 답변, 7 기존 글
  const srcById = { 0: info, 7: notes };
  qa.forEach((x, i) => { srcById[i + 1] = x.a.trim() || x.fa.trim() ? [x.a, x.fa].join(' ') : ''; });
  // 근거 검사용: 답변에 질문 문장도 더함(질문을 받아 쓴 문장은 근거 있음으로 봄)
  const checkById = { ...srcById };
  qa.forEach((x, i) => { if (srcById[i + 1]) checkById[i + 1] = [x.q, x.a, x.f, x.fa].join(' '); });
  const source = [info, notes, ...qa.flatMap((x) => [x.a, x.fa])].join(' ');

  const amount = qa.reduce((n, x) => n + len(x.a) + len(x.fa), 0) + len(notes);
  const brief = amount < BRIEF_UNDER;
  const [lo, hi] = brief ? RANGE.brief : RANGE.full;
  const mustFacts = factsFrom(notes);

  const prompt = [
    `작품 정보(0): 작품명 ${clean(work.title, 100)} / 재료 ${clean(work.medium, 100)} / 크기 ${clean(work.size, 50)} / 제작 연도 ${clean(work.year, 20)}`,
    '질문과 답변:',
    ...qa.map((x, i) => `${i + 1}. Q ${x.q}\n   A ${x.a || '(답변 없음)'}${x.fa ? `\n   추가 Q ${x.f}\n   추가 A ${x.fa}` : ''}`),
    notes ? `작가의 기존 글(7): ${notes}` : '작가의 기존 글(7): 없음'
  ].join('\n');

  // 검사 범위(테스트 허용치): 위 한도는 목표 +10%. 아래 한도는 억지로 늘리지 않도록 짧게 쓰기 60자, 기본 300자(목표의 75%)
  const minLen = brief ? 60 : Math.round(lo * 0.75), maxLen = Math.round(hi * 1.1);
  const validate = (o) => {
    if (!o || typeof o.short !== 'string' || !Array.isArray(o.sentences) || !o.sentences.length) return '항목 누락';
    if (len(o.short) > 40) return `짧은 글 ${len(o.short)}자(40자 초과)`;
    const n = len(joinSentences(o.sentences));
    if (n < minLen || n > maxLen) return `긴 글 ${n}자(${minLen}~${maxLen}자 밖)`;
    return null;
  };

  const started = Date.now();
  // [오류 체험] 발표용: AI를 부르지 않고 실패한 것처럼 처리해 대체 화면을 보여 줌(정책서 P-18)
  if (b.simulate === 'fail') {
    return res.status(200).json({ fallback: true, simulated: true, short: '', long: filled.map((x) => [x.a, x.fa].filter(Boolean).join(' ')).join('\n\n'), used_words: [], meta: { model: '-', ms: 0, log: [{ try: 1, model: '-', ms: 0, result: '오류 체험(강제 실패)' }], brief } });
  }
  let r = await generate({ system: systemFor([lo, hi], mustFacts), prompt, schema: SCHEMA, temperature: 0.4 }, validate);
  let regenerated = '';
  if (r.ok) {
    const text = r.out.short + joinSentences(r.out.sentences);
    const issues = findIssues(text, source);
    const missing = mustFacts.filter((f) => !factIncluded(f, text));
    if (issues.banned.length || issues.facts.length || missing.length) {
      // 명세서 3장: 자동 재생성 1회
      regenerated = [issues.banned.length || issues.facts.length ? '금지 표현·없는 사실' : '', missing.length ? '이력 누락' : ''].filter(Boolean).join(' · ');
      const extra = [
        issues.banned.length || issues.facts.length ? `금지: ${[...issues.banned, ...issues.facts].join(', ')} 표현을 절대 쓰지 마라.` : '',
        missing.length ? `다음 이력을 바꾸지 말고 그대로 한 번 넣어라: ${missing.join(' / ')}` : ''
      ].filter(Boolean).join('\n');
      const r2 = await generate({ system: systemFor([lo, hi], mustFacts) + '\n' + extra, prompt, schema: SCHEMA, temperature: 0.3 }, validate);
      if (r2.ok) r = { ok: true, model: r2.model, out: r2.out, log: [...r.log, ...r2.log.map((l) => ({ ...l, result: `재생성 ${l.result}` }))] };
    }
  }

  const answerPile = () => filled.map((x) => [x.a, x.fa].filter(Boolean).join(' ')).join('\n\n');
  if (!r.ok) {
    // 2차: 규칙 기반 '답변 모음' 초안 — 명세서 3-1
    return res.status(200).json({ fallback: true, short: '', long: answerPile(), used_words: [], meta: { model: (r.log.at(-1) || {}).model || MODEL, ms: Date.now() - started, log: r.log, brief } });
  }

  const full = r.out.short + joinSentences(r.out.sentences);
  const fi = findIssues(full, source);
  const bad = [...fi.banned, ...fi.facts];
  const factWordsAllowed = FACT_WORDS.filter((w) => source.includes(w));

  // 문장 검사: 금지 표현 문장 삭제, 근거 없는 문장 삭제 (단, 작가 기존 글의 이력 문장은 지키기)
  const unsupported = [];
  const kept = r.out.sentences.filter((x) => {
    const s = String(x.s || '').trim();
    if (!s) return false;
    if (hasAny(s, bad)) return false;
    const ids = (Array.isArray(x.src) ? x.src : []).map(Number).filter((n) => n in srcById && String(srcById[n]).trim());
    if (mustFacts.some((f) => factIncluded(f, s)) && hasAny(s, factWordsAllowed)) return true;
    const allAns = Object.values(checkById).join(' ');
    const score = Math.max(ids.length ? support(s, ids.map((n) => checkById[n]).join(' ')) : 0, ids.length ? support(s, allAns) * 0.9 : 0);
    if (score < SUPPORT_MIN) { unsupported.push(s); return false; }
    return true;
  });

  let long = joinSentences(kept);
  // 그래도 빠진 이력은 작가가 쓴 문장 그대로 마지막에 덧붙임
  const appended = mustFacts.filter((f) => !factIncluded(f, long));
  if (appended.length) long = (long ? long + ' ' : '') + appended.map((f) => /[.!?]$/.test(f) ? f : f + '.').join(' ');
  if (!long.trim()) {
    return res.status(200).json({ fallback: true, short: '', long: answerPile(), used_words: [], meta: { model: r.model || MODEL, ms: Date.now() - started, log: r.log, brief, unsupported } });
  }

  // 2단계 다듬기(재편집): 통과한 문장만으로 문단을 이어 씀. 새 사실·금지 표현·근거 부족이면 1단계 결과 유지
  let polished = '';
  if (!appended.length) {
    const paras = long.split(/\n\n+/);
    const pr = await generate({ system: POLISH_SYSTEM, prompt: `초안(문단 ${paras.length}개):\n${paras.map((x, i) => `[${i + 1}] ${x}`).join('\n')}`, schema: POLISH_SCHEMA, temperature: 0.3 },
      (o) => (!o || !Array.isArray(o.paragraphs) || o.paragraphs.length !== paras.length ? '문단 수 다름' : null));
    if (pr.ok) {
      const next = pr.out.paragraphs.map((x) => String(x).trim()).join('\n\n');
      const n = len(next), allSrc0 = Object.values(checkById).join(' ');
      const okLen = n >= Math.min(len(long), minLen) * 0.8 && n <= maxLen;
      const okSrc = pr.out.paragraphs.every((x) => support(x, allSrc0 + ' ' + long) >= POLISH_SUPPORT_MIN);
      const okWords = !hasAny(next, [...BANNED, ...FACT_WORDS.filter((w) => !source.includes(w))]);
      if (okLen && okSrc && okWords) { long = next; polished = 'ok'; } else polished = `버림(${[okLen ? '' : '길이', okSrc ? '' : '근거', okWords ? '' : '금지 표현'].filter(Boolean).join('·')})`;
      r.log = [...r.log, ...pr.log.map((l) => ({ ...l, result: `다듬기 ${l.result}` }))];
    } else polished = '실패';
  }

  let short = r.out.short.trim();
  if (hasAny(short, bad)) short = '';
  // 핵심 3줄: 답변 근거가 있는 줄만, 모자라면 답변에서 가져온 표현으로 채움
  const allSrc = Object.values(checkById).join(' ');
  let points = (Array.isArray(r.out.points) ? r.out.points : []).map((x) => String(x).trim()).filter((x) => x && !hasAny(x, bad) && support(x, allSrc) >= SUPPORT_MIN).map((x) => [...x].slice(0, 30).join('')).slice(0, 3);
  const words = (r.out.used_words || []).map((w) => String(w).trim()).filter((w) => w && source.includes(w));
  for (const w of words) { if (points.length >= 3) break; if (!points.some((p) => p.includes(w))) points.push(w); }
  // 답변 반영도 배지: 근거 없는 문장·짧게 쓰기 여부로 판단
  const badge = unsupported.length === 0 && !brief ? '높음' : unsupported.length <= 1 ? '보통' : '낮음';
  const out = {
    short,
    long,
    used_words: words.slice(0, 12), points, badge
  };
  res.status(200).json({
    fallback: false,
    ...out,
    brief,
    meta: {
      model: r.model || MODEL, ms: Date.now() - started, log: r.log, regenerated,
      removed: bad, unsupported, facts: mustFacts, appended, brief, amount, polished, version: 'v0.3',
      target: `${lo}~${hi}자`, shortLen: len(out.short), longLen: len(out.long)
    }
  });
}
