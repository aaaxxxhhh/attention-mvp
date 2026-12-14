// 테스트용 예시 데이터 (실제 작품·작가 아님)
// 취향 진단 9점 (앞 3칸은 이미지) — 시안 C1-01과 같은 구성
export const QUIZ = [
  // 앞 3칸: 모의 테스트용으로 만든 작품 이미지(AI 생성, 실제 작품 아님)
  { id: 'q1', color: '#C9B79C', ar: '4 / 5', medium: '유화', subject: '빛', tone: '따뜻한 톤', img: '/img/alley.jpg' },
  { id: 'q6', color: '#E3D5B8', ar: '4 / 5', medium: '도자', subject: '사물', tone: '밝은 톤', img: '/img/bowl.jpg' },
  { id: 'q8', color: '#B8C4A5', ar: '4 / 5', medium: '수채', subject: '정원', tone: '부드러운 톤', img: '/img/garden.jpg' },
  { id: 'q2', color: '#8FA3B8', ar: '1 / 1', medium: '아크릴', subject: '물', tone: '차가운 톤' },
  { id: 'q3', color: '#D8A48F', ar: '3 / 4', medium: '유화', subject: '풍경', tone: '붉은 톤' },
  { id: 'q4', color: '#6F7F6A', ar: '16 / 11', medium: '혼합재료', subject: '숲', tone: '짙은 톤' },
  { id: 'q5', color: '#A89BB5', ar: '2 / 3', medium: '한국화', subject: '실내', tone: '고요한 톤' },
  { id: 'q7', color: '#7D8C99', ar: '3 / 2', medium: '사진', subject: '바다', tone: '차가운 톤' },
  { id: 'q9', color: '#D9C3C3', ar: '4 / 5', medium: '판화', subject: '인물', tone: '옅은 톤' }
];

