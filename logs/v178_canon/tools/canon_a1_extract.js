// D-CANON A1 목록화 도구(D-CANON r1 §4 A1, 사용자 결정 2026-12-01 CA-1 · CA-S). 읽기 전용: 게임 파일을 vm 에 올려 데이터만 읽고, 소스에서 사용 위치를 찾는다.
// 출력: Markdown(표준 출력). 게임 상태 · 난수 · 파일 변경 없음. 사용: node logs/v178_canon/tools/canon_a1_extract.js [게임 폴더] > 출력.md
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..'));
const FILES = ['data.js', 'events.js', 'core/aging.js', 'core/growth.js', 'core/relations.js', 'core/items.js', 'core/recruit.js', 'core/lineage.js', 'script.js'];
const SRC = Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')]));
const el = () => ({ style: {}, kids: [], dataset: {}, classList: { add() {}, remove() {}, contains() { return false; } }, addEventListener() {}, appendChild(c) { this.kids.push(c); return c; }, querySelectorAll() { return []; }, scrollIntoView() {} });
const ctx = vm.createContext({ document: { getElementById: () => el(), createElement: el, querySelectorAll: () => [] }, window: { scrollTo() {} }, setTimeout() {}, clearTimeout() {}, console, Math });
vm.runInContext(FILES.map(f => SRC[f].join('\n')).join('\n;\n'), ctx);
const G = c => vm.runInContext(c, ctx);
const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
// 사용 위치: 따옴표로 감싼 id 또는 객체 키 "id:" 형태. 주석만 있는 줄은 따로 표시(주석)한다.
function uses(id) {
  const re = new RegExp(`(['"\`])${id}\\1|(^|[\\s{,])${id}\\s*:`), out = [];
  for (const f of FILES) SRC[f].forEach((l, i) => { if (re.test(l)) out.push(`${f}:${i + 1}${/^\s*\/\//.test(l) ? '(주석)' : ''}`); });
  return out;
}
function defLine(name) {   // 함수 · 상수 정의 줄
  const re = new RegExp(`^\\s*(function ${name}\\b|const ${name}\\b|let ${name}\\b)|^\\s*function ${name}\\(|\\bfunction ${name}\\(`);
  for (const f of FILES) { const i = SRC[f].findIndex(l => re.test(l)); if (i >= 0) return `${f}:${i + 1}`; }
  const key = new RegExp(`^\\s*${name}\\s*:`);   // 데이터 키(data.js 등)
  for (const f of FILES) { const i = SRC[f].findIndex(l => key.test(l)); if (i >= 0) return `${f}:${i + 1}(데이터 키)`; }
  return '(없음)';
}
const md = [];
const head = ['# CANON_REGISTRY r1 — A1 기계 추출부(자동 생성)', '', `- 생성: canon_a1_extract.js · 게임 폴더 커밋 ${process.env.CANON_COMMIT || '(미기록)'}`, '- 읽기 전용 추출. 데이터 · 코드 변경 없음. 등급 열은 A1 단계에서 모두 **미확인**이다(원작 권 · 장 근거 확인 전, D-CANON r1 §3).', '- 사용 위치는 문자열 일치(`\'id\'` · `"id"` · `id:`)로 찾았다. 같은 철자의 다른 뜻도 포함될 수 있다(사람 확인 필요).', ''];
md.push(...head);
// C-1 출신지
const origins = G('gachaData.origins'), MO = G('MODS.origins'), FB = G('FAMILIA_BIAS'), REG = G('REGION_IDS');
md.push('## C-1 출신지(data.js origins)', '', `- 항목 수: ${origins.length}(D-CANON r1 §2 표의 "9"는 오기 — 실제 ${origins.length}). 지역 id 목록 REGION_IDS 와 같음: ${JSON.stringify(origins.map(o => o.id)) === JSON.stringify(REG)}`, '',
  '| id | 이름 | 출생 가중치 | 설명(게임 문구) | 능력치 보정(MODS.origins) | 파밀리아 편향(FAMILIA_BIAS) | 사용 위치 | 등급 |', '|---|---|---|---|---|---|---|---|');
origins.forEach(o => { const u = uses(o.id); md.push(`| ${o.id} | ${esc(o.label)} | ${o.weight} | ${esc(o.desc)} | ${esc(JSON.stringify((MO[o.id] || {}).fx || {}))} | ${esc(JSON.stringify(FB[o.id] || {}))} | ${u.length}곳: ${u.join(', ')} | 미확인 |`); });
md.push('', `- 정의 위치: gachaData.origins ${defLine('gachaData')} · MODS.origins events.js · FAMILIA_BIAS ${defLine('FAMILIA_BIAS')} · REGION_IDS ${defLine('REGION_IDS')}`, '');
// C-3 파밀리아
const fams = G('gachaData.familias'), MF = G('MODS.familias'), HOME = G('FAMILIA_HOME'), DF = G('DEFAULT_FALNA');
md.push('## C-3 파밀리아(data.js familias · events.js MODS.familias · FAMILIA_HOME)', '', `- 항목 수: ${fams.length}(무소속 civilian 포함). 기본 팔나 예정 나이 DEFAULT_FALNA = ${JSON.stringify(DF)}(${defLine('DEFAULT_FALNA')})`, '',
  '| id | 이름 | 가중치 | 종류 | 설명(게임 문구) | 모험 파밀리아(adv) | 팔나 예정 나이 | 입단 보정 fx | 본거지(FAMILIA_HOME) | 사용 위치 | 등급 |', '|---|---|---|---|---|---|---|---|---|---|---|');
