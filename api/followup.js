// F-AI-01 작가 소개글 · AI 꼬리 질문 (작가 질문 흐름 설계 v1, 2026-12-22)
// 작가의 답에서 표현 하나를 그대로 집어, 장면·이유·구체적인 예·의미 쪽으로 한 걸음 더 묻는 질문 하나를 만든다.
// 답에 이미 구체적인 장면·감각·이유가 있으면 더 묻지 않는다(need=false). 한 주제에서 최대 2번(화면에서 제한).
// AI가 실패하면 화면이 미리 정해 둔 꼬리 질문으로 이어간다(정책서 P-18).
import { generate, guard } from '../lib/gemini.js';

const PRAISE = ['멋', '훌륭', '대단', '좋네요', '좋아요', '인상적', '아름답', '감동'];

const SYSTEM = `너는 미술 작품 소개글을 함께 만드는 큐레이터 인터뷰어다. 작가의 답을 읽고, 작가 스스로 더 깊은 이야기를 꺼내도록 꼬리 질문 하나만 만든다.
규칙:
1. 작가 답 속 표현 하나를 글자 그대로 quote에 담고, 질문에서 작은따옴표로 인용한다. 예: '온기'라고 하셨는데, 그 온기는 화면에서 무엇으로 보이게 하고 싶었나요?
2. 단계: 이번이 첫 꼬리 질문이면 그 표현의 뜻이나 구체적인 장면(색·빛·소리·시간·손의 움직임)을 묻는다. 두 번째면 이유(왜 그랬는지)나 의미(보는 사람에게 무엇이 되는지)를 묻는다.
3. 답에 이미 구체적인 장면·감각·이유가 충분하면 need를 false로 하고 question과 quote는 빈 글자로 둔다.
4. 답을 대신 제안하거나 예시 답을 주지 않는다. 칭찬·평가(멋져요, 훌륭해요 등)를 하지 않는다. 작가가 말하지 않은 사실을 끌어오지 않는다.
5. 질문은 한 문장, 물음표 하나로 끝나는 해요체, 공백 포함 50자 이내. 두 가지를 한 번에 묻지 않는다.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: { need: { type: 'BOOLEAN' }, quote: { type: 'STRING' }, question: { type: 'STRING' } },
  required: ['need', 'quote', 'question']
};

const clean = (s, max) => String(s ?? '').trim().slice(0, max);
const bare = (s) => String(s).replace(/[\s.,!?·'"“”‘’()~\-]/g, '');

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const b = req.body || {};
  const theme = clean(b.theme, 40);
  const turns = (Array.isArray(b.turns) ? b.turns : []).slice(0, 3).map((t) => ({ q: clean(t?.q, 200), a: clean(t?.a, 1000) })).filter((t) => t.a);
  const depth = Math.min(1, Math.max(0, Number(b.depth) || 0));
  if (!turns.length) return res.status(400).json({ error: 'need_answer', message: '답변이 비어 있어요' });
  if (b.simulate === 'fail') return res.status(503).json({ error: 'simulated', message: '오류 체험(강제 실패)' });

  const said = turns.map((t) => t.a).join(' ');
  const prompt = [`주제: ${theme}`, `이번 꼬리 질문: ${depth === 0 ? '첫 번째' : '두 번째'}`, '지금까지의 질문과 답:', ...turns.map((t, i) => `${i + 1}. Q ${t.q}\n   A ${t.a}`)].join('\n');
  const started = Date.now();
  const r = await generate({ system: SYSTEM, prompt, schema: SCHEMA, temperature: 0.5 }, (o) => {
    if (!o || typeof o.need !== 'boolean') return 'need 없음';
    if (!o.need) return null;
    const q = String(o.question || '').trim(), quote = String(o.quote || '').trim();
    if (!q || [...q].length > 70) return '질문 길이';
    if (!/[?？]$/.test(q)) return '물음표로 끝나지 않음';
    if (!quote || !bare(said).includes(bare(quote))) return '작가 답에 없는 인용';
    if (PRAISE.some((w) => q.includes(w))) return '칭찬·평가어';
    return null;
  });
  if (!r.ok) return res.status(502).json({ error: 'ai_failed', message: '꼬리 질문을 만들지 못했어요', meta: { ms: Date.now() - started, log: r.log } });
  const o = r.out;
  return res.status(200).json({ need: o.need, quote: o.need ? String(o.quote).trim() : '', question: o.need ? String(o.question).trim() : '', meta: { model: r.model, ms: Date.now() - started } });
}
