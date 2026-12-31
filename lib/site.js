// 사이트 데이터(2026-12-29): 기본 작품 목록(lib/works.js) + 관리자 페이지에서 저장한 값(Firestore)을 합침
// - Firestore admin/settings: 기능 켜고 끄기·추천 숫자·큐레이터 선정·취향 진단·대체 작품·홈 배너
// - Firestore works_admin/{id}: 작품 정보 수정분 또는 새로 등록한 작품(deleted: true면 사이트에서 뺌)
// - 서비스 계정 키(FIREBASE_SA)가 없거나 읽기에 실패하면 기본값으로 동작(사이트는 멈추지 않음)
import { WORKS } from './works.js';
import { ready, getDoc, listDocs } from './firestore-admin.js';

export const CATS = ['유화', '아크릴', '수채', '사진', '한국화', '도자', '판화', '프린트', '기타'];
export const SUBJECTS = ['사물', '풍경', '물', '정원', '인물', '빛', '바다', '숲', '실내'];
export const TONES = ['따뜻한 톤', '밝은 톤', '부드러운 톤', '차가운 톤', '붉은 톤', '짙은 톤', '고요한 톤', '옅은 톤'];
export const PLACES = ['거실', '침실', '서재·작업실', '사무실'];
export const TONE_BG = { '따뜻한 톤': '#C9A882', '밝은 톤': '#E3D9C4', '부드러운 톤': '#CBC3B2', '차가운 톤': '#8FA3B8', '붉은 톤': '#C98F7A', '짙은 톤': '#4E4A42', '고요한 톤': '#A7ADA5', '옅은 톤': '#E6E0D4' };

// 기능 켜고 끄기: [키, 이름, 설명, 기본값, 묶음]
export const FEATURES = [
  ['heroArrows', '배너 넘기기 화살표·막대', '배너가 2개 이상일 때 화살표와 막대로 넘겨요', true, '홈'],
  ['curSection', '이번 주 큐레이터 선정', '홈 위쪽 선정 작품 영역', true, '홈'],
  ['allScroll', '모든 작품 · 이어서 불러오기', '아래로 내리면 8점씩 이어서 보여요. 끄면 처음 12점만 보여요', true, '홈'],
  ['priceSort', '가격 정렬', '높은 가격순 · 낮은 가격순', true, '홈'],
  ['budget', '예산 선택', '5단계 예산, 결과가 적으면 한 단계 넓혀 찾아요', true, '취향 진단 · 추천'],
  ['mats', '재료 선택', '고른 재료와 같으면 추천 점수 +2', true, '취향 진단 · 추천'],
  ['places', '장소 선택', '고른 공간과 같으면 추천 점수 +1', true, '취향 진단 · 추천'],
  ['owned', '소장품 선택', '소장품과 겹치는 작품은 추천의 3분의 1까지 언급', true, '취향 진단 · 추천'],
  ['example', '예시 채우기', '처음 온 고객이 한 번에 체험해 보는 버튼', true, '취향 진단 · 추천'],
  ['aiReason', 'AI 추천 이유', '끄면 규칙 기반 고정 문구로 보여요', true, '취향 진단 · 추천'],
  ['wish', '마이 어텐션 담기', '작품 오른쪽 위 귀퉁이를 눌러 담기', true, '작품 보기 · 마이 어텐션'],
  ['onView', '마이 어텐션 ON', '담은 작품을 벽에 건 것처럼 전체 화면으로 보기', true, '작품 보기 · 마이 어텐션'],
  ['frame', '액자 커스텀', '액자 · 벽 색 바꾸기', true, '작품 보기 · 마이 어텐션'],
  ['inquiry', '구매 문의하기', '로그인한 고객에게 보이고, 누르면 오픈 알림 신청', true, '작품 보기 · 마이 어텐션'],
  ['madeBadge', 'HUMAN MADE · AI MADE 배지', '한 점 보기 · 추천 카드에 표시', true, '작품 보기 · 마이 어텐션'],
  ['aiNote', '가상 작가 안내 문구', 'AI MADE 작품의 한 점 보기 아래 안내 문구', true, '작품 보기 · 마이 어텐션'],
  ['metNote', 'The Met 출처 문구', '이미지·작품 정보: The Met 공개 소장품(CC0)', true, '작품 보기 · 마이 어텐션'],
  ['artistMenu', '작가 소개글 만들기', '메뉴 · 홈 작가 배너에서 들어가는 화면', true, '작가'],
  ['artImgSkip', '작품 이미지 없이 넘어가기', '테스트 기간용. 끄면 작품 이미지를 올려야 질문이 시작돼요(배포 시 끄기)', true, '작가'],
  ['followup', 'AI 꼬리 질문', '작가 답변을 받아 더 깊이 묻는 질문. 끄면 기본 질문만 해요', true, '작가'],
  ['signup', '회원가입 · 로그인', '끄면 로그인 메뉴가 사라져요(담기·구매 문의도 쓸 수 없음)', true, '계정 · 측정'],
  ['consent', '쿠키 동의 배너', '첫 방문 1회 자동으로 열기(맨 아래 쿠키 설정 링크는 늘 남음)', true, '계정 · 측정'],
  ['collect', '이용 기록 저장', "'사이트 개선' 동의한 방문만 Firestore에 저장", true, '계정 · 측정']
];
export const SOON = [
  ['viewSort', '많이 본 순 정렬', '작품별 조회 수를 저장소에 모은 뒤 켤 수 있어요', '홈'],
  ['wishSort', '마이 어텐션 많은 순 정렬', '작품별 담기 수를 저장소에 모은 뒤 켤 수 있어요', '홈'],
  ['search', '검색 엔진 노출', '모든 페이지 설계가 끝나면 코드에서 noindex를 지우고 켜요', '계정 · 측정']
];

