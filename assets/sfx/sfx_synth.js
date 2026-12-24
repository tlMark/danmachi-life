// 판타지 웹 브라우저 게임용 Web Audio API 효과음 합성 모음 (외부 파일/라이브러리 없음)
// 출처: 제미나이 작성(2026-12-22, 루카 전달). Claude 는 전달 과정에서 바뀐 HTML 문자(&gt; 등)만 원래 기호로 되돌려 저장함.

function clampVolume(volume) {
  const v = Number(volume);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNoiseBuffer(ctx, duration, seed) {
  const length = Math.max(1, Math.ceil(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rand = mulberry32(seed);
  for (let i = 0; i < length; i++) {
    data[i] = rand() * 2 - 1;
  }
  return buffer;
}

function createBus(ctx, dest, t0, dur) {
  const bus = ctx.createGain();
  const fadeIn = Math.min(0.005, dur * 0.15);
  const fadeOut = Math.min(0.015, dur * 0.2);
  bus.gain.setValueAtTime(0, t0);
  bus.gain.linearRampToValueAtTime(1, t0 + fadeIn);
  bus.gain.setValueAtTime(1, t0 + dur - fadeOut);
  bus.gain.linearRampToValueAtTime(0, t0 + dur);
  bus.connect(dest);
  return bus;
}

function playTone(ctx, dest, freq, type, tStart, dur, attack, peak, detuneHz) {
  if (peak <= 0 || dur <= 0.004) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq + (detuneHz || 0)), tStart);

  const atkEnd = tStart + Math.min(attack, dur * 0.4);
  const tailStart = Math.max(atkEnd + 0.001, tStart + dur - 0.004);
  gain.gain.setValueAtTime(0, tStart);
  gain.gain.linearRampToValueAtTime(peak, atkEnd);
  if (tailStart > atkEnd + 0.002) {
    gain.gain.exponentialRampToValueAtTime(0.0001, tailStart);
  }
  gain.gain.linearRampToValueAtTime(0, tStart + dur);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(tStart);
  osc.stop(tStart + dur);
}

function playNoiseBurst(ctx, dest, tStart, dur, attack, peak, filterType, freqStart, freqEnd, q, seed) {
  if (peak <= 0 || dur <= 0.004) return;
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, dur, seed);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(20, freqStart), tStart);
  if (freqEnd && freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), tStart + dur);
  }
  filter.Q.setValueAtTime(q || 0.707, tStart);

  const gain = ctx.createGain();
  const atkEnd = tStart + Math.min(attack, dur * 0.45);
  const tailStart = Math.max(atkEnd + 0.001, tStart + dur - 0.004);
  gain.gain.setValueAtTime(0, tStart);
  gain.gain.linearRampToValueAtTime(peak, atkEnd);
  if (tailStart > atkEnd + 0.002) {
    gain.gain.exponentialRampToValueAtTime(0.0001, tailStart);
  }
  gain.gain.linearRampToValueAtTime(0, tStart + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(tStart);
  src.stop(tStart + dur);
}

function playBell(ctx, dest, freq, mode, tStart, dur, attack, totalPeak) {
  if (totalPeak <= 0 || dur <= 0.02) return;
  const partials =
    mode === 'bronze'
      ? [
          [0.5, 0.09, 1.0, 0],
          [1.0, 0.42, 0.95, 0],
          [1.0, 0.14, 0.9, 0.55],
          [1.5, 0.13, 0.72, 0],
          [2.0, 0.11, 0.54, 0],
          [2.756, 0.07, 0.3, 0],
          [3.0, 0.04, 0.22, 0]
        ]
      : [
          [1.0, 0.56, 1.0, 0],
          [1.0, 0.16, 0.95, 0.85],
          [2.0, 0.16, 0.56, 0],
          [3.0, 0.07, 0.32, 0],
          [4.0, 0.05, 0.2, 0]
        ];
  for (let i = 0; i < partials.length; i++) {
    const p = partials[i];
    playTone(ctx, dest, freq * p[0], 'sine', tStart, dur * p[2], attack, totalPeak * p[1], p[3]);
  }
}

