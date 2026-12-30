// F1D4A N3C · A3 · A4 — 결과 불변 문구 변경 3값 시험(D-N3C r2 §5 N3C-1·2, D-A34 r1 §4 A34-1·2, 사용자 승인 2026-11-29 DECISION_LOG v28).
// 표기: [정적] 데이터 검사. 실제 생애 결과의 불변(N3C-3·4, A34-3·4)은 p1_verify 05n·06n 과 48k SHA 대조에서 따로 보고한다.
// 사용: node tests/a34_text_test.js — 실패 1건 이상이면 종료 코드 1.
const vm = require('vm'), { execFileSync } = require('child_process');
const { makeCtx, makeReporter, GAME_ROOT } = require('./lib_f1_ctx.js');
const { a1Ok, stripA1 } = require('./lib_a1_approved.js');
const { p8Ok, stripP8, stripP8Area } = require('./lib_p8_approved.js');
const { n4cOk, stripN4C, stripN4CArea } = require('./lib_n4c_approved.js');
const { d1Ok, stripD1 } = require('./lib_canon_d1_approved.js'); const { d2Ok, stripD2 } = require('./lib_canon_d2_approved.js');   // CANON D-2(2026-12-01 v37) 의도적 시험 변경: 승인된 unknown 이름 · 설명 2값만 되돌린다   // CANON D-1(2026-12-01) 의도적 시험 변경: 승인된 극동 설명 1값만 비교에서 되돌린다   // A1(2026-11-30): 승인된 city_disaster [2]·[3] 만 제외(의도적 시험 변경)
const { c8tEvOk, c8tGOk, stripC8T, stripC8TG } = require('./lib_c8_text_approved.js');   // C8 분리 제출 B(사용자 결정 2026-12-04) 의도적 시험 변경: 승인된 마검 문구 · 아이템 이름 2값만 되돌린다
const { koEvOk, koGOk, stripKoEv, stripKoG } = require('./lib_ko_terms_approved.js');   // C8 분리 제출 C(한국어판 표기, 사용자 지시 2026-12-04) 의도적 시험 변경: 승인된 표기 7값만 되돌린다
const { r8EvOk, r8GOk, stripR8Ev, stripR8G } = require('./lib_canon_r8_text_approved.js');   // CANON r8 충돌 3건 문구(사용자 결정 2026-12-04) 의도적 시험 변경: 승인된 3값만 되돌린다
const { b1Ok, stripB1 } = require('./lib_b1_approved.js');   // P3/N1 묶음 1(2026-12-03 v49) 의도적 시험 변경: 승인된 문구 5값만 되돌린다
const { P3N1_OFF: P3N1_ONLY_OFF } = require('./lib_p3n1_approved.js');
const { C8_OFF } = require('./lib_c8_approved.js');   // C8 2단계 활성화(사용자 결정 2026-12-05) 의도적 시험 변경: 활성화 전 기준과 비교할 때 C8 관문도 끈 사본을 쓴다
const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF).concat(require('./lib_w2_gates.js').W2_OFF).concat(require('./lib_b2_gates.js').B2_OFF).concat(require('./lib_b2f_gates.js').B2F_OFF).concat(require('./lib_b2h_gates.js').B2H_OFF).concat(require('./lib_w3b4_gates.js').W3B4_OFF).concat(require('./lib_sc18_gates.js').SC18_OFF).concat(require('./lib_w15_gates.js').W15_OFF).concat(require('./lib_pt3_gates.js').PT3_ALL_OFF);   /* 2026-12-21 PT3 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: 활성화 전 기준과의 대조는 PT3 관문 4개도 끈 사본 */   /* 2026-12-18 W15 활성화(루카 카드 "1·2단계 함께 켜고 기준선 갱신") 의도적 시험 변경: W15 관문(w15_irregular 사건 · high_excelia 문구)도 끈 사본으로 대조 */   /* 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: SC 관문도 끈 사본으로 대조 */   /* 2026-12-11 W3 · B4 · A2 활성화(루카 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: W3 · B4 · B2M 도 끈 사본으로 대조 */   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2H 도 끈 사본
//   // 2026-12-08 B2 4개 활성화(루카 결정 카드) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2 도 끈 사본   // 2026-12-07 W-2 행운 활성화(루카 승인) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 W-2 도 끈 사본   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인) 의도적 시험 변경: 활성화 전 기준과의 비교 사본에서 가족 관문도 끔(B2F_OFF)
   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다
const { p6Ok, stripP6 } = require('./lib_p6_approved.js');
const { w1Ok, stripW1 } = require('./lib_w1_approved.js');   // W-1a(루카 결정 2026-12-05) 의도적 시험 변경: 승인된 발전 어빌리티 정의 1키만 되돌린다   // P6 D-ALIAS(2026-12-02 AL-1 ~ AL-6) 의도적 시험 변경: 승인된 aliases 문안 5개 · aliasPools 키만 되돌린다
const R = makeReporter(); const { check, test } = R;
const BASE = '2a11d7f';   // 직전 결과 기준선(logs/baseline_main_2a11d7f)의 게임 파일
const J = v => JSON.stringify(v);
const NEW = {
  dive1: '던전 상층으로 탐색을 나섰다.',
  lcLabel: '쏟아지는 공격 속에서 부상자를 구해 낸다',
  lcText: '전장 한복판을 오가며 부상자들을 끌어냈다. 많은 이가 살았고, 그 일은 오래 기억되었다.',
  none: '팔나를 받아도 타고난 마법이나 스킬이 발현되지 않는 평범한 그릇. 다만 마도서 같은 계기로 뒤늦게 마법을 얻는 길은 남아 있다.' };
