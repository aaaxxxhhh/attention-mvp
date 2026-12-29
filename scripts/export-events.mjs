// Firestore events_raw → events_flat.csv (합성 데이터 v2와 같은 열) · 14개월 지난 기록 삭제
// 사용: FIREBASE_SA에 서비스 계정 키(JSON)를 넣은 뒤
//   node scripts/export-events.mjs 2027-01-01 2027-01-31        → events_flat.csv 저장
//   node scripts/export-events.mjs --prune                      → 수집 후 14개월 지난 기록 삭제(처리방침 1항)
import fs from 'node:fs';
import { ready, listByDate, remove } from '../lib/firestore-admin.js';

if (!ready()) { console.error('FIREBASE_SA 환경 변수가 없어요.'); process.exit(1); }
const COLS = ['event_date', 'event_time_kst', 'event_name', 'user_pseudo_id', 'ga_session_id', 'ga_session_number', 'device_category',
  'session_source', 'session_medium', 'session_campaign', 'session_content', 'page_location',
  'feature', 'user_type', 'ui_from', 'item_id', 'result_source', 'latency_ms', 'input_count', 'item_count', 'error_type',
  'preset', 'display_mode', 'orientation', 'duration_sec', 'use_type', 'method', 'experiment_id', 'variant', 'is_test', 'scenario', 'screen', 'marketing_opt_in'];
const kst = (t) => new Date(t + 9 * 3600000).toISOString().replace('T', ' ').slice(0, 19);
const csv = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));

if (process.argv[2] === '--prune') {
  const cut = new Date(Date.now() + 9 * 3600000); cut.setUTCMonth(cut.getUTCMonth() - 14);
  const old = await listByDate('events_raw', '2000-01-01', cut.toISOString().slice(0, 10));
  for (const d of old) await remove(d.name);
  console.log(`삭제 ${old.length}건 (기준일 ${cut.toISOString().slice(0, 10)} 이전)`);
  process.exit(0);
}
const [from, to] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '')) { console.error('날짜를 2027-01-01 2027-01-31 형식으로 넣어 주세요.'); process.exit(1); }
const docs = await listByDate('events_raw', from, to);
const rows = [];
for (const d of docs) for (const e of d.rows || []) {
  const s = d.session || {}, t = kst(e.t);
  rows.push({ event_date: t.slice(0, 10).replace(/-/g, ''), event_time_kst: t, event_name: e.event, user_pseudo_id: s.vid, ga_session_id: s.sid, ga_session_number: s.snum,
    device_category: s.device, session_source: s.source, session_medium: s.medium, session_campaign: s.campaign, session_content: s.content,
    page_location: 'https://attention-mvp-seven.vercel.app/', ...e, is_test: e.is_test ? 'true' : 'false', scenario: 'real' });
}
rows.sort((a, b) => a.event_time_kst.localeCompare(b.event_time_kst));
const out = `events_flat_${from}_${to}.csv`;
fs.writeFileSync(out, '\ufeff' + [COLS.join(','), ...rows.map((r) => COLS.map((c) => csv(r[c])).join(','))].join('\n'));
console.log(`${out} 저장: 이벤트 ${rows.length}건, 묶음 ${docs.length}개`);