function playHarpPluck(ctx, dest, freq, tStart, dur, totalPeak, seed) {
  if (totalPeak <= 0 || dur <= 0.02) return;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(6000, Math.max(400, freq * 5.2)), tStart);
  lp.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.55), tStart + dur * 0.72);
  lp.Q.setValueAtTime(0.707, tStart);
  lp.connect(dest);

  playTone(ctx, lp, freq, 'sine', tStart, dur, 0.008, totalPeak * 0.56, 0);
  playTone(ctx, lp, freq * 2, 'sine', tStart, dur * 0.62, 0.006, totalPeak * 0.22, 0);
  playTone(ctx, lp, freq * 3, 'sine', tStart, dur * 0.4, 0.005, totalPeak * 0.11, 0);
  playTone(ctx, lp, freq * 4, 'sine', tStart, dur * 0.25, 0.004, totalPeak * 0.05, 0);
  playNoiseBurst(
    ctx,
    lp,
    tStart,
    Math.min(0.018, dur * 0.2),
    0.003,
    totalPeak * 0.06,
    'lowpass',
    Math.min(2800, freq * 3.0),
    Math.max(400, freq * 1.2),
    0.707,
    seed
  );
}

// 중요한 기록이 적힐 때 나는 아주 작고 맑은 단일 차임(0.6초 이내)
function sfx_log(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 0.58;
  const bus = createBus(ctx, dest, t0, dur);

  playBell(ctx, bus, 880.0, 'chime', t0, 0.56, 0.007, 0.12 * vol);
  playNoiseBurst(ctx, bus, t0, 0.016, 0.002, 0.012 * vol, 'bandpass', 1800, 1200, 0.9, 0x101a0001);
}

// 신의 축복(팔나)을 받을 때 따뜻하게 퍼지며 흩어지는 마법 반짝임(1.5초 이내)
function sfx_falna(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 1.48;
  const bus = createBus(ctx, dest, t0, dur);

  const padLP = ctx.createBiquadFilter();
  padLP.type = 'lowpass';
  padLP.frequency.setValueAtTime(850, t0);
  padLP.Q.setValueAtTime(0.707, t0);
  padLP.connect(bus);

  const padEnv = ctx.createGain();
  padEnv.gain.setValueAtTime(0, t0);
  padEnv.gain.linearRampToValueAtTime(1, t0 + 0.26);
  padEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + dur - 0.015);
  padEnv.gain.linearRampToValueAtTime(0, t0 + dur);
  padEnv.connect(padLP);

  const padNotes = [
    [349.23, 0.03 * vol],
    [523.25, 0.022 * vol]
  ];
  for (let i = 0; i < padNotes.length; i++) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(padNotes[i][0], t0);
    g.gain.setValueAtTime(padNotes[i][1], t0);
    osc.connect(g);
    g.connect(padEnv);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  playNoiseBurst(ctx, bus, t0, 1.42, 0.28, 0.02 * vol, 'bandpass', 2200, 3400, 0.9, 0x2fa1a002);

  const sparkles = [1046.5, 1318.51, 1396.91, 1567.98, 1760.0, 1975.53, 2093.0, 2349.32, 2637.02];
  const rand = mulberry32(0x2fa1a003);
  for (let i = 0; i < sparkles.length; i++) {
    const offset = 0.04 + i * 0.082 + rand() * 0.045;
    const maxRem = dur - 0.02 - offset;
    if (maxRem <= 0.12) continue;
    const sDur = Math.min(maxRem, 0.44 + rand() * 0.22);
    const freq = sparkles[i] * (0.996 + rand() * 0.008);
    const peak = (0.015 + rand() * 0.004) * vol;
    playBell(ctx, bus, freq, 'chime', t0 + offset, sDur, 0.012, peak);
  }
}

// 능력치가 올라갈 때 연달아 울리는 짧은 반짝임 3개(0.8초 이내)
function sfx_status(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 0.78;
  const bus = createBus(ctx, dest, t0, dur);

  playBell(ctx, bus, 783.99, 'chime', t0 + 0.0, 0.42, 0.006, 0.068 * vol);
  playBell(ctx, bus, 987.77, 'chime', t0 + 0.095, 0.46, 0.006, 0.072 * vol);
  playBell(ctx, bus, 1174.66, 'chime', t0 + 0.19, 0.56, 0.006, 0.086 * vol);
}

