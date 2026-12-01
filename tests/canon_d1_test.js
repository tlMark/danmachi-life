// F1D4A CANON D-1 시험(사용자 결정 2026-12-01 DECISION_LOG v36): 극동 출신지 설명 문구만 바뀌고 나머지 출신지 데이터는 그대로인지 확인한다. [정적]
// 사용: node tests/canon_d1_test.js — 실패 1건 이상이면 종료 코드 1.
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { d2Ok } = require('./lib_canon_d2_approved.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
test('CD1 [정적] 극동 설명 · 출신지 데이터 고정', () => {
  const T = makeCtx(); const o = T.G('gachaData.origins');
  const fe = o.find(x => x.id === 'far_east');
  check('CD1a 극동 설명 = 결정 문구(섬나라)', fe.desc === '오라리오에서 바다 건너 아득히 먼 동쪽의 섬나라. 조정 아래 독자적인 문화와 기술이 발달했다.', fe.desc);
  check('CD1b 극동 id · 이름 · 가중치 그대로', fe.label === '극동' && fe.weight === 120);
  check('CD1c 출신지 7개 · 순서 · 가중치 그대로', J(o.map(x => [x.id, x.weight])) === J([['orario', 350], ['rakia', 200], ['melen', 150], ['far_east', 120], ['telskyura', 80], ['elven_forest', 99], ['unknown', 1]]));
  // D-6(2026-12-01 v39) 의도적 시험 변경: 출생지 성장 편향(bias)이 생겨 객체 전체 비교 대신 fx 만 본다. bias 값은 origin_bias_test OB-1 이 승인 값과 비교한다.
  check('CD1d 극동 능력치 보정(fx) 그대로', J(T.G('MODS.origins.far_east.fx')) === J({ power: 2 }));
  const un = o.find(x => x.id === 'unknown');
  // CANON D-2(2026-12-01 DECISION_LOG v37) 의도적 시험 변경: 비경 이름 · 설명은 D-2 승인 값만 허용한다(이전: 보류 중 미변경 확인). 상세는 canon_d2_test.
  check('CD1e 비경(unknown)은 D-2 승인 값 외에는 바뀌지 않음', d2Ok(T.G('gachaData')));
});
R.finish('canon_d1_test');
