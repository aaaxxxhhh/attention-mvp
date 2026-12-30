// 로그인 확인 공통(2026-12-30): 화면이 보낸 Firebase 로그인 토큰을 Google 로그인 서버(accounts:lookup)로 확인
// 돌려주는 값: { uid, email } 또는 null(토큰 없음·만료·위조)
const API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyCodtelMBohZO8VRabyv1XkxcZKR5cyqTo'; // Firebase 웹 설정값(공개값, src/firebase-config.js와 같음)

export async function whoIs(req) {
  const h = String(req.headers.authorization || '');
  const idToken = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!idToken || idToken.length > 4000) return null;
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }) });
    if (!r.ok) return null;
    const u = ((await r.json()).users || [])[0];
    return u && u.localId ? { uid: u.localId, email: String(u.email || '').toLowerCase() } : null;
  } catch { return null; }
}