// 레벨 상승 시 절제되면서도 밝게 올라가는 3음 차임(1.5초 이내)
function sfx_levelup(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 1.48;
  const bus = createBus(ctx, dest, t0, dur);

  playBell(ctx, bus, 587.33, 'chime', t0 + 0.0, 0.82, 0.009, 0.072 * vol);
  playBell(ctx, bus, 739.99, 'chime', t0 + 0.16, 0.9, 0.009, 0.078 * vol);
  playBell(ctx, bus, 880.0, 'chime', t0 + 0.34, 1.12, 0.01, 0.105 * vol);
  playTone(ctx, bus, 1760.0, 'sine', t0 + 0.34, 0.74, 0.018, 0.014 * vol, 0);
}

// 회복 시 물방울처럼 부드럽게 솟아오르는 3음(1.0초 이내)
function sfx_heal(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 0.98;
  const bus = createBus(ctx, dest, t0, dur);

  const drops = [
    [0.0, 0.52, 440.0, 659.25, 0x4ea10001],
    [0.15, 0.58, 535.0, 783.99, 0x4ea10002],
    [0.31, 0.65, 690.0, 987.77, 0x4ea10003]
  ];

  for (let i = 0; i < drops.length; i++) {
    const [offset, dDur, fStart, fEnd, seed] = drops[i];
    const start = t0 + offset;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(fStart, start);
    osc1.frequency.exponentialRampToValueAtTime(fEnd, start + 0.095);
    g1.gain.setValueAtTime(0, start);
    g1.gain.linearRampToValueAtTime(0.052 * vol, start + 0.02);
    g1.gain.exponentialRampToValueAtTime(0.0001, start + dDur - 0.006);
    g1.gain.linearRampToValueAtTime(0, start + dDur);
    osc1.connect(g1);
    g1.connect(bus);
    osc1.start(start);
    osc1.stop(start + dDur);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(fStart * 2, start);
    osc2.frequency.exponentialRampToValueAtTime(fEnd * 2, start + 0.095);
    g2.gain.setValueAtTime(0, start);
    g2.gain.linearRampToValueAtTime(0.016 * vol, start + 0.016);
    g2.gain.exponentialRampToValueAtTime(0.0001, start + dDur * 0.68);
    g2.gain.linearRampToValueAtTime(0, start + dDur * 0.72);
    osc2.connect(g2);
    g2.connect(bus);
    osc2.start(start);
    osc2.stop(start + dDur * 0.72);

    playNoiseBurst(ctx, bus, start, 0.02, 0.004, 0.006 * vol, 'bandpass', 1800, 2600, 1.0, seed);
  }

  playNoiseBurst(ctx, bus, t0, 0.92, 0.2, 0.022 * vol, 'bandpass', 1200, 2600, 0.8, 0x4ea10004);
}

