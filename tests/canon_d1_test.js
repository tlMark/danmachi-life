// F1D4A CANON D-1 시험(사용자 결정 2026-12-01 DECISION_LOG v36): 극동 출신지 설명 문구만 바뀌고 나머지 출신지 데이터는 그대로인지 확인한다. [정적]
// 사용: node tests/canon_d1_test.js — 실패 1건 이상이면 종료 코드 1.
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
test('CD1 [정적] 극동 설명 · 출신지 데이터 고정', () => {
  const T = makeCtx(); const o = T.G('gachaData.origins');
  const fe = o.find(x => x.id === 'far_east');
  check('CD1a 극동 설명 = 결정 문구(섬나라)', fe.desc === '오라리오에서 바다 건너 아득히 먼 동쪽의 섬나라. 조정 아래 독자적인 문화와 기술이 발달했다.', fe.desc);
  check('CD1b 극동 id · 이름 · 가중치 그대로', fe.label === '극동' && fe.weight === 120);
  check('CD1c 출신지 7개 · 순서 · 가중치 그대로', J(o.map(x => [x.id, x.weight])) === J([['orario', 350], ['rakia', 200], ['melen', 150], ['far_east', 120], ['telskyura', 80], ['elven_forest', 99], ['unknown', 1]]));
  check('CD1d 극동 능력치 보정 그대로', J(T.G('MODS.origins.far_east')) === J({ fx: { power: 2 } }));
  const un = o.find(x => x.id === 'unknown');
  check('CD1e 비경(D-2 보류)은 바뀌지 않음', un.label === '비경' && un.desc === '용이나 정령들이 숨어 산다고 전해지는, 세계 지도의 공백 지대.');
});
R.finish('canon_d1_test');