const OLD = {
  dive1: '처음으로 던전 상층에 내려갔다.',
  lcLabel: '후방에서 부상자를 구한다',
  lcText: '많은 이를 살렸고 그 일은 오래 기억되었다.',
  none: '신탁(팔나)을 받아도 어떤 마법이나 스킬도 발현되지 않는 지극히 평범한 그릇.' };

function base() {
  const ev = execFileSync('git', ['show', BASE + ':events.js'], { cwd: GAME_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const da = execFileSync('git', ['show', BASE + ':data.js'], { cwd: GAME_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const c = { console }; vm.createContext(c); vm.runInContext(da, c); vm.runInContext(ev + '\n;globalThis.__E = EVENTS; globalThis.__A = EVENT_AREA; globalThis.__G = gachaData;', c);
  return { E: JSON.parse(J(c.__E)), A: JSON.parse(J(c.__A)), G: JSON.parse(J(c.__G)) };
}

test('A34-T1 [정적] 새 값 3+1개가 승인 문구와 정확히 같음', () => {
  const T = makeCtx(); const EV = T.G('EVENTS'), G = T.G('gachaData');
  const d1 = EV.find(e => e.id === 'dive1'), lc = EV.find(e => e.id === 'legend_clash'), none = G.talents.find(t => t.id === 'none');
  check('A34-T1a dive1.text = N3C W-가', d1.text === NEW.dive1, d1.text);
  check('A34-T1b legend_clash[1].label = A3 가', lc.choices[1].label === NEW.lcLabel, lc.choices[1].label);
  check('A34-T1c legend_clash[1].text = A3 가', lc.choices[1].text === NEW.lcText, lc.choices[1].text);
  check('A34-T1d talents.none.desc = A4 가', none.desc === NEW.none, none.desc);
  check('A34-T1e 이전 문구 흔적 0(EVENTS·gachaData 직렬화)', ![OLD.dive1, OLD.lcLabel, OLD.lcText, OLD.none].some(s => (J(EV) + J(G)).includes(s)));
});

test('A34-T2 [정적] ' + BASE + ' 대비 차이는 위 4값뿐(cond·choices 수·fx·chance·w·once·EVENT_AREA·label·weight·id 불변)', () => {
  let B; try { B = base(); } catch (e) { check('A34-T2 기준 읽기(git 이력 필요 — 못 읽으면 통과로 치지 않음)', false, String(e.message)); return; }
  // F1D4A P-8(2026-11-30) 의도적 시험 변경: 승인된 새 사건 2건(falna_offer · falna_request)과 그 EVENT_AREA 항목만 비교에서 뺀다(tests/lib_p8_approved.js)
  const T = makeCtx({ patch: P3N1_OFF }); const EVb1 = JSON.parse(J(T.G('EVENTS'))), G = JSON.parse(J(T.G('gachaData'))), Araw = JSON.parse(J(T.G('EVENT_AREA')));
  check('A34-T2v 승인된 P3/N1 묶음 1 문구 5값이 정확히 승인 값(비교에서 되돌림)', b1Ok(EVb1));
  check('A34-T2u 승인된 C8 문구(마검 사건 지문 · 아이템 이름)가 정확히 승인 값(비교에서 되돌림)', c8tEvOk(EVb1) && c8tGOk(G));
  check('A34-T2t 승인된 한국어판 표기(멜렌 · 살라만더 울 · 골라이아스)가 정확히 승인 값(비교에서 되돌림)', koEvOk(EVb1) && koGOk(G));
  check('A34-T2r 승인된 CANON r8 문구(운디네 · 방호포 실패 · 영웅 결말)가 정확히 승인 값(비교에서 되돌림)', r8EvOk(EVb1) && r8GOk(G));
  const EVraw = stripR8Ev(stripKoEv(stripC8T(stripB1(EVb1))));
  check('A34-T2y 승인된 P-8 사건 2건이 정확히 승인 값(비교에서 제외)', p8Ok(EVraw, Araw));
  // F1D4A N4-4c(2026-11-30) 의도적 시험 변경: 승인된 새 사건 temperament 와 그 EVENT_AREA 항목만 비교에서 뺀다(tests/lib_n4c_approved.js)
  check('A34-T2x 승인된 N4-4c 사건이 정확히 승인 값(비교에서 제외)', n4cOk(EVraw, Araw));
  const EV0 = stripN4C(stripP8(EVraw)), A = stripN4CArea(stripP8Area(Araw));
  check('A34-T2z 승인된 A1 선택지 [2]·[3] 이 정확히 승인 값(비교에서 제외)', a1Ok(EV0));
  const EV = stripA1(EV0);
  // 4값을 이전 문구로 되돌리면 기준과 같아야 한다
  const ev = JSON.parse(J(EV)); const d1 = ev.find(e => e.id === 'dive1'), lc = ev.find(e => e.id === 'legend_clash');
  d1.text = OLD.dive1; lc.choices[1].label = OLD.lcLabel; lc.choices[1].text = OLD.lcText;
  // 2026-12-23 theology(학구 종합신학 강의) 문구 정정(루카 결정 카드 "문구만 공개 강의로", 결과 불변 — tr 2시드 기준선 0949957 바이트 동일) 의도적 시험 변경: 승인 값 3개를 확인하고 이전 문구로 되돌려 비교한다.
  { const TH_NEW = { text: '학구가 외부인에게도 여는 종합신학 공개 강의의 청강생을 뽑는다는 소식을 들었다. 신성문자를 가르치는 강의라 뽑히는 사람은 열에 하나도 되지 않는다.', ok: '높은 벽을 넘어 청강생으로 뽑혔고 신성문자를 읽을 수 있게 되었다.', fail: '선발 시험의 벽은 높았다.' },
      TH_OLD = { text: '학구에서 신성문자를 가르치는 종합신학 강의를 들어 볼 기회가 생겼다. 합격하는 사람은 열에 하나도 되지 않는다.', ok: '높은 벽을 넘어 합격했고 신성문자를 읽을 수 있게 되었다.', fail: '시험의 벽은 높았다.' };
    const th = ev.find(e => e.id === 'theology'), ch = th && th.choices[0].chance;
    check('A34-T2th 승인된 theology 공개 강의 문구 3값이 정확히 승인 값(비교에서 되돌림)', !!ch && th.text === TH_NEW.text && ch.ok.text === TH_NEW.ok && ch.fail.text === TH_NEW.fail, th && th.text);
    if (ch) { th.text = TH_OLD.text; ch.ok.text = TH_OLD.ok; ch.fail.text = TH_OLD.fail; } }
  check('A34-T2w 승인된 CANON D-1 극동 설명이 정확히 승인 값(비교에서 되돌림)', d1Ok(G));
  check('A34-T2x 승인된 CANON D-2 unknown 이름 · 설명이 정확히 승인 값(비교에서 되돌림)', d2Ok(G));
  check('A34-T2y 승인된 P6 이명 데이터(aliases 문안 · aliasPools)가 정확히 승인 값(비교에서 되돌림)', p6Ok(G));
  check('A34-T2z 승인된 W-1a 발전 어빌리티 정의가 정확히 승인 값(비교에서 되돌림)', w1Ok(G));
  const g = stripW1(stripR8G(stripKoG(stripC8TG(stripP6(stripD2(stripD1(G))))))); g.talents.find(t => t.id === 'none').desc = OLD.none;
  check('A34-T2a EVENTS: 3값을 되돌리면 기준과 바이트 같음', J(ev) === J(B.E));
  check('A34-T2b gachaData: desc 1값을 되돌리면 기준과 바이트 같음', J(g) === J(B.G));
  check('A34-T2c EVENT_AREA 같음', J(A) === J(B.A));
  // 달라진 위치가 정확히 4곳(되돌림 전)
  const diffEv = EV.map((e, i) => J(e) !== J(B.E[i]) ? e.id : null).filter(Boolean).filter(id => id !== 'theology');   // theology 는 위 T2th 에서 승인 값 확인 · 되돌림(2026-12-23)
  check('A34-T2d 달라진 사건 = dive1 · legend_clash', diffEv.join() === 'dive1,legend_clash', diffEv);
  const lcN = EV.find(e => e.id === 'legend_clash'), lcB = B.E.find(e => e.id === 'legend_clash');
  check('A34-T2e legend_clash[0]·사건 문구·조건 그대로', J(lcN.choices[0]) === J(lcB.choices[0]) && lcN.text === lcB.text && J(lcN.cond) === J(lcB.cond));
  check('A34-T2f legend_clash[1].fx 그대로 {power:6, feat:1, bond:6}', J(lcN.choices[1].fx) === '{"power":6,"feat":1,"bond":6}' && J(lcN.choices[1].fx) === J(lcB.choices[1].fx));
  const d1N = EV.find(e => e.id === 'dive1'), d1B = B.E.find(e => e.id === 'dive1');
  check('A34-T2g dive1 cond·choices(reachFloor 1 포함)·w·once 그대로', J(d1N.cond) === J(d1B.cond) && J(d1N.choices) === J(d1B.choices) && d1N.w === d1B.w && d1N.once === d1B.once);
  const nN = G.talents.find(t => t.id === 'none'), nB = B.G.talents.find(t => t.id === 'none');
  check('A34-T2h 무재능 label·weight·id 그대로', nN.label === nB.label && nN.weight === nB.weight && nN.id === nB.id && nN.label === '무재능' && nN.weight === 400);
});

R.finish('a34_text_test');
