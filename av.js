// av.js — 배경 그림 · 배경음 · 효과음 연결(표시 전용 · 결과 불변). 2026-12-23 Claude.
// 원칙: 게임 상태(S)는 읽기만 한다(쓰기 0). Math.random 을 부르지 않는다. 게임 함수를 감싸지 않고 화면 변화(MutationObserver)만 본다.
// 소리는 기본 꺼짐(사용자가 켜야 함, 첫 클릭 뒤 재생). 설정은 localStorage 'danmachi.av' 에만 저장(게임 결과와 무관).
// 연결표: 프로젝트 파일 assets/integration/ASSET_WIRING_r1.md. 출처: assets/ASSET_SOURCES.md.
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined' || window.__AV_LOADED) return;
  window.__AV_LOADED = true;

  // ── 합성 효과음(제미나이 작성 sfx_synth.js 를 그대로 닫힌 범위에 넣음). 전역에 두면 script.js 의 mulberry32 를 덮어써 게임 난수가 바뀌므로 반드시 이 안에 둔다. ──
  const SYNTH = (function () {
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

    return SFX_SYNTH;
  })();

  const KEY = 'danmachi.av';
  const DEF = { sound: false, bgm: 0.5, sfx: 0.7, bg: true };
  function loadCfg() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return Object.assign({}, DEF, o && typeof o === 'object' ? o : {}); } catch (_) { return Object.assign({}, DEF); } }
  function saveCfg() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (_) {} }
  const cfg = loadCfg();

  // ── 소재 표 ──
  const BG = 'assets/bg/', BGM = 'assets/bgm/', SFXD = 'assets/sfx/';
  // 반복 구간(초): 파일 = 원본 처음~반복 끝. 끝 2.5초는 반복 시작 직전과 겹쳐 이어 놓음(프로젝트 파일 bgm/ASSET_LOG.md).
  const TRACKS = {
    title: [0, 153.1605], town: [26.4707, 101.8981], hometown: [15.1394, 135.1491], far_east: [52.2913, 122.2853],
    forest: [25.8206, 144.1120], dungeon: [28.0497, 124.0500], battle: [18.2973, 145.1337], war: [9.5666, 153.5858],
    sorrow: [64.4586, 160.4821], hero: [61.6722, 125.6754], ending: [24.0559, 132.7575]
  };
  const FILE_SFX = { click: 'sfx_click', choice: 'sfx_choice', year: 'sfx_year', item: 'sfx_item', hurt: 'sfx_hurt', bookclose: 'sfx_bookclose' };
  const REGION_SCENE = { rakia: ['bg_rakia', 'hometown'], melen: ['bg_melen', 'hometown'], far_east: ['bg_far_east', 'far_east'], telskyura: ['bg_telskyura', 'hometown'], elven_forest: ['bg_elven_forest', 'forest'], unknown: ['bg_home', 'hometown'] };
  const WAR_EVENTS = ['conscript', 'ares_mobilization', 'wargame', 'w3_wargame_support', 'w3_wargame_watch', 'war'];
  const DANGER_EVENTS = ['minotaur', 'encounter_goliath', 'floor_boss_upper', 'floor_lord_hunt', 'legend_clash', 'purple_moth', 'deep_floor_survey', 'clash', 'city_disaster', 'hero_sacrifice'];
  const HEAVY_SFX = ['hurt', 'danger', 'monster', 'loss'];

  function st() { try { return (typeof S !== 'undefined' && S && typeof S === 'object') ? S : null; } catch (_) { return null; } }
  function area(id) { try { return (typeof EVENT_AREA !== 'undefined' && EVENT_AREA[id]) ? EVENT_AREA[id][0] : null; } catch (_) { return null; } }
  function heavy() { try { return typeof heavySoftOn === 'function' && heavySoftOn(); } catch (_) { return false; } }
  // 던전 그림 · 곡 · 몬스터 소리 방어(2026-12-24 ChatGPT 1차 차단 1): 그해 게임이 실제로 보인 던전 사건이 있고, 게임 자신의 던전 입장 판정(canEnterDungeon, 읽기만)이
  // 참일 때만 던전 소재를 고른다. 판정 함수가 없으면 팔나 사용 가능(active · unbound)으로 대신한다. 소재 쪽에서 던전 노출을 새로 만들지 않기 위한 겹 방어(게임 규칙 무변경).
  function canDungeon(s) { try { if (!s) return false; if (typeof canEnterDungeon === 'function') return !!canEnterDungeon(s); return s.falnaState === 'active' || s.falnaState === 'unbound'; } catch (_) { return false; } }
  function dungeonYear(s, evs) { return canDungeon(s) && Array.isArray(evs) && evs.some(id => area(id) === 'dungeon'); }
  function activeScreen() { const a = document.querySelector('.screen.active'); return a ? a.id : ''; }

  // ── 그림 층 ──
  let bgEl = null, bgCur = '';
  function ensureLayer() {
    if (bgEl) return;
    const css = document.createElement('style');
    css.textContent = [
      '#av-bg{position:fixed;inset:0;z-index:-1;background:#1a1a1a center/cover no-repeat;opacity:0;transition:opacity .8s ease, background-image .8s ease;pointer-events:none}',
      '#av-bg.on{opacity:.6}',
      '#av-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(16,18,26,.35),rgba(16,18,26,.75))}',
      'body.av-bg-on{background-color:transparent}',
      'body.av-bg-on .game-container{background:rgba(34,34,38,.88)}   /* 2026-12-24 backdrop-filter 뺌: 글이 바뀔 때마다 큰 영역을 다시 흐리게 그려 느려짐(UI-1 타이머 시험에서 드러남) */',
      '#av-ctl{position:static;display:flex;gap:6px;align-items:center;justify-content:flex-end;font-size:.85em;width:calc(100% - 32px);max-width:1180px;margin:8px auto 0;box-sizing:border-box}',   // 맨 위 한 줄(고정 아님): 시간 막대 단추와 겹치지 않게
      '#av-ctl button{width:auto;margin:0;padding:4px 10px;font-size:.9em;background:rgba(27,27,27,.9);color:#e5a822;border:1px solid #e5a822;border-radius:4px;cursor:pointer}',
      '#av-panel{position:fixed;top:44px;right:8px;z-index:31;width:260px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:12px;background:rgba(27,27,27,.97);border:1px solid #555;border-radius:8px;text-align:left;font-size:.9em;display:none}',
      '#av-panel.open{display:block}',
      '#av-panel label{display:block;margin:6px 0}',
      '#av-panel input[type=range]{width:100%}',
      '#av-credits{white-space:pre-wrap;font-size:.85em;line-height:1.5;color:#ccc;border-top:1px solid #444;margin-top:8px;padding-top:8px;display:none}',
      '#av-credits.open{display:block}',
      // ── 배경 그림에 맞춘 색(루카 2026-12-23): 남색 · 금색 · 양피지. 배경 그림 보기를 끄면 원래 색으로 돌아간다(body.av-bg-on 범위). ──
      'body.av-bg-on{color:#ece6d6}',
      'body.av-bg-on .game-container{background:rgba(19,24,40,.86);border:1px solid rgba(229,168,34,.18)}',
      'body.av-bg-on #timebar{background:rgba(16,20,34,.95);border-color:#34405e}',
      'body.av-bg-on #stats,body.av-bg-on #abil{background:#2e3854;border-color:#2e3854}',
      'body.av-bg-on #stats div,body.av-bg-on #abil div{background:#161d31}',
      'body.av-bg-on .entry{border-left-color:#3a4560}',
      'body.av-bg-on .entry.event{border-left-color:#e5a822}',   // 2026-12-24 사건 줄 금색 선 유지(결과 줄과 구별, 화면 수정 스레드 지적)
      'body.av-bg-on #player-name,body.av-bg-on .help-row #life-seed,body.av-bg-on #auto-speed,body.av-bg-on select{background:#121828;color:#ece6d6;border-color:#4a5676}',
      'body.av-bg-on .u2-card{background:rgba(26,33,53,.92);border-color:#34405e}',
      'body.av-bg-on .u2-tab{background:#1a2135;border-color:#34405e}',
      'body.av-bg-on #choices button.choice{border-color:#5a6688}',
      'body.av-bg-on #choices button.choice:hover{border-color:#e5a822}',
      'body.av-bg-on button.auto-pause{border-color:#5a6688}',
      'body.av-bg-on .play-opts{border-top-color:#2e3854}',
      'body.av-bg-on .copyright-notice{color:#cfc6b0;text-shadow:0 1px 2px #000}',
      // 효과 꼬리표: 남색(기타)만 양피지색으로. 초록 · 주황 · 보라 · 빨강은 유지(루카 2026-12-13)
      'body.av-bg-on #choices:not(.hints-off) button.choice[data-hint]:not([data-hint*="↑"]):not([data-hint*="↓"]):not([data-hint^="판정"]):not([data-hint*="죽음"])::after{background:#d9c9a3;border-color:#a8956a;color:#2a2010}'
    ].join('\n');
    document.head.appendChild(css);
    bgEl = document.createElement('div'); bgEl.id = 'av-bg'; bgEl.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(bgEl, document.body.firstChild);
  }
  function setBg(name) {
    ensureLayer();
    if (!cfg.bg || !name) { bgEl.classList.remove('on'); document.body.classList.remove('av-bg-on'); return; }
    document.body.classList.add('av-bg-on'); bgEl.classList.add('on');
    if (name === bgCur) return;
    bgCur = name;
    bgEl.style.backgroundImage = 'url("' + BG + name + '.webp")';
    bgEl.style.backgroundPosition = name === 'bg_title' ? '62% center' : 'center';   // 휴대폰 세로: 탑(가로 약 62%)에 맞춤
  }

  // ── 소리 ──
  let ctx = null, master = null, bgmGain = null, sfxGain = null, unlocked = false;
  const isHttp = /^https?:$/.test(location.protocol);
  const buffers = {};   // 이름 → AudioBuffer | Promise
  function audioCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); } catch (_) { return null; }
    master = ctx.createGain(); master.connect(ctx.destination);
    bgmGain = ctx.createGain(); bgmGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.connect(master);
    applyVol(); return ctx;
  }
  function applyVol() {
    if (!ctx) return;
    const t = ctx.currentTime;
    bgmGain.gain.setTargetAtTime(cfg.sound ? cfg.bgm : 0, t, 0.05);
    sfxGain.gain.setTargetAtTime(cfg.sound ? cfg.sfx * 2.5 : 0, t, 0.05);   // 효과음은 배경음보다 작게 만들어져 있어 2.5배(약 +8 dB)
    if (htmlBgm) htmlBgm.volume = cfg.sound ? Math.min(1, cfg.bgm) : 0;
  }
  function loadBuf(path) {
    if (buffers[path]) return buffers[path];
    if (!isHttp || !audioCtx() || typeof fetch !== 'function') return (buffers[path] = Promise.resolve(null));
    return (buffers[path] = fetch(path).then(r => r.ok ? r.arrayBuffer() : null).then(ab => ab ? new Promise(res => ctx.decodeAudioData(ab, res, () => res(null))) : null).then(b => (buffers[path] = b || null)).catch(() => (buffers[path] = null)));
  }

  // 배경음: http(s) 는 Web Audio 버퍼(반복 구간 정확), file:// 는 <audio> 로 대신(반복 지점 근처에서 되감기).
  let bgmName = '', bgmSrc = null, bgmEnv = null, htmlBgm = null, htmlTimer = null, firstPlay = true;
  // 최종 선택 기록(시험 · 점검용, 재생 요청 직전 값). 최근 400건만, 화면 · 결과에 쓰지 않는다.
  const trace = []; let traceN = 0;
  function rec(e) { e.n = ++traceN; trace.push(e); if (trace.length > 400) trace.shift(); }
  function playBgm(name) {
    const req = name;
    if (!cfg.sound || !unlocked || heavyBlocked(name)) name = cfg.sound && unlocked ? fallbackBgm(name) : '';
    if (name === bgmName) return;
    if (name) rec({ k: 'bgm', req, fin: name, heavy: heavy(), region: regionBgm });
    bgmName = name;
    stopBgm();
    if (!name || !TRACKS[name]) return;
    const path = BGM + 'bgm_' + name + '.mp3', [ls, le] = TRACKS[name];
    if (isHttp && audioCtx()) {
      Promise.resolve(loadBuf(path)).then(buf => {
        if (!buf || bgmName !== name) { if (!buf && bgmName === name) htmlPlay(path, ls, le); return; }
        const src = ctx.createBufferSource(), env = ctx.createGain();
        src.buffer = buf; src.loop = true; src.loopStart = ls; src.loopEnd = Math.min(le, buf.duration);
        src.connect(env); env.connect(bgmGain);
        const t = ctx.currentTime, fade = firstPlay ? 1.5 : 1.0; firstPlay = false;
        env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + fade);
        src.start(t); bgmSrc = src; bgmEnv = env;
      });
    } else htmlPlay(path, ls, le);
  }
  function htmlPlay(path, ls, le) {
    try {
      htmlBgm = new Audio(path); htmlBgm.preload = 'auto'; htmlBgm.volume = 0;
      const a = htmlBgm, target = Math.min(1, cfg.bgm);
      a.addEventListener('ended', () => { try { a.currentTime = ls; a.play(); } catch (_) {} });
      const p = a.play(); if (p && p.catch) p.catch(() => {});
      let v = 0; const fi = setInterval(() => { v = Math.min(target, v + target / 15); if (htmlBgm === a) a.volume = cfg.sound ? v : 0; if (v >= target) clearInterval(fi); }, 100);
      htmlTimer = setInterval(() => { if (a.currentTime >= le - 0.06) a.currentTime = ls + (a.currentTime - le) + 0.06; }, 40);
    } catch (_) {}
  }
  function stopBgm() {
    if (bgmSrc && ctx) { const s = bgmSrc, e = bgmEnv, t = ctx.currentTime; try { e.gain.cancelScheduledValues(t); e.gain.setValueAtTime(e.gain.value, t); e.gain.linearRampToValueAtTime(0, t + 1.0); s.stop(t + 1.05); } catch (_) {} }
    bgmSrc = null; bgmEnv = null;
    if (htmlBgm) { try { htmlBgm.pause(); } catch (_) {} htmlBgm = null; }
    if (htmlTimer) { clearInterval(htmlTimer); htmlTimer = null; }
  }
  function heavyBlocked(name) { return heavy() && (name === 'battle' || name === 'war' || name === 'sorrow'); }
  let regionBgm = 'town';
  function fallbackBgm(name) { return heavyBlocked(name) ? regionBgm : name; }

  // 효과음: 한 번에 최대 2개. 무거운 장면 요약 켜짐이면 부상·위험·몬스터·이별 소리를 뺀다.
  function sfx(list) {
    if (!cfg.sound || !unlocked || !audioCtx()) return;
    const fin = finalSfx(list);
    if (fin.length) rec({ k: 'sfx', req: list.filter(Boolean), fin, heavy: heavy() });
    fin.forEach(playOne);
  }
  function playOne(n) {
    try {
      if (n === 'result') { playOne('bookclose'); setTimeout(() => synth('sfx_result_chord'), 220); return; }
      if (FILE_SFX[n]) {
        const path = SFXD + FILE_SFX[n] + '.mp3';
        if (isHttp) { Promise.resolve(loadBuf(path)).then(b => { if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; const g = ctx.createGain(); g.gain.value = 0.25; s.connect(g); g.connect(sfxGain); s.start(); }); }
        else { const a = new Audio(path); a.volume = Math.min(1, cfg.sfx * 0.6); const p = a.play(); if (p && p.catch) p.catch(() => {}); }
        return;
      }
      synth('sfx_' + n);
    } catch (_) {}
  }
  function finalSfx(list) { const uniq = []; for (const n of list) if (n && !uniq.includes(n) && !(heavy() && HEAVY_SFX.includes(n))) uniq.push(n); return uniq.slice(-2); }
  function synth(fn) { if (SYNTH[fn] && ctx) SYNTH[fn](ctx, sfxGain, 1.0); }

  // ── 상황 판단(S 읽기만) ──
  let prev = null, yearEvents = [], yearAge = -1, lastScreen = '', lastLogLen = 0;
  function snap(s) {
    const rel = Array.isArray(s.relations) ? s.relations : [];
    const abil = s.abil && typeof s.abil === 'object' ? Object.values(s.abil).reduce((a, v) => a + (Number(v) || 0), 0) : 0;
    return { age: s.age, hp: Number(s.hp) || 0, level: Number(s.level) || 0, falna: s.falnaState || 'none', items: Array.isArray(s.items) ? s.items.length : 0,
      lost: rel.filter(r => r && r.alive === false).length, bond: Number(s.bond) || 0, valis: Number(s.valis) || 0, abil };
  }
  function chooseScene(s, scr) { const r = pick(s, scr, yearEvents, prev); if (r.region) regionBgm = r.region; return [r.bg, r.bgm]; }
  // 순수 고르기: 상태 s · 화면 scr · 그해 보인 사건 evs · 앞 스냅샷 pv → { bg, bgm, region }. 내부 상태를 바꾸지 않는다(시험에서 합성 상태로도 부른다).
  function pick(s, scr, evs, pv) {
    if (scr === 'screen-start' || scr === 'screen-loading' || !s) return { bg: 'bg_title', bgm: 'title', region: '' };
    if (scr === 'screen-result') {
      const hero = Array.isArray(s.milestones) && s.milestones.some(m => m && m.id === 'hero');
      const fled = Array.isArray(s.residenceHistory) && s.residenceHistory.some(h => h && h.reason === 'fled');
      const bg = hero ? 'bg_end_hero' : s.job === 'retired' ? 'bg_end_retire' : fled ? 'bg_end_fled' : 'bg_end_rest';
      return { bg, bgm: 'ending', region: '' };
    }
    const regionId = s.location && s.location.regionId;
    let bg, bgm;
    if (regionId === 'orario' || !regionId) {
      bgm = 'town';
      if ((Number(s.age) || 0) <= 12) { bg = 'bg_home'; bgm = 'hometown'; }
      else if (s.job === 'guild_staff' || s.job === 'guild') bg = 'bg_guild';
      else if (s.familia) bg = 'bg_familia_hall';
      else if (s.employer || s.job === 'waitstaff') bg = 'bg_tavern';
      else if (s.job && s.job !== 'child' && s.job !== 'retired' && s.job !== 'adventurer' && s.job !== 'supporter') bg = 'bg_market';
      else bg = 'bg_orario';
    } else { const r = REGION_SCENE[regionId] || ['bg_home', 'hometown']; bg = r[0]; bgm = r[1]; }
    const region = bgm;
    evs = Array.isArray(evs) ? evs : [];
    if (evs.includes('hero_sacrifice')) { bg = 'bg_dragon_valley'; bgm = 'battle'; }
    else if (evs.some(id => WAR_EVENTS.includes(id))) { bg = 'bg_war'; bgm = 'war'; }
    else if (dungeonYear(s, evs)) {
      const f = Number(s.deepestFloor) || 1;
      bg = f >= 37 ? 'bg_dungeon_deep' : f >= 25 ? 'bg_dungeon_lower' : f >= 13 ? 'bg_dungeon_middle' : 'bg_dungeon_upper';
      bgm = (pv && pv.hp - (Number(s.hp) || 0) >= 20) ? 'battle' : 'dungeon';
    }
    if (pv && snap(s).lost > pv.lost) bgm = 'sorrow';
    return { bg, bgm, region };
  }

  function tick() {
    const scr = activeScreen(), s = st();
    const sounds = [];
    if (s && scr === 'screen-play') {
      if (s.age !== yearAge) { if (yearAge !== -1) sounds.push('year'); yearAge = s.age; yearEvents = []; }
      const id = s.currentEventId;
      if (id && !yearEvents.includes(id)) {
        yearEvents.push(id);
        if (WAR_EVENTS.includes(id)) sounds.push('horn');
        else if (dungeonYear(s, [id])) sounds.push('monster');
        if (DANGER_EVENTS.includes(id)) sounds.push('danger');
      }
      const now = snap(s);
      if (prev && prev.age !== undefined) {
        if (now.falna !== prev.falna && prev.falna === 'none') sounds.push('falna');
        if (now.level > prev.level && prev.level >= 1) sounds.push('levelup');
        else if (now.abil > prev.abil) sounds.push('status');
        if (now.items > prev.items || now.valis < prev.valis - 500) sounds.push('item');
        if (now.hp > prev.hp + 2) sounds.push('heal');
        if (now.hp < prev.hp - 2) sounds.push('hurt');
        if (now.bond > prev.bond + 2) sounds.push('bond');
        if (now.lost > prev.lost) sounds.push('loss');
        if (Array.isArray(s.milestones) && s.milestones.some(m => m && m.id === 'hero') && !prev.hero) sounds.push('hero');
      }
      now.hero = Array.isArray(s.milestones) && s.milestones.some(m => m && m.id === 'hero');
      const scene = chooseScene(s, scr); prev = now;
      setBg(scene[0]); playBgm(scene[1]);
    } else {
      if (scr === 'screen-result' && lastScreen !== 'screen-result') { sounds.push('result'); }
      if (scr === 'screen-start' && lastScreen !== 'screen-start') { prev = null; yearAge = -1; yearEvents = []; }
      const scene = chooseScene(s, scr); setBg(scene[0]);
      if (scr === 'screen-result' && s && Array.isArray(s.milestones) && s.milestones.some(m => m && m.id === 'hero')) playBgm('hero'); else playBgm(scene[1]);
    }
    lastScreen = scr;
    sfx(sounds);
  }
  let pending = false;
  function schedule() { if (pending) return; pending = true; (window.requestAnimationFrame || setTimeout)(() => { pending = false; try { tick(); } catch (_) {} }); }

  // ── 조절 단추 · 설정 · 출처 ──
  const CREDITS = [
    '소재 출처',
    '- 배경 그림 22장: ChatGPT 이미지 생성(OpenAI)으로 만든 게임 고유 그림',
    '- 배경음 11곡: Google Gemini 음악 만들기로 만든 게임 고유 곡',
    '- 효과음(합성 12개): Google Gemini 가 작성한 Web Audio 코드로 실시간 합성',
    '- 효과음(녹음 6개): Kenney (www.kenney.nl) — Interface Sounds · Impact Sounds · RPG Audio, CC0 1.0 (creativecommons.org/publicdomain/zero/1.0/)',
    '이 게임의 그림·음악 일부는 생성형 AI 로 만들었습니다. 원작 그림·음악을 사용하거나 모방하지 않았습니다.'
  ].join('\n');
  function buildCtl() {
    const box = document.createElement('div'); box.id = 'av-ctl';
    const snd = document.createElement('button'); snd.type = 'button'; snd.id = 'av-sound';
    const set = document.createElement('button'); set.type = 'button'; set.id = 'av-settings'; set.textContent = '설정';
    box.appendChild(snd); box.appendChild(set);
    const panel = document.createElement('div'); panel.id = 'av-panel';
    panel.innerHTML = '<label>배경음 <input type="range" id="av-bgm" min="0" max="1" step="0.05"></label>' +
      '<label>효과음 <input type="range" id="av-sfx" min="0" max="1" step="0.05"></label>' +
      '<label class="auto"><input type="checkbox" id="av-bgshow"> 배경 그림 보기</label>' +
      '<button type="button" id="av-credit-btn" style="width:auto;padding:4px 10px;font-size:.9em;background:transparent;color:#ddd;border:1px solid #666">소재 출처</button>' +
      '<div id="av-credits"></div>';
    const gc = document.querySelector('.game-container'); if (gc && gc.parentNode === document.body) document.body.insertBefore(box, gc); else document.body.appendChild(box);
    document.body.appendChild(panel);
    panel.querySelector('#av-credits').textContent = CREDITS;
    const label = () => { snd.textContent = cfg.sound ? '소리 켜짐' : '소리 꺼짐'; snd.setAttribute('aria-pressed', cfg.sound ? 'true' : 'false'); };
    label();
    const bgmR = panel.querySelector('#av-bgm'), sfxR = panel.querySelector('#av-sfx'), bgC = panel.querySelector('#av-bgshow');
    bgmR.value = cfg.bgm; sfxR.value = cfg.sfx; bgC.checked = !!cfg.bg;
    snd.addEventListener('click', () => { cfg.sound = !cfg.sound; saveCfg(); label(); unlock(); applyVol(); if (!cfg.sound) { bgmName = ''; stopBgm(); } else { bgmName = ''; schedule(); } });
    set.addEventListener('click', () => panel.classList.toggle('open'));
    bgmR.addEventListener('input', () => { cfg.bgm = Number(bgmR.value); saveCfg(); applyVol(); });
    sfxR.addEventListener('input', () => { cfg.sfx = Number(sfxR.value); saveCfg(); applyVol(); });
    bgC.addEventListener('change', () => { cfg.bg = bgC.checked; saveCfg(); bgCur = ''; schedule(); });
    panel.querySelector('#av-credit-btn').addEventListener('click', () => panel.querySelector('#av-credits').classList.toggle('open'));
  }
  function unlock() { if (!cfg.sound) return; const c = audioCtx(); if (!c) return; if (c.state === 'suspended' && c.resume) c.resume(); unlocked = true; }

  function init() {
    ensureLayer(); buildCtl();
    // 첫 클릭 뒤에만 소리(브라우저 자동 재생 제한). 버튼 누름 · 선택 소리.
    document.addEventListener('click', ev => {
      const wasLocked = !unlocked; unlock();
      if (wasLocked && unlocked) { bgmName = ''; schedule(); }
      const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b || (b.id && b.id.indexOf('av-') === 0)) return;
      sfx([b.closest('#choices') ? 'choice' : 'click']);
    }, true);
    const root = document.querySelector('.game-container') || document.body;
    new MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__AV = { cfg, chooseScene: (scr) => { const r = pick(st(), scr || activeScreen(), yearEvents, prev); return [r.bg, r.bgm]; }, pick, canDungeon, finalSfx, finalBgm: (n) => (heavyBlocked(n) ? regionBgm : n), trace: () => trace.slice(), snap, state: () => ({ bg: bgCur, bgm: bgmName, unlocked, yearEvents: yearEvents.slice() }), synthNames: Object.keys(SYNTH) };
})();