// 위험 신호를 알리는 낮은 북 한 번과 뒤따르는 긴장된 저음(1.5초 이내)
function sfx_danger(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 1.48;
  const bus = createBus(ctx, dest, t0, dur);

  const drumBody = ctx.createOscillator();
  const drumGain = ctx.createGain();
  drumBody.type = 'sine';
  drumBody.frequency.setValueAtTime(118, t0);
  drumBody.frequency.exponentialRampToValueAtTime(55, t0 + 0.09);
  drumBody.frequency.exponentialRampToValueAtTime(46, t0 + 1.15);
  drumGain.gain.setValueAtTime(0, t0);
  drumGain.gain.linearRampToValueAtTime(0.118 * vol, t0 + 0.008);
  drumGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.14);
  drumGain.gain.linearRampToValueAtTime(0, t0 + 1.15);
  drumBody.connect(drumGain);
  drumGain.connect(bus);
  drumBody.start(t0);
  drumBody.stop(t0 + 1.15);

  const drumOver = ctx.createOscillator();
  const overGain = ctx.createGain();
  drumOver.type = 'sine';
  drumOver.frequency.setValueAtTime(185, t0);
  drumOver.frequency.exponentialRampToValueAtTime(88, t0 + 0.08);
  overGain.gain.setValueAtTime(0, t0);
  overGain.gain.linearRampToValueAtTime(0.032 * vol, t0 + 0.006);
  overGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.41);
  overGain.gain.linearRampToValueAtTime(0, t0 + 0.42);
  drumOver.connect(overGain);
  overGain.connect(bus);
  drumOver.start(t0);
  drumOver.stop(t0 + 0.42);

  playNoiseBurst(ctx, bus, t0, 0.055, 0.003, 0.045 * vol, 'lowpass', 360, 140, 0.707, 0xd4a60001);

  const dStart = t0 + 0.06;
  const dDur = 1.4;
  const droneLP = ctx.createBiquadFilter();
  droneLP.type = 'lowpass';
  droneLP.frequency.setValueAtTime(195, dStart);
  droneLP.frequency.exponentialRampToValueAtTime(130, dStart + dDur);
  droneLP.Q.setValueAtTime(0.707, dStart);
  droneLP.connect(bus);

  const droneEnv = ctx.createGain();
  droneEnv.gain.setValueAtTime(0, dStart);
  droneEnv.gain.linearRampToValueAtTime(1, dStart + 0.24);
  droneEnv.gain.exponentialRampToValueAtTime(0.55, dStart + 0.82);
  droneEnv.gain.exponentialRampToValueAtTime(0.0001, dStart + dDur - 0.012);
  droneEnv.gain.linearRampToValueAtTime(0, dStart + dDur);
  droneEnv.connect(droneLP);

  const droneNotes = [
    [55.0, 0.036 * vol],
    [77.78, 0.03 * vol]
  ];
  for (let i = 0; i < droneNotes.length; i++) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(droneNotes[i][0], dStart);
    g.gain.setValueAtTime(droneNotes[i][1], dStart);
    osc.connect(g);
    g.connect(droneEnv);
    osc.start(dStart);
    osc.stop(dStart + dDur);
  }
}

// 멀리서 들리는 정체 모를 짐승의 작고 불길한 낮은 울음(1.2초 이내)
function sfx_monster(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 1.18;
  const bus = createBus(ctx, dest, t0, dur);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(1, t0 + 0.2);
  env.gain.exponentialRampToValueAtTime(0.75, t0 + 0.56);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur - 0.016);
  env.gain.linearRampToValueAtTime(0, t0 + dur);
  env.connect(bus);

  const distLP = ctx.createBiquadFilter();
  distLP.type = 'lowpass';
  distLP.frequency.setValueAtTime(680, t0);
  distLP.Q.setValueAtTime(0.707, t0);
  distLP.connect(env);

  const voiceIn = ctx.createGain();
  voiceIn.gain.setValueAtTime(1, t0);

  const bp1 = ctx.createBiquadFilter();
  bp1.type = 'bandpass';
  bp1.frequency.setValueAtTime(260, t0);
  bp1.frequency.exponentialRampToValueAtTime(210, t0 + dur);
  bp1.Q.setValueAtTime(2.0, t0);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.55, t0);

  const bp2 = ctx.createBiquadFilter();
  bp2.type = 'bandpass';
  bp2.frequency.setValueAtTime(520, t0);
  bp2.frequency.exponentialRampToValueAtTime(380, t0 + dur);
  bp2.Q.setValueAtTime(2.2, t0);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.35, t0);

  voiceIn.connect(bp1);
  bp1.connect(g1);
  g1.connect(distLP);
  voiceIn.connect(bp2);
  bp2.connect(g2);
  g2.connect(distLP);

  const growlLfo = ctx.createOscillator();
  const growlDepth = ctx.createGain();
  growlLfo.type = 'sine';
  growlLfo.frequency.setValueAtTime(18.5, t0);
  growlDepth.gain.setValueAtTime(0, t0);
  growlDepth.gain.linearRampToValueAtTime(3.2, t0 + 0.25);
  growlDepth.gain.linearRampToValueAtTime(0.8, t0 + dur);
  growlLfo.connect(growlDepth);

  const voices = [
    [0, 0.05 * vol],
    [0.65, 0.04 * vol]
  ];
  for (let i = 0; i < voices.length; i++) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(82 + voices[i][0], t0);
    osc.frequency.exponentialRampToValueAtTime(94 + voices[i][0], t0 + 0.3);
    osc.frequency.exponentialRampToValueAtTime(66 + voices[i][0], t0 + dur);
    growlDepth.connect(osc.frequency);
    g.gain.setValueAtTime(voices[i][1], t0);
    osc.connect(g);
    g.connect(voiceIn);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  growlLfo.start(t0);
  growlLfo.stop(t0 + dur);

  playNoiseBurst(ctx, env, t0, dur, 0.22, 0.024 * vol, 'bandpass', 460, 320, 1.1, 0x7e570007);
}