fams.forEach(f => { const m = MF[f.id] || {}; const u = uses(f.id);
  md.push(`| ${f.id} | ${esc(f.label)} | ${f.weight} | ${f.kind}${f.official ? ' · official' : ''} | ${esc(f.desc)} | ${f.id === 'civilian' ? '—' : (m.adv ? '예' : '아니오')} | ${f.id === 'civilian' ? '—' : JSON.stringify(m.falna || DF) + (m.falna ? '(개별)' : '(기본)')} | ${esc(JSON.stringify(m.fx || {}))} | ${f.id in HOME ? String(HOME[f.id]) : '—'} | ${u.length}곳: ${u.join(', ')} | 미확인 |`); });
md.push('', `- 정의 위치: MODS.familias events.js · FAMILIA_HOME ${defLine('FAMILIA_HOME')} · PARENT_FAMILIA_BIAS ${defLine('PARENT_FAMILIA_BIAS')}`, '');
// C-5 팔나 규칙(경로 단위). 규칙 설명은 현재 코드 동작을 그대로 적은 것이다(원작 주장 아님).
const RULES = [
  ['C5-01', '입단', '파밀리아 입단 시 소속 기록 · 팔나 예정 나이(falnaAt) 추첨 · 수여 대기 표지 확인', ['rollFamilia', 'rollFamiliaBody', 'markFalnaDue']],
  ['C5-02', '수여 예정 나이', 'DEFAULT_FALNA [12,18], 타케미카즈치만 [5,10]. 입단 나이가 더 많으면 입단 나이', ['DEFAULT_FALNA', 'rollFamiliaBody']],
  ['C5-03', '수여 대기', '예정 나이에 도달하면 바로 주지 않고 대기 표지(falnaOfferPending)만 남긴다', ['markFalnaDue', 'markFalnaDueBody', 'falnaOfferValid']],
  ['C5-04', '수여 결정 카드', '대기 표지가 유효하면 그해 사건 대신 falna_offer 카드(받는다 · 거절한다). 자동 진행은 받는다', ['falnaOfferEvent', 'nextYear', 'applyFalnaChoice']],
  ['C5-05', '수여', '팔나 플래그 · 이력 · Lv.1(재취득은 이전 레벨) · 잠재력 이월 · 변환', ['checkFalna', 'checkFalnaBody']],
  ['C5-06', '거절', 'falnaAt 해제 · falna_declined · 역할 protected', ['applyFalnaChoice']],
  ['C5-07', '재요청', 'falna_request 사건(거절 이력 · 소속 · 팔나 없음 조건) → 그해 수여', ['applyFalnaChoice']],
  ['C5-08', '비모험 파밀리아 수여', '데메테르 · 미아흐도 입단자에게 수여(P-8 에서 30% 추첨 제거)', ['rollFamiliaBody']],
  ['C5-09', '팔나 상태 판정', 'none / active / unbound / sealed(이력으로 유도)', ['deriveFalnaState', 'deriveFalnaHolder', 'hasFalna']],
  ['C5-10', '소속 종료 뒤 팔나 상태', '탈퇴(팔나 유지 · 소속 없음)는 unbound, 소속 해제(dropFamilia · 신의 귀환)는 sealed 로 유도. 이력으로 판정', ['applyEffects', 'deriveFalnaState']],
  ['C5-11', '개종(컨버전) 대기', 'active → unbound(탈퇴) · sealed(해제) 전이 때 개종 대기 기록, 다시 active 가 되면 해제', ['updateConversionPending']],
  ['C5-12', '능력치 5종 · 랭크', '힘 · 내구 · 기교 · 민첩 · 마력, 수치 → 랭크 문자', ['ABIL', 'rankOf']],
  ['C5-13', '엑세리아 변환', '엑세리아를 종족 편향에 따라 능력치로 변환', ['convertExp', 'convertExcelia']],
  ['C5-14', '팔나 전 잠재력', '팔나 전 활동은 잠재력으로 쌓이고 수여 때 일부 이월', ['carryPotential', 'yearlyActivity']],
  ['C5-15', '레벨업', '위업(feat) ≥ 현재 레벨 · 최고 능력치 ≥ LEVELUP_ABIL → 레벨 +1, 능력치 0 으로 초기화, 숨은 수치 누적', ['tryLevelUp', 'LEVELUP_ABIL', 'MAX_LEVEL']],
  ['C5-16', '이명', 'Lv.2 이상에서 신회 이명', ['pickAlias']],
  ['C5-17', '노화 억제', '팔나 보유 시 노화율 1 − 0.15 × 레벨(하한 0.1)', ['getFinalAgingRate']],
  ['C5-18', '발전 어빌리티', '정의만 있고 습득 비활성(가중치 미정)', ['devAbilities', 'devAbilityAcquisitionEnabled']],
];
md.push('## C-5 팔나 · 레벨 · 능력치 · 이명 규칙(경로 단위)', '', '- 설명은 **현재 게임 코드의 동작**을 적은 것이며, 원작 주장이 아니다. QA 지시대로 falnaAt 값만이 아니라 입단 → 수여 대기 → 수여 · 거절 · 재요청 → 상태 판정 경로를 모두 적었다.', '',
  '| 번호 | 규칙 | 현재 게임 동작 | 코드 위치 | 등급 |', '|---|---|---|---|---|');
RULES.forEach(([id, name, desc, anchors]) => md.push(`| ${id} | ${name} | ${esc(desc)} | ${anchors.map(a => `${a} ${defLine(a)}`).join(' · ')} | 미확인 |`));
const ev = G("EVENTS.filter(e => /falna/.test(e.id)).map(e => e.id)");
md.push('', `- 팔나 관련 사건 id: ${ev.join(', ')} · 사건 총수 ${G('EVENTS.length')}`, '');
process.stdout.write(md.join('\n') + '\n');