// 추천 후보: 큐레이터 선정 작품 (status: sale | sold)
export const CANDIDATES = [
  { id: 'w01', title: '빛의 층위 No.3', artist: '김○○', price: 180, medium: '아크릴', subject: '빛', tone: '따뜻한 톤', place: '거실', color: '#C9B79C', ar: '4 / 5', status: 'sale' },
  { id: 'w02', title: '오후의 창', artist: '정○○', price: 240, medium: '유화', subject: '풍경', tone: '붉은 톤', place: '거실', color: '#D8A48F', ar: '3 / 4', status: 'sale' },
  { id: 'w03', title: '흰 정원', artist: '최○○', price: 160, medium: '사진', subject: '빛', tone: '밝은 톤', place: '침실', color: '#E3D5B8', ar: '1 / 1', status: 'sale' },
  { id: 'w04', title: '겹의 아침', artist: '윤○○', price: 290, medium: '유화', subject: '빛', tone: '부드러운 톤', place: '서재·작업실', color: '#B8C4A5', ar: '16 / 11', status: 'sale' },
  { id: 'w05', title: '머무는 빛', artist: '한○○', price: 210, medium: '아크릴', subject: '빛', tone: '따뜻한 톤', place: '침실', color: '#CDB8A0', ar: '2 / 3', status: 'sale' },
  { id: 'w06', title: '늦은 오후', artist: '서○○', price: 175, medium: '유화', subject: '실내', tone: '따뜻한 톤', place: '거실', color: '#C4A3A3', ar: '4 / 5', status: 'sale' },
  { id: 'w07', title: '물의 기억', artist: '김○○', price: 120, medium: '아크릴', subject: '물', tone: '차가운 톤', place: '사무실', color: '#7D8C99', ar: '3 / 2', status: 'sale' },
  { id: 'w08', title: '파도 연습', artist: '이○○', price: 95, medium: '사진', subject: '바다', tone: '차가운 톤', place: '서재·작업실', color: '#8FA3B8', ar: '3 / 2', status: 'sale' },
  { id: 'w09', title: '숲의 그늘', artist: '박○○', price: 420, medium: '혼합재료', subject: '숲', tone: '짙은 톤', place: '사무실', color: '#6F7F6A', ar: '16 / 11', status: 'sale' },
  { id: 'w10', title: '고요한 방', artist: '문○○', price: 650, medium: '한국화', subject: '실내', tone: '고요한 톤', place: '서재·작업실', color: '#A89BB5', ar: '2 / 3', status: 'sale' },
  { id: 'w11', title: '정원의 오후', artist: '오○○', price: 140, medium: '수채', subject: '정원', tone: '부드러운 톤', place: '침실', color: '#B8C4A5', ar: '3 / 4', status: 'sale' },
  { id: 'w12', title: '작은 빛', artist: '김○○', price: 60, medium: '아크릴', subject: '빛', tone: '밝은 톤', place: '침실', color: '#E3D5B8', ar: '1 / 1', status: 'sold' },
  { id: 'w13', title: '얼굴들', artist: '장○○', price: 85, medium: '판화', subject: '인물', tone: '옅은 톤', place: '서재·작업실', color: '#D9C3C3', ar: '4 / 5', status: 'sale' },
  // v0.2 테스트 데이터 보강: 300만 원 초과 작품 5점(가상)
  { id: 'w14', title: '저녁의 능선', artist: '강○○', price: 380, medium: '유화', subject: '풍경', tone: '붉은 톤', place: '거실', color: '#C98F7A', ar: '16 / 11', status: 'sale' },
  { id: 'w15', title: '깊은 숲길', artist: '류○○', price: 520, medium: '유화', subject: '숲', tone: '짙은 톤', place: '거실', color: '#5F6E58', ar: '3 / 4', status: 'sale' },
  { id: 'w16', title: '먼 바다의 시간', artist: '노○○', price: 340, medium: '사진', subject: '바다', tone: '차가운 톤', place: '서재·작업실', color: '#76889A', ar: '3 / 2', status: 'sale' },
  { id: 'w17', title: '빛이 머문 자리', artist: '배○○', price: 780, medium: '유화', subject: '빛', tone: '따뜻한 톤', place: '거실', color: '#D2B48C', ar: '4 / 5', status: 'sale' },
  { id: 'w18', title: '봄 정원 산책', artist: '송○○', price: 330, medium: '수채', subject: '정원', tone: '부드러운 톤', place: '침실', color: '#C3CFAE', ar: '1 / 1', status: 'sale' },
  // 모의 테스트 작품 3점(이미지 있음, 가상)
  { id: 'w19', title: '골목의 체온', artist: '김○○', price: 220, medium: '유화', subject: '풍경', tone: '따뜻한 톤', place: '거실', color: '#C98F7A', ar: '4 / 5', status: 'sale', img: '/img/alley.jpg' },
  { id: 'w20', title: '숨 쉬는 그릇', artist: '이○○', price: 85, medium: '도자', subject: '사물', tone: '밝은 톤', place: '서재·작업실', color: '#E3D5B8', ar: '4 / 5', status: 'sale', img: '/img/bowl.jpg' },
  { id: 'w21', title: '물결 사이 정원', artist: '박○○', price: 140, medium: '수채', subject: '정원', tone: '부드러운 톤', place: '침실', color: '#B8C4A5', ar: '4 / 5', status: 'sale', img: '/img/garden.jpg' }
];

// 이번 주 선정 작품(테스트용): 추천 결과가 0점일 때 대신 보여 줌
export const WEEKLY = ['w01', 'w04', 'w15'];

// 소장품: title(작품 이름)과 source(출처)를 나눠 저장 — AI에는 title만 보냄 (v0.2)
// attention에서 산 작품(후보 id 재사용)과 직접 등록한 작품(진위 미확인) — 테스트용
export const OWNED = [
  { id: 'w07', title: '물의 기억', source: '앱 구매', medium: '아크릴', subject: '물', tone: '차가운 톤' },
  { id: 'w11', title: '정원의 오후', source: '앱 구매', medium: '수채', subject: '정원', tone: '부드러운 톤' },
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
