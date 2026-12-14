// 배포 전 점검: 서버 코드 문법 확인 + 화면 파일 존재 확인 (npm run build)
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
const files = [...readdirSync('api').map((f) => 'api/' + f), ...readdirSync('lib').map((f) => 'lib/' + f), 'src/app.js'];
for (const f of files) execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
for (const f of ['src/index.html', 'src/styles.css']) if (!existsSync(f)) { console.error('없음: ' + f); process.exit(1); }
console.log(`점검 통과: ${files.length}개 파일`);
