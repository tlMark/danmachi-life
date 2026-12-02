// F1D4A P6 D-ALIAS 이명 시험(설계 D-ALIAS r1 §6 AL-T1 ~ AL-T5 · 구현 r1, 사용자 결정 AL-1 라 · AL-2 가 · AL-3 가 · AL-4 가 · AL-5 · AL-6 가, 2026-12-02).
// 표기: [합성] 상태를 시험이 직접 만든다(실제 생애에서 도달한 상태가 아님). 게임 함수(tryLevelUp · endLife · sealByGodReturn · completeConversion · setJob)는 그대로 부른다.
//       [정적] 데이터 · 소스 검사. [실제 진행] startLife · nextYear 를 실제로 돌린 생애(Mock DOM, 자동 진행 클릭 = 시험 드라이버).
//       48k 실제 생애 관측은 분석 사본(logs/v178_p6/tools)에서 따로 한다.
// 사용: node tests/p6_alias_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);

// 원작 이명 · 원작 몬스터 이름 제외 목록(대조용). 근거 등급: V-34 · V-35 행은 2차 인용(일본어 위키, 미확인), 나머지는 작성자 기억 기반 대조 목록(출처 미검증 · 미확인).
// 이 목록은 "쓰지 않을 말"을 막는 방어용이다. 여기 있다고 원작 확정으로 표기하지 않는다(docs/f1d4a/W-ALIAS_LIST_r1.md §3).
const EXCLUDE = [
  // V-34(벨): 未完の少年(リトル・ルーキー) · 白兎の脚(ラビット・フット) · 獅兎の光(レグルス・アルネ)
  '未完の少年', 'リトル・ルーキー', 'ルーキー', '리틀 루키', '루키', '白兎の脚', 'ラビット・フット', '래빗 풋', '래빗', '獅兎の光', 'レグルス', '레굴루스', '아르네',
  // V-35: 不冷(イグニス) · 剣姫 · 勇者(ブレイバー) · 猛者(おうじゃ)
  '不冷', 'イグニス', '이그니스', '剣姫', '검희', '勇者', 'ブレイバー', '브레이버', '용자', '猛者', 'おうじゃ', '맹자',
  // 작성자 기억 기반(미확인): 원작 인물 이명 · 읽기
  '九魔姫', 'ナイン・ヘル', '나인 헬', '重傑', 'エルガルム', '엘가룸', '凶狼', 'ヴァナルガンド', '바나르간드', '大切断', '대절단', '怒蛇', 'ヨルムガンド', '요르문간드',
  '千の妖精', 'サウザンド・エルフ', '사우전드 엘프', '女神の戦車', 'ヴァナ・フレイア', '바나 프레이야', '白妖の魔杖', 'ヒルドスレイヴ', '힐드슬레이브', '黒妖の魔剣', 'ダインスレイヴ', '다인슬레이브',
  '炎金の四戦士', 'ブリンガル', '브링갈', '麗傑', 'アンティアネイラ', '안티아네이라', '万能者', 'ペルセウス', '페르세우스', '疾風', 'リオン', '질풍', '象神の杖', 'アンクーシャ', '앙쿠샤',
  '超凡夫', 'ハイ・ノービス', '하이 노비스', '単眼の巨師', 'キュクロプス', '키클롭스', '静寂', '정적', '暴喰', '폭식', '絶影', '절영', '太陽の光寵童', 'ポエブス', '포에부스',
  '패왕', '절대악', '미완',
];
// 원작 몬스터 이름(이명 이름으로 쓰지 않음. 설명 문장에서 사건을 가리키는 것은 허용 — 예: hero 설명의 흑룡)
const MONSTERS = ['ジャガーノート', '저거노트', 'ゴライアス', '골리앗', 'ミノタウロス', '미노타우로스', '흑룡'];
// 예전(P6 이전) 레벨 단계 라벨 — 플레이어 이명으로 나오면 안 된다
const OLD_LABELS = ['미완의 일격 (루키)', '절대악 (이그니스/저거노트)', '검희 / 용자', '맹자 / 패왕', '미부여 (Lv.1)'];

