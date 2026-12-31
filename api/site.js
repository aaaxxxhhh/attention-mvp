// 고객 화면용 사이트 데이터(2026-12-29): 작품 목록(숨김 제외) + 관리자 페이지 설정(기능·선정·배너)
// 저장값이 없거나 읽기에 실패하면 기본값. 20초 서버 캐시 + 브라우저/CDN 짧은 캐시
import { loadSite, publicWorks, FEATURES } from '../lib/site.js';
export default async function handler(req, res) {
  const { settings, all, source } = await loadSite();
  const s = settings;
  res.setHeader('cache-control', 'public, s-maxage=15, stale-while-revalidate=60');
  res.status(200).json({
    source,
    works: publicWorks(all),
    settings: { features: Object.fromEntries(FEATURES.map(([k]) => [k, s.features[k] !== false])), curated: s.curated, quiz: s.quiz, hero: s.hero, artists: s.artists || {} }
  });
}
