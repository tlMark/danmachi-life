// F1D4A CANON D-2 가 시험(사용자 결정 2026-12-01 DECISION_LOG v37): unknown 출신지의 이름 · 설명만 바뀌고 id · 가중치 · 보정 · 지역 목록은 그대로인지 확인한다. [정적]
// 또한 승인 도우미(D-1 · D-2)가 승인 값 외의 변경을 가리지 않는지 변이 시험으로 확인한다(ChatGPT QA 참고 1). [합성 상태 — 실제 생애 결과 아님]
// 사용: node tests/canon_d2_test.js — 실패 1건 이상이면 종료 코드 1.
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { d1Ok, stripD1, D1_NEW, D1_OLD } = require('./lib_canon_d1_approved.js');
const { d2Ok, stripD2, D2_NEW, D2_OLD } = require('./lib_canon_d2_approved.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const T = makeCtx(); const G = T.G('gachaData');
test('CD2 [정적] unknown 이름 · 설명 · 고정 값', () => {
  const o = G.origins; const un = o.find(x => x.id === 'unknown');
  check('CD2a 이름 = "용의 계곡 부근"', un.label === D2_NEW.label, un.label);
  check('CD2b 설명 = 결정 문구', un.desc === D2_NEW.desc, un.desc);
  check('CD2c id · 가중치 1 · 맨 끝 위치 그대로', o[o.length - 1].id === 'unknown' && un.weight === 1);
  // D-6(2026-12-01 v39) 의도적 시험 변경: bias 가 생겨 fx 만 본다. bias 값은 origin_bias_test OB-1.
  check('CD2d unknown 능력치 보정(fx) 그대로', J(T.G('MODS.origins.unknown.fx')) === J({ power: 5 }), J(T.G('MODS.origins.unknown')));
  check('CD2e 지역 목록(REGION_IDS)에 unknown 유지', (T.G('REGION_IDS') || []).includes('unknown'));
  check('CD2f 이전 이름 "비경"이 출신지 이름에 남지 않음', !o.some(x => x.label === '비경'));
});
test('CD2M [합성] 승인 도우미 변이 시험', () => {
  const mut = f => { const g = JSON.parse(JSON.stringify(G)); f(g); return g; };
  const fe = g => g.origins.find(x => x.id === 'far_east'), un = g => g.origins.find(x => x.id === 'unknown'), ora = g => g.origins.find(x => x.id === 'orario');
  check('CD2M1 현재 데이터: d1Ok · d2Ok 참', d1Ok(G) && d2Ok(G));
  check('CD2M2 되돌림 결과는 이전 문구', fe(stripD1(G)).desc === D1_OLD && un(stripD2(G)).label === D2_OLD.label && un(stripD2(G)).desc === D2_OLD.desc);
  check('CD2M3 되돌림은 다른 출신지를 건드리지 않음', J(stripD2(stripD1(G)).origins.filter(x => !['far_east', 'unknown'].includes(x.id))) === J(G.origins.filter(x => !['far_east', 'unknown'].includes(x.id))));
  let g = mut(g => { ora(g).desc = D1_NEW; fe(g).desc = D1_OLD; });
  check('CD2M4 승인 문구가 다른 출신지(orario)에 있으면 d1Ok 거짓 · 되돌리지 않음', !d1Ok(g) && ora(stripD1(g)).desc === D1_NEW);
  g = mut(g => { fe(g).label = D1_NEW; fe(g).desc = D1_OLD; });
  check('CD2M5 승인 문구가 다른 필드(label)에 있으면 d1Ok 거짓 · 되돌리지 않음', !d1Ok(g) && fe(stripD1(g)).label === D1_NEW);
  g = mut(g => { fe(g).desc = D1_NEW + ' '; });
  check('CD2M6 승인 문구와 1글자라도 다르면 d1Ok 거짓 · 되돌리지 않음', !d1Ok(g) && fe(stripD1(g)).desc === D1_NEW + ' ');
  g = mut(g => { un(g).desc = D2_OLD.desc; });
  check('CD2M7 D-2 이름만 승인 값 · 설명 이전 값이면 d2Ok 거짓 · 되돌리지 않음', !d2Ok(g) && un(stripD2(g)).label === D2_NEW.label);
  g = mut(g => { ora(g).label = D2_NEW.label; ora(g).desc = D2_NEW.desc; un(g).label = D2_OLD.label; un(g).desc = D2_OLD.desc; });
  check('CD2M8 승인 값이 다른 출신지(orario)에 있으면 d2Ok 거짓 · 되돌리지 않음', !d2Ok(g) && ora(stripD2(g)).label === D2_NEW.label);
  g = mut(g => { un(g).weight = 2; });
  check('CD2M9 승인 값 외 필드(가중치) 변경은 되돌림 뒤에도 남음(비교가 잡는다)', un(stripD2(g)).weight === 2);
  g = mut(g => { fe(g).weight = 121; });
  check('CD2M10 승인 값 외 필드(극동 가중치) 변경은 되돌림 뒤에도 남음', fe(stripD1(g)).weight === 121);
});
R.finish('canon_d2_test');