// [합성] 팔나 active Lv.lv 모험자(loki). 능력치 abil, 위업 feat
function hero(T, { lv = 1, abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 }, feat = 30, age = 20 } = {}) {
  T.G("document.getElementById('auto').checked = false; startLife()"); const s = T.S(); setAge(s, age); s.hp = 100;
  T.G("S.familia = gachaData.familias.find(f => f.id === 'loki'); if (!S.flags.includes('falna')) S.flags.push('falna'); setJob('adventurer')");
  s.familiaHistory = [{ id: 1, familiaId: 'loki', label: s.familia.label, joinedAt: 15, leftAt: null, leftReason: null, role: 'member', falnaAt: 15 }]; s.nextMembershipId = 2;
  s.falnaHistory = [{ familiaId: 'loki', at: 15, membershipIndex: 0 }]; s.levelHistory = [{ age: 15, kind: 'falna', from: 0, to: 1 }];
  s.falnaTransitions = [{ age: 15, from: 'none', to: 'active', holderFrom: null, holderTo: 'loki', cause: 'grant' }];
  s.falnaState = T.G('deriveFalnaState()'); s.falnaHolder = T.G('deriveFalnaHolder()');
  s.level = lv; s.maxLevel = lv; s.feat = feat; s.abil = { ...abil }; s.alias = null; s.pendingFollowup = null; s.currentEventId = null; s.syncBaseline = null;
  T.G("document.getElementById('log').innerHTML = ''"); return s;
}
const lines = s => (s.logHistory || []).filter(x => /^신회에서/.test(x.text)).map(x => x.text);
const setAbil = (s, a) => { s.abil = { str: 0, vit: 0, dex: 0, agi: 0, mag: 0, ...a }; };
const allNames = T => { const p = T.G('gachaData.aliasPools'), out = [];
  for (const src of ['milestone', 'stat', 'race', 'job']) for (const [k, v] of Object.entries(p[src] || {})) for (const n of v.names) out.push([src + ':' + k, n, v.desc]);
  for (const n of p.fallback.names) out.push(['fallback', n, p.fallback.desc]); return out; };

test('AL-T1 [합성] 부여 · 유지 · 변경(AL-1 라) · 문구(AL-5)', () => {
  const T = makeCtx(); const s = hero(T);
  check('AL-T1a 시작 상태 alias null(이명 없음)', s.alias === null);
  const c0 = T.calls();
  check('AL-T1b Lv.1→2 랭크업 성공', T.G('tryLevelUp()') === true && s.level === 2);
  const a1 = s.alias, l1 = lines(s);
  check('AL-T1c 첫 부여: source stat · key stat:str · text 는 stat.str 목록 안', a1 && a1.source === 'stat' && a1.key === 'stat:str' && T.G('gachaData.aliasPools.stat.str.names').includes(a1.text), a1);
  check('AL-T1d 연표 1줄 "신회에서 이명 『…』을/를 받았다."(조사 받침 일치)', l1.length === 1 && l1[0] === `신회에서 이명 『${a1.text}』${T.G('aliasParticle')(a1.text, '을', '를')} 받았다.`, l1);
  check('AL-T1e id 형식 source.value.index', /^stat\.str\.\d+$/.test(a1.id), a1.id);
  // 같은 재료(str 최고) → 유지: 같은 객체 참조, 연표 "기존 이명 … 그대로"
  setAbil(s, { str: 700, vit: 100 }); setAge(s, 21);
  check('AL-T1f Lv.2→3 랭크업', T.G('tryLevelUp()') === true && s.level === 3);
  const l2 = lines(s);
  check('AL-T1g 재료 같음 → 유지(같은 객체 참조 · 값 그대로)', s.alias === a1 && J(s.alias) === J(a1), s.alias);
  check('AL-T1h 유지 문구', l2.length === 2 && l2[1] === `신회에서 기존 이명 『${a1.text}』${T.G('aliasParticle')(a1.text, '이', '가')} 그대로 불리게 되었다.`, l2);
  // 재료 바뀜(mag 최고) → 변경
  setAbil(s, { str: 100, mag: 800 }); setAge(s, 22); const a1json = J(a1);
  check('AL-T1i Lv.3→4 랭크업', T.G('tryLevelUp()') === true && s.level === 4);
  const a3 = s.alias, l3 = lines(s);
  check('AL-T1j 재료 바뀜 → 새 이명(source stat · key stat:mag · 새 객체)', a3 !== a1 && a3.key === 'stat:mag' && T.G('gachaData.aliasPools.stat.mag.names').includes(a3.text), a3);
  check('AL-T1k 변경 문구(이전 이명 포함)', l3.length === 3 && l3[2] === `신회에서 새 이명 『${a3.text}』${T.G('aliasParticle')(a3.text, '이', '가')} 정해졌다. (이전: 『${a1.text}』)`, l3);
  check('AL-T1l 이전 이명 객체는 고쳐지지 않음(불변 교체)', J(a1) === a1json);
  // milestone hero → 최우선
  s.milestones.push({ id: 'hero', label: 'x', age: 22 }); setAbil(s, { mag: 900 }); setAge(s, 23);
  check('AL-T1m Lv.4→5 랭크업', T.G('tryLevelUp()') === true && s.level === 5);
  check('AL-T1n milestone hero 가 최고 능력치보다 우선(key milestone:hero)', s.alias.key === 'milestone:hero' && T.G('gachaData.aliasPools.milestone.hero.names').includes(s.alias.text), s.alias);
  check('AL-T1o 랭크업 4회 → 이명 연표 4줄(랭크업 1회당 정확히 1줄)', lines(s).length === 4, lines(s));
  check('AL-T1p 이명 판정 · 문구에서 주 난수 호출 0(tryLevelUp 4회 전체 = 0)', T.calls() === c0, T.calls() - c0);
  // 동률: str = vit → str(앞 순서)
  const T2 = makeCtx(); const s2 = hero(T2, { abil: { str: 600, vit: 600, dex: 600, agi: 600, mag: 600 } }); T2.G('tryLevelUp()');
  check('AL-T1q 능력치 동률 → 힘(str) 우선', s2.alias && s2.alias.key === 'stat:str', s2.alias);
  const T3 = makeCtx(); const s3 = hero(T3, { abil: { str: 0, vit: 0, dex: 0, agi: 600, mag: 600 } }); T3.G('tryLevelUp()');
  check('AL-T1r 동률 agi = mag → 민첩(agi) 우선', s3.alias && s3.alias.key === 'stat:agi', s3.alias);
});