export const DEFAULTS = {
  features: Object.fromEntries(FEATURES.map((f) => [f[0], f[3]])),
  nums: { show: 6, maxPerArtist: 2, minResult: 3 },
  curated: ['m436528', 'm437680', 'm56915', 'm910524', 'm11120', 'm438551', 'm40445', 'm261941'],
  curFrom: '', curTo: '',
  quiz: ['m436535', 'm39799', 'm42301', 'm11121', 'm437881', 'm283626', 'm50486', 'm438417', 'm436964'],
  weekly: ['v101', 'v102', 'v100'],
  hero: [
    { id: 'collector', show: true, who: '컬렉터님께', title: '내 취향,\n내가 아는 것보다\n더 깊이', desc: '마음이 가는 작품 3점만 골라 주세요. 그 안에 숨은 취향을 읽고, 내 공간에 어울릴 작품을 찾아 드려요.', btn: '작품 3점 고르고 내 취향 작품 찾기', to: 'taste', work: 'm436528' },
    { id: 'artist', show: true, who: '작가님께', title: '작업 이야기,\n말로는 되는데\n글로는 막막했다면', desc: '대화하듯 질문에 답하면, 작가님의 말 속 이야기를 더 깊이 끌어내 소개글로 완성해요. attention이 고객에게 소개할게요.', btn: '작가님이신가요? 작품 소개하기', to: 'artist', work: 'm56915' },
    { id: 'pick', show: false, who: '이번 주 선정', title: '이번 주,\n큐레이터의 눈길이\n머문 곳', desc: 'attention 큐레이터가 직접 고른 신진 작가의 작품을 가장 먼저 만나보세요.', btn: '이번 주 선정 작품 보기', to: 'cur', work: 'm437680' }
  ]
};

// 기본 작품 → 관리용 칸을 채운 모양
const baseWork = (w) => ({
  ...w,
  catEtc: '', status: 'sale', badge: w.ai ? 'ai' : 'human', home: true, rec: !!w.ai,
  note: w.ai ? 'AI MADE · 가상 작가의 테스트용 작품이며 판매하지 않습니다' : '', intro: '', origin: w.ai ? 'ours' : 'met'
});
export const BASE = WORKS.map(baseWork);
const BASE_BY = Object.fromEntries(BASE.map((w) => [w.id, w]));

