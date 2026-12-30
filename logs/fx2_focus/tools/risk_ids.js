// FX2 위험 사건 id 목록(게임의 fx2Risky 그대로)
const { makeCtx } = require('../../../tests/lib_f1_ctx.js'); console.log(makeCtx().G('EVENTS.filter(fx2Risky).map(e => e.id).join(",")'));