// 멀리 골짜기에서 울려 퍼지는 거친 나무·뿔피리 한 번(1.8초 이내)
function sfx_horn(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 1.78;
  const bus = createBus(ctx, dest, t0, dur);

  function scheduleHornVoice(start, vDur, vGain, cutoffMax, seed) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.max(80, cutoffMax * 0.55), start);
    lp.frequency.exponentialRampToValueAtTime(cutoffMax, start + 0.18);
    lp.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffMax * 0.45), start + vDur);
    lp.Q.setValueAtTime(1.0, start);
    lp.connect(bus);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(1, start + 0.16);
    env.gain.setValueAtTime(1, start + vDur * 0.58);
    env.gain.exponentialRampToValueAtTime(0.0001, start + vDur - 0.015);
    env.gain.linearRampToValueAtTime(0, start + vDur);
    env.connect(lp);

    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(5.1, start);
    vibGain.gain.setValueAtTime(0, start);
    vibGain.gain.linearRampToValueAtTime(1.3, start + 0.35);
    vibGain.gain.linearRampToValueAtTime(0.4, start + vDur);
    vib.connect(vibGain);

    const partials = [
      ['sawtooth', 0, 0.4 * vGain],
      ['sawtooth', 1.1, 0.32 * vGain],
      ['triangle', -0.4, 0.18 * vGain]
    ];
    for (let i = 0; i < partials.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = partials[i][0];
      osc.frequency.setValueAtTime(158 + partials[i][1], start);
      osc.frequency.exponentialRampToValueAtTime(164.81 + partials[i][1], start + 0.14);
      osc.frequency.exponentialRampToValueAtTime(162.0 + partials[i][1], start + vDur);
      vibGain.connect(osc.frequency);
      g.gain.setValueAtTime(partials[i][2], start);
      osc.connect(g);
      g.connect(env);
      osc.start(start);
      osc.stop(start + vDur);
    }

    vib.start(start);
    vib.stop(start + vDur);

    playNoiseBurst(ctx, env, start, vDur, 0.14, 0.1 * vGain, 'bandpass', 520, 420, 1.0, seed);
  }

  scheduleHornVoice(t0, 1.44, 0.145 * vol, 880, 0x40940001);
  scheduleHornVoice(t0 + 0.28, 1.46, 0.055 * vol, 520, 0x40940002);
}

// 인연과 유대를 나타내는 아래에서 위로 울리는 따뜻한 하프 두 음(1.0초 이내)
function sfx_bond(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 0.98;
  const bus = createBus(ctx, dest, t0, dur);

  playHarpPluck(ctx, bus, 349.23, t0 + 0.0, 0.72, 0.105 * vol, 0xb0d00001);
  playHarpPluck(ctx, bus, 440.0, t0 + 0.17, 0.79, 0.115 * vol, 0xb0d00002);
}

// 무겁지 않게 낮고 길게 여운이 남는 종 한 번(2.5초 이내)
function sfx_loss(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 2.48;
  const bus = createBus(ctx, dest, t0, dur);

  playBell(ctx, bus, 220.0, 'bronze', t0, 2.46, 0.012, 0.215 * vol);
  playNoiseBurst(ctx, bus, t0, 0.028, 0.004, 0.024 * vol, 'lowpass', 480, 200, 0.707, 0x10550001);
}

