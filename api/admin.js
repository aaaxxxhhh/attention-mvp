// 관리자 페이지 API(2026-12-29) — 로그인한 관리자만 사용
// 확인: 화면이 보낸 Firebase 로그인 토큰을 Google 로그인 서버(accounts:lookup)로 확인 → 이메일이 환경 변수 ADMIN_EMAILS(쉼표로 여러 개)에 있어야 통과
// 저장: Firestore admin/settings(설정), works_admin/{id}(작품 수정분·새 작품) / 이미지: Vercel Blob(환경 변수 BLOB_READ_WRITE_TOKEN)
import { put } from '@vercel/blob';
import { ready, setDoc, getDoc } from '../lib/firestore-admin.js';
import { loadSite, clearCache, FEATURES, SOON, DEFAULTS, CATS, SUBJECTS, TONES, PLACES, BASE } from '../lib/site.js';

const API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyCodtelMBohZO8VRabyv1XkxcZKR5cyqTo'; // Firebase 웹 설정값(공개값, src/firebase-config.js와 같음)
const ADMINS = String(process.env.ADMIN_EMAILS || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
const tries = new Map();

async function whoIs(req) {
  const h = String(req.headers.authorization || '');
  const idToken = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!idToken || idToken.length > 4000) return null;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!r.ok) return null;
  const u = ((await r.json()).users || [])[0];
  return u && u.email ? String(u.email).toLowerCase() : null;
}

const str = (v, n = 200) => (v == null ? '' : String(v).trim().slice(0, n));
const pick = (v, list, def) => (list.includes(v) ? v : def);
const ids = (v, n) => (Array.isArray(v) ? [...new Set(v.map((x) => str(x, 40)).filter(Boolean))].slice(0, n) : []);
const isUrl = (u) => !u || /^\/img\/[\w/.-]+$/.test(u) || /^https:\/\/[\w.-]+\.public\.blob\.vercel-storage\.com\/[\w/.%-]+$/.test(u) || /^https:\/\/images\.metmuseum\.org\//.test(u);

function cleanWork(w) {
  const price = w.price === '' || w.price == null ? null : Math.round(Number(w.price));
  return {
    id: str(w.id, 40), title: str(w.title, 80), artist: str(w.artist, 40), year: str(w.year, 20),
    medium: pick(w.medium, CATS, '기타'), catEtc: str(w.catEtc, 30), mat: str(w.mat, 80), size: str(w.size, 60),
    subject: pick(w.subject, SUBJECTS, '사물'), tone: pick(w.tone, TONES, '고요한 톤'), place: pick(w.place, PLACES, '거실'),
    price: Number.isFinite(price) && price >= 0 ? price : null,
    status: pick(w.status, ['sale', 'sold', 'hidden'], 'sale'), badge: pick(w.badge, ['ai', 'human', 'none'], 'none'),
    home: w.home !== false, rec: !!w.rec, note: str(w.note, 120), intro: str(w.intro, 2000),
    img: isUrl(w.img) ? str(w.img, 400) : '', ar: /^\d{2,5} \/ \d{2,5}$/.test(String(w.ar || '')) ? w.ar : '4 / 5',
    ai: w.badge === 'ai', updatedAt: new Date()
  };
}

function cleanSettings(s) {
  const f = {}; FEATURES.forEach(([k]) => { f[k] = !(s.features && s.features[k] === false); });
  const n = s.nums || {};
  const num = (v, lo, hi, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
  const hero = (Array.isArray(s.hero) ? s.hero : DEFAULTS.hero).slice(0, 6).map((h, i) => ({
    id: str(h.id, 20) || 'b' + i, show: !!h.show, who: str(h.who, 30), title: str(h.title, 80), desc: str(h.desc, 200),
    btn: str(h.btn, 40), to: pick(h.to, ['taste', 'artist', 'cur'], 'taste'), work: str(h.work, 40)
  }));
  return {
    features: f, nums: { show: num(n.show, 1, 12, 6), maxPerArtist: num(n.maxPerArtist, 1, 6, 2), minResult: num(n.minResult, 0, 6, 3) },
    curated: ids(s.curated, 12), curFrom: str(s.curFrom, 10), curTo: str(s.curTo, 10), quiz: ids(s.quiz, 12), weekly: ids(s.weekly, 6), hero, updatedAt: new Date()
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0];
  const now = Date.now(), t = (tries.get(ip) || []).filter((x) => now - x < 60000);
  if (t.length > 120) return res.status(429).json({ error: '잠시 후 다시 해 주세요' });
  t.push(now); tries.set(ip, t); if (tries.size > 2000) tries.clear();
  if (!ADMINS.length) return res.status(503).json({ error: 'no_admin', message: '관리자 이메일(ADMIN_EMAILS)이 아직 설정되지 않았어요' });
  const email = await whoIs(req).catch(() => null);
  if (!email) return res.status(401).json({ error: 'login', message: '다시 로그인해 주세요' });
  if (!ADMINS.includes(email)) return res.status(403).json({ error: 'not_admin', message: '관리자로 등록된 계정이 아니에요' });
  if (!ready()) return res.status(503).json({ error: 'no_store', message: '저장소(FIREBASE_SA)가 연결되지 않았어요' });

  const b = req.body || {};
  try {
    if (b.action === 'load') {
      const { settings, all } = await loadSite({ fresh: true });
      return res.status(200).json({ email, settings, works: all, baseIds: BASE.map((w) => w.id), features: FEATURES, soon: SOON, lists: { CATS, SUBJECTS, TONES, PLACES }, blob: !!process.env.BLOB_READ_WRITE_TOKEN });
    }
    if (b.action === 'saveWork') {
      const w = cleanWork(b.work || {});
      if (!w.title || !w.artist) return res.status(400).json({ error: '작품명과 작가명을 입력해 주세요' });
      if (!/^[\w-]{2,40}$/.test(w.id)) w.id = 'n' + now.toString(36);
      await setDoc('works_admin/' + w.id, w);
      clearCache();
      return res.status(200).json({ ok: true, id: w.id });
    }
    if (b.action === 'deleteWork') {
      const id = str(b.id, 40);
      if (!/^[\w-]{2,40}$/.test(id)) return res.status(400).json({ error: 'bad_id' });
      const old = (await getDoc('works_admin/' + id)) || {};
      await setDoc('works_admin/' + id, { ...old, id, deleted: true, updatedAt: new Date() });
      clearCache();
      return res.status(200).json({ ok: true });
    }
    if (b.action === 'saveSettings') {
      await setDoc('admin/settings', cleanSettings(b.settings || {}));
      clearCache();
      return res.status(200).json({ ok: true });
    }
    if (b.action === 'upload') {
      if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: 'no_blob', message: '이미지 저장소(Vercel Blob)가 연결되지 않았어요' });
      const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ''));
      if (!m) return res.status(400).json({ error: 'JPG·PNG·WEBP 이미지만 올릴 수 있어요' });
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 3.5 * 1024 * 1024) return res.status(413).json({ error: '이미지가 너무 커요(3.5MB 이하)' });
      const name = 'works/' + (str(b.id, 40).replace(/[^\w-]/g, '') || 'new') + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
      const out = await put(name, buf, { access: 'public', contentType: 'image/' + m[1], addRandomSuffix: true });
      return res.status(200).json({ ok: true, url: out.url });
    }
    return res.status(400).json({ error: 'unknown_action' });
  } catch (e) {
    console.warn('[admin]', e.message);
    return res.status(502).json({ error: '저장 중 문제가 생겼어요. 다시 해 주세요', detail: e.message });
  }
}
