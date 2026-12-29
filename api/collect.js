// 이용 기록 저장(서비스 개선 분석용) — 화면에서 모은 이벤트 묶음을 받아 Firestore events_raw에 1문서로 저장
// 개인정보 미저장: IP 주소·이름·이메일을 저장하지 않음. 정해진 칸만 받고 길이를 자름(처리방침 1·4·5항, 2026-12-29)
import { ready, add } from '../lib/firestore-admin.js';

const EVENT = /^[a-z][a-z_]{1,39}$/;
// 이벤트 1건에 받을 칸(사이트 track() 매개변수 + 방문 정보). 그 밖의 칸은 버림
const FIELDS = ['feature', 'user_type', 'input_count', 'result_source', 'latency_ms', 'item_count', 'text_type', 'use_type', 'was_edited',
  'item_id', 'ui_from', 'error_type', 'preset', 'duration_sec', 'display_mode', 'orientation', 'marketing_opt_in', 'screen', 'is_test'];
const SESSION = ['vid', 'sid', 'snum', 'device', 'source', 'medium', 'campaign', 'content'];
const MAX_EVENTS = 50, MAX_BODY = 32000;
const hits = new Map(); // 같은 서버 인스턴스 안에서 방문자당 1분 30회까지(가짜 기록 대량 입력 완화)

const clean = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'boolean' ? v : v == null ? undefined : String(v).slice(0, 80));

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!ready()) return res.status(503).json({ ok: false, reason: 'not_configured' });
  let body = req.body;
  try { if (typeof body === 'string') { if (body.length > MAX_BODY) return res.status(413).end(); body = JSON.parse(body); } } catch { return res.status(400).end(); }
  const s = body && body.session, evs = body && body.events;
  if (!s || !Array.isArray(evs) || !evs.length || evs.length > MAX_EVENTS) return res.status(400).end();
  const session = {}; SESSION.forEach((k) => { const v = clean(s[k]); if (v !== undefined) session[k] = v; });
  if (!/^[a-z0-9]{8,40}$/.test(String(session.vid || '')) || !/^[a-z0-9]{6,40}$/.test(String(session.sid || ''))) return res.status(400).end();
  const now = Date.now(), key = session.vid, h = (hits.get(key) || []).filter((t) => now - t < 60000);
  if (h.length >= 30) return res.status(429).end();
  h.push(now); hits.set(key, h); if (hits.size > 5000) hits.clear();
  const rows = [];
  for (const e of evs) {
    if (!e || !EVENT.test(String(e.event || ''))) continue;
    const t = Number(e.t); const row = { event: e.event, t: Number.isFinite(t) && Math.abs(now - t) < 86400000 ? t : now };
    FIELDS.forEach((k) => { const v = clean(e[k]); if (v !== undefined) row[k] = v; });
    rows.push(row);
  }
  if (!rows.length) return res.status(400).end();
  try {
    await add('events_raw', { received_at: new Date(now), date: new Date(now + 9 * 3600000).toISOString().slice(0, 10), session, n: rows.length, rows });
    return res.status(204).end();
  } catch (err) {
    console.warn('[collect]', err.message);
    return res.status(502).end();
  }
}