// 책 덮는 소리 뒤에 붙는 잔잔한 하프·현 느낌 장조 화음(1.5초 이내)
function sfx_result_chord(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 1.48;
  const bus = createBus(ctx, dest, t0, dur);

  const chord = [174.61, 261.63, 349.23, 440.0, 523.25];
  for (let i = 0; i < chord.length; i++) {
    const offset = i * 0.045;
    const nDur = Math.min(dur - 0.02 - offset, 1.32);
    playHarpPluck(ctx, bus, chord[i], t0 + offset, nDur, 0.044 * vol, 0xc40d0001 + i);
  }

  const hStart = t0 + 0.04;
  const hDur = dur - 0.06;
  const haloEnv = ctx.createGain();
  haloEnv.gain.setValueAtTime(0, hStart);
  haloEnv.gain.linearRampToValueAtTime(1, hStart + 0.24);
  haloEnv.gain.exponentialRampToValueAtTime(0.0001, hStart + hDur - 0.014);
  haloEnv.gain.linearRampToValueAtTime(0, hStart + hDur);
  haloEnv.connect(bus);

  const haloNotes = [
    [349.23, 0.018 * vol],
    [440.0, 0.014 * vol]
  ];
  for (let i = 0; i < haloNotes.length; i++) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(haloNotes[i][0], hStart);
    g.gain.setValueAtTime(haloNotes[i][1], hStart);
    osc.connect(g);
    g.connect(haloEnv);
    osc.start(hStart);
    osc.stop(hStart + hDur);
  }
}

// 영웅이 된 순간 밝고 크게 퍼지는 종과 금관 화음(3.0초 이내)
function sfx_hero(ctx, dest, volume) {
  const vol = clampVolume(volume);
  if (!ctx || !dest || vol <= 0) return;
  const t0 = ctx.currentTime;
  const dur = 2.98;
  const bus = createBus(ctx, dest, t0, dur);

  const brassLP = ctx.createBiquadFilter();
  brassLP.type = 'lowpass';
  brassLP.frequency.setValueAtTime(320, t0);
  brassLP.frequency.exponentialRampToValueAtTime(2250, t0 + 0.26);
  brassLP.frequency.exponentialRampToValueAtTime(1300, t0 + dur - 0.04);
  brassLP.Q.setValueAtTime(0.8, t0);
  brassLP.connect(bus);

  const brassEnv = ctx.createGain();
  brassEnv.gain.setValueAtTime(0, t0);
  brassEnv.gain.linearRampToValueAtTime(1, t0 + 0.24);
  brassEnv.gain.exponentialRampToValueAtTime(0.72, t0 + 1.15);
  brassEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + dur - 0.02);
  brassEnv.gain.linearRampToValueAtTime(0, t0 + dur);
  brassEnv.connect(brassLP);

  const brassChord = [116.54, 174.61, 233.08, 293.66, 349.23, 466.16];
  for (let i = 0; i < brassChord.length; i++) {
    const f = brassChord[i];

    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(4.8, t0);
    vibGain.gain.setValueAtTime(0, t0);
    vibGain.gain.setValueAtTime(0, t0 + 0.45);
    vibGain.gain.linearRampToValueAtTime(f * 0.0045, t0 + 1.15);
    vibGain.gain.linearRampToValueAtTime(0, t0 + dur - 0.02);
    vib.connect(vibGain);

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(f, t0);
    vibGain.connect(osc1.frequency);
    g1.gain.setValueAtTime(0.011 * vol, t0);
    osc1.connect(g1);
    g1.connect(brassEnv);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(f * 1.003, t0);
    vibGain.connect(osc2.frequency);
    g2.gain.setValueAtTime(0.009 * vol, t0);
    osc2.connect(g2);
    g2.connect(brassEnv);

    osc1.start(t0);
    osc2.start(t0);
    vib.start(t0);
    osc1.stop(t0 + dur - 0.02);
    osc2.stop(t0 + dur - 0.02);
    vib.stop(t0 + dur - 0.02);
  }

  playBell(ctx, bus, 466.16, 'bronze', t0 + 0.02, 2.75, 0.01, 0.046 * vol);
  playBell(ctx, bus, 698.46, 'bronze', t0 + 0.1, 2.55, 0.01, 0.044 * vol);
  playBell(ctx, bus, 932.33, 'chime', t0 + 0.18, 2.35, 0.01, 0.042 * vol);
  playNoiseBurst(ctx, bus, t0 + 0.02, 0.045, 0.005, 0.02 * vol, 'bandpass', 2400, 1600, 0.8, 0x4e200001);
}

const SFX_SYNTH = {
  sfx_log,
  sfx_falna,
  sfx_status,
  sfx_levelup,
  sfx_heal,
  sfx_danger,
  sfx_monster,
  sfx_horn,
  sfx_bond,
  sfx_loss,
  sfx_result_chord,
  sfx_hero
};