test('AL-T1s [합성] Lv.1 · 무팔나 · 순수 함수 경계', () => {
  const T = makeCtx(); T.G("document.getElementById('auto').checked = false; startLife()"); const s = T.S();
  check('AL-T1s1 생애 시작 alias null', s.alias === null);
  const r1 = T.G('reviewAliasAtRankUp(null, 1, [600,0,0,0,0])');
  check('AL-T1s2 level 1 → 건너뜀(이명 없음, 연표 없음)', r1.kind === 'skip' && r1.alias === null && r1.line === null, r1);
  const r0 = T.G('reviewAliasAtRankUp(undefined, NaN, [600,0,0,0,0])');
  check('AL-T1s3 level NaN → 건너뜀', r0.kind === 'skip' && r0.line === null, r0);
  // 옛 형식(none 객체) → 첫 부여로 본다
  const rn = T.G("reviewAliasAtRankUp(gachaData.aliases.find(a => a.id === 'none'), 2, [600,0,0,0,0])");
  check('AL-T1s4 옛 형식 none 객체 → 첫 부여(grant)', rn.kind === 'grant' && rn.alias.key === 'stat:str', rn);
  // 옛 형식(rookie 등 label 만 있는 객체) → key 없음 → 변경으로 처리, 이전 이름은 label
  const ro = T.G("reviewAliasAtRankUp({ id: 'rookie', label: 'OLD' }, 2, [600,0,0,0,0])");
  check('AL-T1s5 옛 형식 이명(key 없음) → 변경 · 이전 이름 = label', ro.kind === 'change' && /\(이전: 『OLD』\)$/.test(ro.line), ro);
  // 능력치 전부 0(합성 비정상) → 종족 → 직업 → fallback
  s.race = { id: 'elf', label: '엘프' }; const rr = T.G('reviewAliasAtRankUp(null, 2, [0,0,0,0,0])');
  check('AL-T1s6 능력치 전부 0 → 종족 재료(race:elf)', rr.kind === 'grant' && rr.alias.key === 'race:elf', rr);
  s.race = { id: '__none__' }; s.job = 'supporter'; const rj = T.G('reviewAliasAtRankUp(null, 2, [0,0,0,0,0])');
  check('AL-T1s7 종족 목록 없음 → 직업 재료(job:supporter)', rj.alias.key === 'job:supporter', rj);
  s.job = 'merchant'; const rf = T.G('reviewAliasAtRankUp(null, 2, [0,0,0,0,0])');
  check('AL-T1s8 직업 목록도 없음 → fallback', rf.alias.key === 'fallback:fallback' && rf.alias.text === '이름 모를 별', rf);
  // 결과 화면 줄
  check('AL-T1s9 결과 화면: 이명 없음 한 줄(AL-5)', J(T.G('aliasResultLines(null)')) === J(['이명 없음 — 신회에서 정해진 이명이 없다.']));
  check('AL-T1s10 결과 화면: 옛 none 객체도 이명 없음', J(T.G("aliasResultLines(gachaData.aliases.find(a => a.id === 'none'))")) === J(['이명 없음 — 신회에서 정해진 이명이 없다.']));
  const disp = T.G('aliasResultLines')(rr.alias);
  check('AL-T1s11 결과 화면: 이명 『…』 + 재료 설명', disp.length === 2 && disp[0] === `이명: 『${rr.alias.text}』` && disp[1] === '- ' + T.G('gachaData.aliasPools.race.elf.desc'), disp);
  check('AL-T1s12 조사: 받침 있음 을/이, 없음 를/가, 한글 아님 → 를/가', T.G("[aliasParticle('불씨','을','를'), aliasParticle('어깨','을','를'), aliasParticle('손','을','를'), aliasParticle('ABC','이','가')].join()") === '를,를,을,가');
});

