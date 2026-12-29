// 테스트 데이터: 취향 진단 9점은 The Met 공개 소장품(CC0, 2026-12-28), 추천 후보는 가상 작가 테스트 작품(AI 이미지·판매하지 않음, 2026-12-29). 장소·톤은 큐레이터 판단값
// 작품 원본 목록은 scripts/met-works.tsv, 생성은 scripts/gen-works.mjs
import { WORKS } from './works.js';

// 취향 진단 9점: 재료·주제·톤이 고루 섞이도록 고름. 추천 후보에서는 빠짐(고른 작품이 그대로 추천되지 않게)
const QUIZ_IDS = ['m436535', 'm39799', 'm42301', 'm11121', 'm437881', 'm283626', 'm50486', 'm438417', 'm436964'];
const byId = Object.fromEntries(WORKS.map((w) => [w.id, w]));
export const QUIZ = QUIZ_IDS.map((id, i) => ({ ...byId[id], id: 'q' + (i + 1) }));

// 추천 후보: 가상 작가 테스트 작품만 (status: sale | sold). The Met 작품은 추천 결과에 나오지 않음(2026-12-29)
export const CANDIDATES = WORKS.filter((w) => w.ai && !QUIZ_IDS.includes(w.id));

// 가격이 있는 후보가 하나라도 있을 때만 예산 조건을 씀
export const HAS_PRICE = CANDIDATES.some((c) => Number.isFinite(c.price));

// 이번 주 선정 작품(테스트용): 추천 결과가 0점일 때 대신 보여 줌
export const WEEKLY = ['v101', 'v102', 'v100'];

// 소장품: title(작품 이름)과 source(출처)를 나눠 저장 — AI에는 title만 보냄 (v0.2)
// attention에서 산 작품(후보 id 재사용)과 직접 등록한 작품(진위 미확인) — 테스트용
export const OWNED = [
  { id: 'm438635', title: '테르니 폭포', source: '앱 구매', medium: '유화', subject: '물', tone: '고요한 톤' },
  { id: 'm335190', title: '나무가 있는 풍경', source: '앱 구매', medium: '수채', subject: '숲', tone: '부드러운 톤' },
  { id: 'x01', title: '항구의 새벽', source: '직접 등록', medium: '사진', subject: '바다', tone: '차가운 톤' },
  { id: 'x02', title: '붉은 언덕', source: '직접 등록', medium: '유화', subject: '풍경', tone: '붉은 톤' }
];

// 예산 5단계, 경계 금액은 낮은 구간에 포함 (화면설계 6장)
export const BUDGETS = {
  '150만 원 이하': [0, 150],
  '150만~300만 원': [150.0001, 300],
  '300만~600만 원': [300.0001, 600],
  '600만~1,000만 원': [600.0001, 1000],
  '1,000만 원 초과': [1000.0001, Infinity]
};
