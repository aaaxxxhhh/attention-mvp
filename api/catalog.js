// 취향 진단용 예시 작품 목록 (키 없이 동작)
import { QUIZ, BUDGETS, OWNED } from '../lib/catalog.js';
export default function handler(req, res) {
  res.status(200).json({ quiz: QUIZ, budgets: Object.keys(BUDGETS), owned: OWNED });
}