test('AL-T2 [합성] 결정성 · 주 난수 0 · S 불변', () => {
  const T = makeCtx(); const s = hero(T); const before = snap(s); const c0 = T.calls();
  const a = T.G('reviewAliasAtRankUp(null, 2, [600,0,0,0,0])'), b = T.G('reviewAliasAtRankUp(null, 2, [600,0,0,0,0])');
  check('AL-T2a 같은 입력 → 같은 이명(id · text · key)', J(a.alias) === J(b.alias) && a.line === b.line, [a, b]);
  check('AL-T2b reviewAliasAtRankUp 는 S 를 바꾸지 않음(S 전체 스냅숏 같음)', snap(s) === before);
  check('AL-T2c reviewAliasAtRankUp 주 난수 호출 0', T.calls() === c0, T.calls() - c0);
  // 같은 재료 · 같은 생애 값(종족 · 출신 · 재능 · 나이)이면 다른 vm 컨텍스트에서도 같음
  const T2 = makeCtx({ seed: 1 }); const s2 = hero(T2); s2.race = s.race; s2.origin = s.origin; s2.talent = s.talent; setAge(s2, s.age);
  check('AL-T2d 다른 시드 컨텍스트 · 같은 생애 값 → 같은 이명', J(T2.G('reviewAliasAtRankUp(null, 2, [600,0,0,0,0])').alias) === J(a.alias));
  // 해시 입력(나이)이 다르면 목록 안 선택이 달라질 수 있다 — 목록 범위 안인지만 확인
  const idxs = new Set(); for (let age = 15; age < 60; age++) { setAge(s, age); idxs.add(T.G('reviewAliasAtRankUp(null, 2, [600,0,0,0,0])').alias.text); }
  check('AL-T2e 나이 15~59 선택이 모두 stat.str 목록 안 · 2개 이상 고르게 쓰임', [...idxs].every(n => T.G('gachaData.aliasPools.stat.str.names').includes(n)) && idxs.size >= 2, [...idxs]);
  // tryLevelUp 전체: P6 판과 P6 이전 판(격리 사본 패치)의 주 난수 호출 수 · S(이명 · 연표 제외)가 같다
  const OLD = "{ const r = reviewAliasAtRankUp(S.alias, S.level, validStats); S.alias = r.alias; if (r.line) say(r.line, 'result'); }";
  const run = patch => { const X = makeCtx(patch ? { patch: [['script.js', OLD, "S.alias = pickAlias(); if (S.level >= 2) say(`신회에서 이명이 정해졌다: ${S.alias.label}`, 'result');"]] } : {});
    const z = hero(X); const c = X.calls(); X.G('tryLevelUp()'); setAbil(z, { mag: 700 }); X.G('tryLevelUp()');
    return { calls: X.calls() - c, s: snap(z, ['alias', 'logHistory']), logN: z.logHistory.length }; };
  const p6 = run(false), old = run(true);
  check('AL-T2f tryLevelUp 2회: 주 난수 호출 수 P6 = P6 이전', p6.calls === old.calls, [p6.calls, old.calls]);
  check('AL-T2g tryLevelUp 2회: S(alias · logHistory 제외) P6 = P6 이전', p6.s === old.s);
  check('AL-T2h tryLevelUp 2회: 연표 줄 수 P6 = P6 이전(랭크업마다 이명 1줄 그대로)', p6.logN === old.logN, [p6.logN, old.logN]);
});

