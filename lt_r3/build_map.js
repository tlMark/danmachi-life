// LT-R3 게임판(build) 찾기: 받은 기록의 build(12자리)가 어느 커밋의 게임 파일인지 git 기록에서 찾아 그 파일을 임시 폴더에 꺼낸다.
// build 계산은 lt_collect.js buildId() 와 같다: LT_CONFIG.files 순서대로 `파일명 + "\n" + 내용` 을 "\n\u0000\n" 로 이어 SHA-256 앞 12자리.
//   브라우저 fetch().text() 는 UTF-8 BOM 을 떼므로 여기서도 뗀다. 파일 목록은 그 커밋의 lt_collect.js 에 적힌 것을 쓴다.
// 대상: --first-parent 로 거슬러 올라가며 lt_collect.js 가 있는 커밋까지(배포는 main 의 첫 부모 줄에서만 일어난다).
// 이 파일은 게임 고유 운영 도구다(원작 무관). 게임 파일을 바꾸지 않는다.
'use strict';
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs'), path = require('path'), os = require('os');

const git = (repo, args, opts = {}) => execFileSync('git', args, Object.assign({ cwd: repo, maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] }, opts));
const stripBom = t => (t.charCodeAt(0) === 0xfeff ? t.slice(1) : t);

function filesListFrom(ltCollectSrc) {
  const m = /files:\s*Object\.freeze\(\[([^\]]*)\]\)/.exec(ltCollectSrc || '');
  if (!m) return null;
  return [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
}
function buildIdOf(files, readText) {
  const parts = files.map(f => f + '\n' + stripBom(readText(f)));
  return crypto.createHash('sha256').update(parts.join('\n\u0000\n'), 'utf8').digest('hex').slice(0, 12);
}
function buildIdOfDir(dir) {
  const files = filesListFrom(fs.readFileSync(path.join(dir, 'lt_collect.js'), 'utf8'));
  if (!files) throw new Error('lt_collect.js 에서 파일 목록을 읽지 못함: ' + dir);
  return buildIdOf(files, f => fs.readFileSync(path.join(dir, f), 'utf8'));
}
function showText(repo, commit, f) { return git(repo, ['show', `${commit}:${f}`]).toString('utf8'); }

// ref 에서 첫 부모 줄을 따라 build → 커밋 표를 만든다(같은 build 는 가장 최근 커밋 하나).
function scanBuilds(repo, ref, maxCommits = 2000) {
  const list = git(repo, ['rev-list', '--first-parent', `--max-count=${maxCommits}`, ref]).toString().trim().split('\n').filter(Boolean);
  const map = new Map();
  for (const c of list) {
    let lt;
    try { lt = showText(repo, c, 'lt_collect.js'); } catch (_) { break; }   // lt_collect.js 가 없던 때부터는 수집 기록이 있을 수 없다
    const files = filesListFrom(lt);
    if (!files) continue;
    let id;
    try { id = buildIdOf(files, f => showText(repo, c, f)); } catch (_) { continue; }
    if (!map.has(id)) map.set(id, c);
  }
  return map;
}
// 커밋의 게임 파일을 임시 폴더에 꺼낸다(git archive — 작업 트리는 건드리지 않음).
function materialize(repo, commit, into) {
  const dir = into || fs.mkdtempSync(path.join(os.tmpdir(), 'lt-build-'));
  const files = filesListFrom(showText(repo, commit, 'lt_collect.js')) || [];   // 게임 파일만(빌드 명령이 올리는 것과 같은 범위)
  const tar = git(repo, ['archive', '--format=tar', commit, '--', ...files]);
  execFileSync('tar', ['-x', '-C', dir], { input: tar, maxBuffer: 1 << 28 });
  return dir;
}
module.exports = { filesListFrom, buildIdOf, buildIdOfDir, scanBuilds, materialize };
