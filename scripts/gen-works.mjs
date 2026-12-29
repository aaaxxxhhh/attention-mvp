// The Met 공개 소장품(CC0) 테스트 작품 목록 생성: scripts/met-works.tsv + met-images.json → lib/works.js(서버) · src/works.js(화면)
// 실행: node scripts/gen-works.mjs  (데이터를 고친 뒤 다시 실행. npm run build가 두 파일이 같은지 점검)
import { readFileSync, writeFileSync } from 'node:fs';
const IMG = JSON.parse(readFileSync('scripts/met-images.json', 'utf8'));
const [head, ...rows] = readFileSync('scripts/met-works.tsv', 'utf8').trim().split('\n').map((l) => l.split('\t'));
const TONE_BG = { '따뜻한 톤': '#C9A882', '밝은 톤': '#E3D9C4', '부드러운 톤': '#CBC3B2', '차가운 톤': '#8FA3B8', '붉은 톤': '#C98F7A', '짙은 톤': '#4E4A42', '고요한 톤': '#A7ADA5', '옅은 톤': '#E6E0D4' };
export const works = rows.map((r) => {
  const o = Object.fromEntries(head.map((h, i) => [h, r[i]]));
  const [path, dim] = IMG[o.id] || [];
  if (!path) throw new Error('이미지 없음: ' + o.id);
  const [w, h] = dim.split('x');
  return {
    id: 'm' + o.id, title: o.title, artist: o.artist, year: o.year, medium: o.cat, mat: o.mat, size: o.size,
    subject: o.subject, tone: o.tone, place: o.place, price: o.price ? Number(o.price) : null, status: 'sale', // The Met 작품은 실제 판매가가 없어 가격을 비움(2026-12-28)
    color: TONE_BG[o.tone] || '#D8D6D0', ar: `${w} / ${h}`,
    img: 'https://images.metmuseum.org/CRDImages/' + path, src: 'https://www.metmuseum.org/art/collection/search/' + o.id
  };
});
// 가상 작가 테스트 작품(2026-12-29): scripts/our-works.tsv, 이미지 src/img/w/(AI로 만든 이미지·가상 작가, 판매하지 않음). 가격은 작가별 호당 기준(목표 가설, 검증 전)
const [oh, ...orows] = readFileSync('scripts/our-works.tsv', 'utf8').trim().split('\n').map((l) => l.split('\t'));
const ours = orows.map((r) => {
  const o = Object.fromEntries(oh.map((h, i) => [h, r[i]]));
  return {
    id: o.id, title: o.title, artist: o.artist, year: o.year, medium: o.cat, mat: o.mat, size: o.size,
    subject: o.subject, tone: o.tone, place: o.place, price: Number(o.price), status: 'sale', ai: true,
    color: TONE_BG[o.tone] || '#D8D6D0', ar: o.ar, img: '/img/w/' + o.id + '.jpg'
  };
});
works.unshift(...ours);
const body = JSON.stringify(works, null, 0).replace(/},{/g, '},\n{');
const note = '// 자동 생성 파일(scripts/gen-works.mjs) — 직접 고치지 않음. v… = 가상 작가 테스트 작품(AI 이미지, 판매하지 않음, 가격은 목표 가설), m… = The Met 공개 소장품(CC0, 가격 없음)\n';
writeFileSync('lib/works.js', note + 'export const WORKS = ' + body + ';\n');
writeFileSync('src/works.js', note + 'window.ATTN_WORKS = ' + body + ';\n');
console.log('작품 ' + works.length + '점 생성');