test('AL-T3 [정적] 이명 목록 · 원작 이명 제외 · 옛 라벨', () => {
  const T = makeCtx(); const names = allNames(T);
  check('AL-T3a 목록 항목 수 > 0 · 이름 모두 비어 있지 않은 문자열', names.length > 0 && names.every(([, n]) => typeof n === 'string' && n.trim() === n && n.length > 0), names.length);
  const hits = []; for (const [k, n, d] of names) { for (const x of EXCLUDE.concat(MONSTERS)) if (n.includes(x)) hits.push([k, n, x]); for (const x of EXCLUDE) if (String(d).includes(x)) hits.push([k, 'desc', x]); }
  check('AL-T3b 이름에 원작 이명 · 원작 몬스터 제외 목록 문자열 0, 설명에 원작 이명 문자열 0(한글 · 일본어 · 읽기 포함)', hits.length === 0, hits);
  const lab = T.G('gachaData.aliases').map(a => a.label + ' ' + a.desc), hits2 = []; for (const l of lab) for (const x of EXCLUDE.concat(MONSTERS)) if (l.includes(x)) hits2.push([l, x]);
  check('AL-T3c 옛 aliases 라벨 · 설명에도 제외 목록 문자열 0(AL-3 가: 라벨을 게임 고유 문안으로 교체)', hits2.length === 0, hits2);
  check('AL-T3d 옛 aliases id 5개 보존(none · rookie · chuuni · braver · king)', J(T.G('gachaData.aliases.map(a => a.id)')) === J(['none', 'rookie', 'chuuni', 'braver', 'king']));
  check('AL-T3e 이름 끝 글자가 모두 한글(조사 자동 선택 전제)', names.every(([, n]) => { const c = n.charCodeAt(n.length - 1); return c >= 0xAC00 && c <= 0xD7A3; }), names.filter(([, n]) => { const c = n.charCodeAt(n.length - 1); return !(c >= 0xAC00 && c <= 0xD7A3); }));
  const all = names.map(([, n]) => n); check('AL-T3f 이름 전체 중복 0', new Set(all).size === all.length, all.filter((n, i) => all.indexOf(n) !== i));
  check('AL-T3g 능력치 5종 모두 목록 있음', ['str', 'vit', 'dex', 'agi', 'mag'].every(k => T.G(`gachaData.aliasPools.stat.${k}.names.length`) > 0));
  check('AL-T3h 종족 목록이 gachaData.races 전부를 덮음', T.G('gachaData.races.every(r => gachaData.aliasPools.race[r.id] && gachaData.aliasPools.race[r.id].names.length > 0)'));
  check('AL-T3i milestone 목록 id 는 gachaData.endings 에 있는 id', T.G('Object.keys(gachaData.aliasPools.milestone).every(id => gachaData.endings.some(e => e.id === id))'));
  check('AL-T3j 설명(desc)에 성별 대명사(그가 · 그녀) 0', names.every(([, , d]) => !/그가|그녀/.test(d)));
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'script.js'), 'utf8');
  check('AL-T3k [정적] tryLevelUp 에서 pickAlias() 호출 0(게임 흐름 미사용)', !/^\s*S\.alias = pickAlias\(\);/m.test(src));
  const fnSrc = ['aliasMaterial', 'aliasPool', 'aliasIndex', 'hasAliasValue', 'aliasText', 'aliasParticle', 'reviewAliasAtRankUp', 'aliasDesc', 'aliasResultLines'].map(f => T.G(f + '.toString()')).join('\n');
  check('AL-T3l [정적] 이명 함수들에 Math.random 0 · S 대입 0', !/Math\.random/.test(fnSrc) && !/\bS\.[A-Za-z_]+\s*=[^=]/.test(fnSrc));
  // AL-4 가: 표시 전용 — 다른 판정에서 S.alias 를 읽지 않는다
  const uses = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /S\.alias\b/.test(l) && !/^\s*\/\//.test(l));
  check('AL-T3m [정적] S.alias 사용 = tryLevelUp 대입 1줄 · endLife 표시 1줄뿐(AL-4 표시 전용)', uses.length === 2 && /reviewAliasAtRankUp\(S\.alias/.test(uses[0][1]) && /aliasResultLines\(S\.alias\)/.test(uses[1][1]), uses);
  const ev = require('fs').readFileSync(require('path').join(__dirname, '..', 'events.js'), 'utf8');
  check('AL-T3n [정적] events.js 에 alias 조건 0', !/alias/.test(ev));
});

