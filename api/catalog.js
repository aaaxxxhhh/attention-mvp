// 취향 진단용 예시 작품 목록 (키 없이 동작). 진단 작품은 관리자 페이지 큐레이터 선정에서 바꿈(2026-12-29)
import { BUDGETS, OWNED } from '../lib/catalog.js';
import { catalog } from '../lib/site.js';
export default async function handler(req, res) {
  const { QUIZ, HAS_PRICE } = await catalog();
  res.setHeader('cache-control', 'public, s-maxage=20, stale-while-revalidate=60');
  res.status(200).json({ quiz: QUIZ, budgets: HAS_PRICE ? Object.keys(BUDGETS) : [], owned: OWNED });
}
