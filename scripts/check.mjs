// 배포 전 점검: 서버 코드 문법 확인 + 화면 파일 존재 확인 (npm run build)
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
const files = [...readdirSync('api').map((f) => 'api/' + f), ...readdirSync('lib').map((f) => 'lib/' + f), 'src/app.js', 'src/admin.js', 'src/boot.js'];
for (const f of files) execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
for (const f of ['src/index.html', 'src/styles.css', 'src/admin.html', 'src/admin.css']) if (!existsSync(f)) { console.error('없음: ' + f); process.exit(1); }
// 테스트 작품 목록: 서버(lib/works.js)와 화면(src/works.js)이 같은 데이터인지 확인
import { readFileSync } from 'node:fs';
const body = (f) => readFileSync(f, 'utf8').split('\n').slice(1).join('\n').replace(/^export const WORKS = |^window\.ATTN_WORKS = /, '');
if (body('lib/works.js') !== body('src/works.js')) { console.error('lib/works.js와 src/works.js가 다름: node scripts/gen-works.mjs 실행'); process.exit(1); }
console.log(`점검 통과: ${files.length}개 파일`);
