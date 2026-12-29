// Firestore 서버 쓰기(서비스 계정) — 외부 패키지 없이 Google OAuth 토큰을 직접 받아 REST로 저장
// 환경 변수 FIREBASE_SA: Firebase 콘솔 → 프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성으로 받은 JSON 전체
// 키가 없으면 ready() = false → 저장을 건너뜀(사이트 동작에는 영향 없음)
import crypto from 'node:crypto';

let sa = null;
try { sa = process.env.FIREBASE_SA ? JSON.parse(process.env.FIREBASE_SA) : null; } catch { sa = null; }
let cached = { token: null, exp: 0 };

export const ready = () => !!(sa && sa.client_email && sa.private_key && sa.project_id);

const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');

export async function token() {
  const now = Math.floor(Date.now() / 1000);
  if (cached.token && cached.exp - 60 > now) return cached.token;
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const body = b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = crypto.createSign('RSA-SHA256').update(`${head}.${body}`).sign(sa.private_key.replace(/\\n/g, '\n'), 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` })
  });
  if (!r.ok) throw new Error('token ' + r.status);
  const j = await r.json();
  cached = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return cached.token;
}

// JS 값 → Firestore REST 값
function val(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(val) } };
  if (typeof v === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } };
  return { stringValue: String(v) };
}

// collection에 문서 1개 추가(문서 ID 자동)
export async function add(collection, data) {
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${collection}`;
  const r = await fetch(url, {
    method: 'POST', headers: { authorization: 'Bearer ' + (await token()), 'content-type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) })
  });
  if (!r.ok) throw new Error('firestore ' + r.status);
}

// Firestore REST 값 → JS 값
export function unval(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(unval);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unval(x)]));
  return null;
}
// 여러 문서를 요청 1번에 저장(문서 ID 지정). docs: [{ id, data }]
export async function addMany(collection, docs) {
  const db = `projects/${sa.project_id}/databases/(default)`;
  const writes = docs.map(({ id, data }) => ({ update: { name: `${db}/documents/${collection}/${id}`, fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }, currentDocument: { exists: false } }));
  const r = await fetch(`https://firestore.googleapis.com/v1/${db}/documents:commit`, {
    method: 'POST', headers: { authorization: 'Bearer ' + (await token()), 'content-type': 'application/json' }, body: JSON.stringify({ writes })
  });
  if (!r.ok) throw new Error('firestore ' + r.status);
}
const base = () => `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`;
// date 칸(YYYY-MM-DD, 한국 시간)이 from~to 사이인 문서 목록
export async function listByDate(collection, from, to) {
  const where = { compositeFilter: { op: 'AND', filters: [
    { fieldFilter: { field: { fieldPath: 'date' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: from } } },
    { fieldFilter: { field: { fieldPath: 'date' }, op: 'LESS_THAN_OR_EQUAL', value: { stringValue: to } } }] } };
  const r = await fetch(base() + ':runQuery', { method: 'POST', headers: { authorization: 'Bearer ' + (await token()), 'content-type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where } }) });
  if (!r.ok) throw new Error('query ' + r.status);
  return (await r.json()).filter((x) => x.document).map((x) => ({ name: x.document.name, ...unval({ mapValue: { fields: x.document.fields } }) }));
}
export async function remove(name) {
  const r = await fetch('https://firestore.googleapis.com/v1/' + name, { method: 'DELETE', headers: { authorization: 'Bearer ' + (await token()) } });
  if (!r.ok) throw new Error('delete ' + r.status);
}

// ---- 관리자 페이지용(2026-12-29): 문서 1개 읽기·통째로 저장·컬렉션 전체 읽기·삭제 ----
const fieldsOf = (data) => Object.fromEntries(Object.entries(data).filter(([, x]) => x !== undefined).map(([k, x]) => [k, val(x)]));
// path 예: 'admin/settings' → 없으면 null
export async function getDoc(path) {
  const r = await fetch(`${base()}/${path}`, { headers: { authorization: 'Bearer ' + (await token()) } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('get ' + r.status);
  const j = await r.json();
  return unval({ mapValue: { fields: j.fields || {} } });
}
// 문서를 data로 통째로 바꿈(없으면 만듦)
export async function setDoc(path, data) {
  const r = await fetch(`${base()}/${path}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + (await token()), 'content-type': 'application/json' },
    body: JSON.stringify({ fields: fieldsOf(data) }) });
  if (!r.ok) throw new Error('set ' + r.status);
}
export async function listDocs(collection) {
  const out = [];
  let page = '';
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`${base()}/${collection}?pageSize=300${page ? '&pageToken=' + encodeURIComponent(page) : ''}`, { headers: { authorization: 'Bearer ' + (await token()) } });
    if (!r.ok) throw new Error('list ' + r.status);
    const j = await r.json();
    (j.documents || []).forEach((d) => out.push(unval({ mapValue: { fields: d.fields || {} } })));
    if (!j.nextPageToken) break;
    page = j.nextPageToken;
  }
  return out;
}
export async function deleteDoc(path) {
  const r = await fetch(`${base()}/${path}`, { method: 'DELETE', headers: { authorization: 'Bearer ' + (await token()) } });
  if (!r.ok && r.status !== 404) throw new Error('delete ' + r.status);
}