test('AL-T4 [합성] 개종 · 봉인 · 은퇴 뒤 이명 유지 · 결과 화면', () => {
  const T = makeCtx(); const s = hero(T); T.G('tryLevelUp()'); const a = s.alias, n0 = lines(s).length;
  // 봉인(신의 송환)
  check('AL-T4a 신의 송환 봉인 성공', T.G('sealByGodReturn()') === true && s.falnaState === 'sealed');
  check('AL-T4b 봉인 뒤 이명 같은 객체 · 이명 연표 추가 0', s.alias === a && lines(s).length === n0);
  // 개종(sealed → 다른 신 재수여)
  check('AL-T4c 다른 신(hermes)으로 재수여(개종) 성공', T.G("completeConversion('hermes', 'god_returned')") === true && s.falnaHolder === 'hermes');
  check('AL-T4d 개종 뒤 이명 유지 · 연표 추가 0(설계 §3.5 개종 뒤 연표 없음)', s.alias === a && lines(s).length === n0);
  // 은퇴
  T.G("setJob('retired')");
  check('AL-T4e 은퇴 뒤 이명 유지', s.job === 'retired' && s.alias === a);
  // 결과 화면
  s.cause = '시험'; T.G('endLife()'); const html = T.el('result-content').innerText;
  check('AL-T4f 결과 화면에 "이명: 『…』" 표시', html.includes(`이명: 『${a.text}』`), html.slice(0, 200));
  check('AL-T4g 결과 화면에 옛 라벨 · "미부여" 0', OLD_LABELS.every(l => !html.includes(l)));
  // 이명 없는 생애의 결과 화면
  const T2 = makeCtx(); T2.G("document.getElementById('auto').checked = false; startLife()"); const s2 = T2.S(); s2.cause = '시험'; T2.G('endLife()');
  const out2 = T2.el('result-content').innerText;
  check('AL-T4h 이명 없는 생애 결과 화면: "이명 없음 — 신회에서 정해진 이명이 없다."', out2.includes('이명 없음 — 신회에서 정해진 이명이 없다.') && !out2.includes('미부여'), out2.slice(0, 200));
  check('AL-T4i endLife 는 S.alias 를 바꾸지 않음(이명 없는 생애 null 유지)', s2.alias === null);
});

test('AL-T5 [합성] R1 롤백: 후속 선택 예외 때 alias 복원', () => {
  // 롤백 값 필드 목록에 alias 그대로(engine_p2_test E3-11 · f1_transition_test RB-M7 이 실측). 여기서는 P6 객체로 직접 확인한다.
  const T = makeCtx(); const s = hero(T); T.G('tryLevelUp()'); const a = s.alias;
  check('AL-T5a ROLLBACK_VALUE_FIELDS 에 alias 포함(변경 없음)', T.G("ROLLBACK_VALUE_FIELDS.includes('alias')"));
  T.G('var __rb = takeRollbackSnapshot()'); setAbil(s, { mag: 900 }); setAge(s, s.age + 1); T.G('tryLevelUp()');
  check('AL-T5b 롤백 기준 뒤 랭크업 → 이명 변경됨(stat:mag)', s.alias !== a && s.alias.key === 'stat:mag', s.alias);
  T.G('restoreRollbackSnapshot(__rb)');
  check('AL-T5c restoreRollbackSnapshot → alias 가 같은 P6 객체(참조)로 복원 · 이명 연표 길이 복원(1줄)', T.S().alias === a && lines(T.S()).length === 1, [T.S().alias, lines(T.S())]);
  check('AL-T5d 복원된 객체 값 불변(id · text · source · key)', J(T.S().alias) === J({ id: a.id, text: a.text, source: a.source, key: a.key }));
});