let cache = { at: 0, data: null };
export const clearCache = () => { cache = { at: 0, data: null }; };

function mergeSettings(s) {
  const d = DEFAULTS, x = s || {};
  const ids = (v, def) => (Array.isArray(v) ? v.map(String) : def);
  return {
    features: { ...d.features, ...(x.features || {}) },
    nums: { ...d.nums, ...(x.nums || {}) },
    curated: ids(x.curated, d.curated), curFrom: x.curFrom || '', curTo: x.curTo || '',
    quiz: ids(x.quiz, d.quiz), weekly: ids(x.weekly, d.weekly),
    hero: Array.isArray(x.hero) && x.hero.length ? x.hero : d.hero,
    artists: x.artists && typeof x.artists === 'object' ? x.artists : {}, // 작가 기본 정보(이름 → 학력·이력·전시·수상·소장·작가 소개)
    updatedAt: x.updatedAt || null
  };
}

// 기본 작품 + 저장한 수정분 + 새 작품(삭제 표시는 뺌). 결과는 관리자용 전체 목록
function mergeWorks(saved) {
  const byId = { ...BASE_BY };
  const order = BASE.map((w) => w.id);
  (saved || []).forEach((o) => {
    if (!o || !o.id) return;
    if (!byId[o.id]) order.unshift(o.id); // 새 작품은 맨 앞(최근 등록)
    byId[o.id] = { ...(byId[o.id] || {}), ...o };
  });
  return order.map((id) => byId[id]).filter((w) => w && !w.deleted).map((w) => ({
    ...w, price: w.price === '' || w.price == null ? null : Number(w.price),
    color: TONE_BG[w.tone] || w.color || '#D8D6D0', medium: w.medium || '기타'
  }));
}

export async function loadSite({ fresh = false } = {}) {
  if (!fresh && cache.data && Date.now() - cache.at < 20000) return cache.data;
  let settings = null, saved = [], source = 'default';
  if (ready()) {
    try {
      [settings, saved] = await Promise.all([getDoc('admin/settings'), listDocs('works_admin')]);
      source = 'firestore';
    } catch (e) { console.warn('[site]', e.message); }
  }
  const data = { settings: mergeSettings(settings), all: mergeWorks(saved), source };
  cache = { at: Date.now(), data };
  return data;
}

// 고객 화면에 보낼 작품: 숨김 제외, 관리용 칸 정리
const PUBLIC = ['id', 'title', 'artist', 'year', 'medium', 'catEtc', 'mat', 'size', 'subject', 'tone', 'place', 'price', 'status', 'badge', 'home', 'note', 'intro', 'color', 'ar', 'img', 'src', 'ai'];
export const publicWorks = (all) => all.filter((w) => w.status !== 'hidden').map((w) => Object.fromEntries(PUBLIC.filter((k) => w[k] !== undefined).map((k) => [k, w[k]])));

// 추천용: 취향 진단 작품, 추천 후보(판매 중 + 추천 후보 켬 + 진단 작품 아님), 대체 작품
export async function catalog() {
  const { settings, all } = await loadSite();
  const by = Object.fromEntries(all.map((w) => [w.id, w]));
  const quizIds = settings.quiz.filter((id) => by[id]);
  const QUIZ = quizIds.map((id, i) => ({ ...by[id], id: 'q' + (i + 1), ref: id }));
  const CANDIDATES = all.filter((w) => w.rec && w.status !== 'hidden' && !quizIds.includes(w.id)).map((w) => ({ ...w, status: w.status === 'sold' ? 'sold' : 'sale' }));
  return { settings, QUIZ, CANDIDATES, WEEKLY: settings.weekly, HAS_PRICE: CANDIDATES.some((c) => Number.isFinite(c.price)) };
}
