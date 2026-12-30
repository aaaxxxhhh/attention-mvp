// Gemini 호출 공통 모듈: 재시도(1·2·3·3초 간격, 최대 4회) + 전체 상한 15초 — AI 기능명세서 3-1(기준 2회에서 2026-12-28 변경)
// 타임아웃: 명세서 기준값 10초는 모델 확정 후 실측해 조정(6-3). 1차 실측에서 gemini-3.8-flash가 혼잡(503)·지연으로 응답하지 않아 25초로 조정, 기본 모델은 gemini-4-hydrogen
// 모델: 앞 모델이 혼잡(503)·한도(429)·없음(404)이면 다음 모델로 바꿔 재시도
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const WAITS = [1000, 2000, 3000, 3000]; // 2026-12-28: 혼잡(503)이 잦아 같은 모델 재시도를 최대 4회로(전체 상한 15초 안에서)

// 2026-12-28 실측: hydrogen은 운영에서 매번 시간 초과(25초·9초) → 기본 목록에서 제외, flash-lite 1~4초 성공. 다른 모델을 쓰려면 환경 변수 GEMINI_MODELS
const MODELS = (process.env.GEMINI_MODELS || 'gemini-3.5-flash-lite').split(',').map((m) => m.trim()).filter(Boolean);
export const MODEL = MODELS[0];
const TIMEOUT = Number(process.env.AI_TIMEOUT_MS) || 25000;
// 2026-12-28 운영 실측(5회 중 2회): flash-lite가 0.5초 만에 혼잡(503) → hydrogen 25초 시간 초과 2회 → 총 55초 후 대체.
// 그래서 ① 첫 모델의 일시적 혼잡(503·429)은 같은 모델로 한 번 더 시도 ② 모델별 대기 상한 ③ 전체 상한 15초를 넘기면 바로 규칙 기반 대체
const MODEL_TIMEOUT = { 'gemini-3.5-flash-lite': 6000, 'gemini-4-hydrogen': 12000 };
const BUDGET = Number(process.env.AI_BUDGET_MS) || 15000;
// 생각 단계: 실측(2026.12.14) hydrogen 기본 21.2초 → low 13.8초. 다른 모델은 기본값
const THINKING = { 'gemini-4-hydrogen': process.env.GEMINI_THINKING || 'low' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// image: { mime, data(base64) } — 작품 이미지를 함께 보내 그림을 보고 답하게 함(2026-12-30 작가 이미지 기반 질문)
async function callOnce({ system, prompt, schema, temperature, image }, model, limit = TIMEOUT) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), limit);
  try {
    const res = await fetch(`${ENDPOINT}/${model}:generateContent`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [...(image ? [{ inlineData: { mimeType: image.mime, data: image.data } }] : []), { text: prompt }] }],
        generationConfig: { temperature, responseMimeType: 'application/json', responseSchema: schema, ...(THINKING[model] ? { thinkingConfig: { thinkingLevel: THINKING[model] } } : {}) }
      })
    });
    if (!res.ok) {
      const err = new Error(`gemini_${res.status}`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}

// validate(result) 가 문자열(실패 사유)을 돌려주면 형식 오류로 보고 재시도
export async function generate(opts, validate) {
  const log = [];
  const begin = Date.now();
  let m = 0;
  let busyRetried = false;
  for (let i = 0; i <= WAITS.length; i++) {
    const left = BUDGET - (Date.now() - begin);
    if (left < 2000) { log.push({ try: i + 1, model: '-', ms: 0, result: `전체 상한(${BUDGET / 1000}초) 도달` }); break; }
    const started = Date.now();
    const model = MODELS[Math.min(m, MODELS.length - 1)];
    const limit = Math.min(MODEL_TIMEOUT[model] || TIMEOUT, left);
    try {
      const out = await callOnce(opts, model, limit);
      const problem = validate ? validate(out) : null;
      log.push({ try: i + 1, model, ms: Date.now() - started, result: problem ? `형식 오류: ${problem}` : '성공' });
      if (!problem) return { ok: true, out, log, model };
    } catch (e) {
      const reason = e.name === 'AbortError' ? `시간 초과(${Math.round(limit / 1000)}초)` : (e.message || '오류');
      log.push({ try: i + 1, model, ms: Date.now() - started, result: reason });
      if (e.status === 400 || e.status === 403) break; // 키·요청 문제는 재시도해도 같음
      if ((e.status === 503 || e.status === 429) && m === 0 && !busyRetried) busyRetried = true; // 일시 혼잡: 같은 모델로 한 번 더
      else if ([404, 429, 503].includes(e.status) || e.name === 'AbortError') m++; // 다음 모델로
    }
    if (i < WAITS.length) await sleep(Math.min(WAITS[i], Math.max(0, BUDGET - (Date.now() - begin) - 2000)));
  }
  return { ok: false, log };
}

// 공개 주소용 간단한 호출 제한: 같은 접속 주소에서 10분에 40회까지(서버 인스턴스별, 무료 한도 보호)
// 2026-12-22: 작가 인터뷰가 꼬리 질문으로 1회에 최대 13번 호출하므로 20 → 40으로 올림(목표 가설, 검증 전)
// 2026-12-28: 대면 사용자 테스트(같은 와이파이, 최대 약 10명 동시 가정)를 위해 40 → 200으로 올림. 테스트 후 다시 낮출지 결정
const HITS = new Map();
const LIMIT = 200, WINDOW = 10 * 60 * 1000;
function limited(req) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const list = (HITS.get(ip) || []).filter((t) => now - t < WINDOW);
  list.push(now); HITS.set(ip, list);
  return list.length > LIMIT;
}

export function guard(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST만 받아요' }); return false; }
  if (limited(req)) { res.status(429).json({ error: 'too_many', message: '잠시 후 다시 시도해 주세요' }); return false; }
  if (!process.env.GEMINI_API_KEY) { res.status(500).json({ error: 'no_key', message: 'Vercel 환경 변수 GEMINI_API_KEY가 비어 있어요' }); return false; }
  const code = process.env.ACCESS_CODE;
  if (code && req.headers['x-test-code'] !== code) { res.status(401).json({ error: 'bad_code', message: '테스트 코드가 맞지 않아요' }); return false; }
  return true;
}