test('AL-R [실제 진행] Mock DOM 실제 생애에서 이명 규칙 성립(생애 끝 상태 검사)', () => {
  // startLife · nextYear 를 실제로 돌린다. 자동 진행 대신 시험 드라이버가 첫 버튼을 누른다(결과 통계로 쓰지 않음, 규칙 성립 여부만 본다).
  let lives = 0, withAlias = 0, bad = [], lineCount = 0, rankups = 0;
  let err = 0; const T = makeCtx({ seed: 20261104 });
  for (let i = 0; i < 150; i++) {
    T.G('startLife()'); let guard = 0;
    while (!T.S().cause && guard++ < 600) {
      const b = T.buttons().filter(x => typeof x.onclick === 'function');
      try { if (b.length) b[0].onclick(); else T.G('nextYear()'); } catch (e) { err++; break; }
    }
    const s = T.S(); lives++;
    const ups = (s.levelHistory || []).filter(h => h.kind === 'levelup' && h.to >= 2).length; rankups += ups;
    const ls = lines(s); lineCount += ls.length;
    if (s.alias && s.alias.key) withAlias++;
    const want = ups > 0;
    if (want !== !!(s.alias && s.alias.key)) bad.push({ seed: i, ups, alias: s.alias });
    if (ls.length !== ups) bad.push({ seed: i, ups, lines: ls.length });
    if (ls.length && !/^신회에서 이명 『/.test(ls[0])) bad.push({ seed: i, first: ls[0] });
    if (ls.slice(1).some(l => /^신회에서 이명 『/.test(l))) bad.push({ seed: i, regrant: ls });
    const txt = ls.join('\n'); if (EXCLUDE.concat(MONSTERS).some(x => txt.includes(x)) || OLD_LABELS.some(x => txt.includes(x))) bad.push({ seed: i, canon: ls });
  }
  check('AL-R0 실제 진행 예외 0', err === 0, err);
  check(`AL-R1 ${lives}생애: 랭크업(Lv.2 이상) 있음 ⇔ 이명 있음 · 이명 연표 줄 수 = 랭크업 수 · 첫 줄만 부여 문구`, bad.length === 0, bad.slice(0, 5));
  console.log(`INFO AL-R 생애 ${lives} · 이명 보유 ${withAlias} · 랭크업 ${rankups} · 이명 연표 ${lineCount} (Mock DOM 실제 진행, 통계 아님)`);
});

test('AL-M [정적] 승인 데이터 되돌림 도구(lib_p6_approved) 변이 확인', () => {
  const L = require('./lib_p6_approved.js'); const G = JSON.parse(J(makeCtx().G('gachaData')));
  check('AL-M1 현재 데이터 p6Ok 참', L.p6Ok(G));
  const s1 = L.stripP6(G); check('AL-M2 되돌림 → aliasPools 없음 · aliases = P6 이전 문안 · 다른 키 그대로', !('aliasPools' in s1) && J(s1.aliases) === J(L.P6_ALIASES_OLD) && J(Object.keys(s1)) === J(Object.keys(G).filter(k => k !== 'aliasPools')) && J(s1.races) === J(G.races));
  const g2 = JSON.parse(J(G)); g2.aliasPools.stat.str.names[0] = '변경'; check('AL-M3 목록 한 이름이 바뀌면 p6Ok 거짓 · 되돌리지 않음', !L.p6Ok(g2) && 'aliasPools' in L.stripP6(g2));
  const g3 = JSON.parse(J(G)); g3.aliases[1].weight = 1; check('AL-M4 aliases 가중치가 바뀌면 p6Ok 거짓 · 되돌리지 않음', !L.p6Ok(g3) && J(L.stripP6(g3).aliases) === J(g3.aliases));
  const g4 = JSON.parse(J(G)); g4.talents[0].weight = 1; check('AL-M5 승인 밖 필드(talents) 변경은 되돌림 뒤에도 남음(기준 비교가 잡는다)', L.stripP6(g4).talents[0].weight === 1);
});

R.finish('p6_alias_test');
