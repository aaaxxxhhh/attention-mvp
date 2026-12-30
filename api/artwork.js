// F-AI-01 작가 소개글 · 작품 이미지 기반 질문(2026-12-30)
// 1) 작가가 올린 작품 이미지를 저장(로그인한 작가만, Vercel Blob · artists/ 폴더)
// 2) AI가 그림을 보고 기본 질문 6개의 주제는 그대로 둔 채, 이 작품에서만 나올 수 있는 질문으로 다시 씀
// AI가 실패하면 questions 없이 돌려주고, 화면은 기본 질문 6개로 진행(정책서 P-18)
import { put } from '@vercel/blob';
import { generate, guard } from '../lib/gemini.js';
import { whoIs } from '../lib/auth.js';

// 화면(src/app.js QS)의 주제 순서와 같아야 함
const THEMES = ['시작한 장면', '재료와 기법', '오래 붙잡은 부분', '걸릴 공간', '전하고 싶은 마음', '한 문장'];
const PRAISE = ['멋', '훌륭', '대단', '좋네요', '인상적', '아름답', '감동', '완벽'];

const SYSTEM = `너는 미술 작품 소개글을 함께 만드는 큐레이터 인터뷰어다. 작가가 올린 작품 이미지와 작품 정보를 보고, 작가에게 할 질문을 주제별로 하나씩 만든다.
규칙:
1. 주제는 주어진 6개를 순서 그대로 쓴다. 주제마다 질문(q) 1개와, 작가가 짧게 답했을 때 이어 물을 보조 질문(f) 1개를 만든다.
2. 질문은 이미지에서 실제로 보이는 것(색, 빛, 형태, 구도, 붓질·질감, 화면의 특정 위치)을 하나 짚어서 묻는다. 예: 오른쪽 위의 짙은 파랑은 어떤 순서로 올리셨나요?
3. 보이는 것만 말한다. 이미지에 없는 사물·장소·사연을 지어내지 않는다. 무엇을 그린 것인지 단정하지 말고 "~처럼 보이는"으로 말한다.
4. 답을 대신 제안하지 않는다. 칭찬·평가(멋져요, 훌륭해요 등)를 하지 않는다.
5. 각 질문은 한 문장, 물음표 하나로 끝나는 해요체, 공백 포함 60자 이내. 두 가지를 한 번에 묻지 않는다.
6. 이미지가 작품 사진이 아니거나 알아볼 수 없으면 ok를 false로 하고 questions는 빈 배열로 둔다.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    ok: { type: 'BOOLEAN' },
    questions: { type: 'ARRAY', items: { type: 'OBJECT', properties: { t: { type: 'STRING' }, q: { type: 'STRING' }, f: { type: 'STRING' } }, required: ['t', 'q', 'f'] } }
  },
  required: ['ok', 'questions']
};

const clean = (s, max) => String(s ?? '').trim().slice(0, max);
const isQ = (s) => s.length >= 8 && s.length <= 70 && /[?？]$/.test(s) && !PRAISE.some((w) => s.includes(w));

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const b = req.body || {};
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.image || ''));
  if (!m) return res.status(400).json({ error: 'bad_image', message: 'JPG·PNG·WEBP 이미지만 올릴 수 있어요' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 3.5 * 1024 * 1024) return res.status(413).json({ error: 'too_big', message: '이미지가 너무 커요(3.5MB 이하)' });
  const w = b.work || {};
  const work = { title: clean(w.title, 80), medium: clean(w.medium, 80), size: clean(w.size, 60), year: clean(w.year, 20) };
  const started = Date.now();

  // 저장: 로그인한 작가만. 저장이 실패해도 질문 만들기는 계속
  let img = '', saved = 'skip';
  const who = await whoIs(req);
  if (who && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const out = await put(`artists/${who.uid}/work.${m[1] === 'jpeg' ? 'jpg' : m[1]}`, buf, { access: 'public', contentType: 'image/' + m[1], addRandomSuffix: true });
      img = out.url; saved = 'ok';
    } catch (e) { saved = 'fail'; console.warn('[artwork] save', e.message); }
  }

  const prompt = [
    `작품 정보: 작품명 ${work.title || '(없음)'} · 재료 ${work.medium || '(없음)'} · 크기 ${work.size || '(없음)'} · 제작 연도 ${work.year || '(없음)'}`,
    `주제(순서대로): ${THEMES.join(' / ')}`
  ].join('\n');
  const r = await generate({ system: SYSTEM, prompt, schema: SCHEMA, temperature: 0.5, image: { mime: 'image/' + m[1], data: m[2] } }, (o) => {
    if (!o || typeof o.ok !== 'boolean') return 'ok 없음';
    if (!o.ok) return null;
    if (!Array.isArray(o.questions) || o.questions.length !== THEMES.length) return '질문 수';
    for (const x of o.questions) { if (!isQ(clean(x.q, 100)) || !isQ(clean(x.f, 100))) return '질문 형식'; }
    return null;
  });
  const meta = { model: r.model || null, ms: Date.now() - started, saved, tries: r.log };
  if (!r.ok || !r.out.ok) return res.status(200).json({ img, questions: [], source: 'base', meta });
  const questions = r.out.questions.map((x, i) => ({ t: THEMES[i], q: clean(x.q, 100), f: clean(x.f, 100) }));
  return res.status(200).json({ img, questions, source: 'image', meta });
}
