/**
 * Pustaka efek suara rumah tangga yang disintesis langsung dengan Web Audio.
 * Tidak ada berkas audio atau jaringan yang dibutuhkan.
 */
export function createSfxPlayer() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let active = [];

  function ensureContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!ctx) {
      try {
        ctx = new AudioContextClass();
        master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);

        const length = Math.floor(ctx.sampleRate * 3);
        noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let index = 0; index < length; index += 1) {
          data[index] = Math.random() * 2 - 1;
        }
      } catch {
        ctx = null;
        master = null;
        noiseBuffer = null;
        return null;
      }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function stopAll() {
    active.forEach((node) => {
      try {
        node.stop();
      } catch {
        /* Node mungkin sudah selesai. */
      }
    });
    active = [];
  }

  function tone(nodes, at, opts) {
    const {
      f,
      f2 = null,
      type = "sine",
      dur = 0.2,
      vol = 0.14,
      attack = 0.008,
      release = 0.05,
      when = 0,
      lowpass = 0,
      vib = null,
    } = opts;

    const start = at + when;
    const end = start + Math.max(dur, attack + 0.01);
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f), start);
    if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), end);

    const gain = ctx.createGain();
    let input = osc;
    if (lowpass) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(lowpass, start);
      osc.connect(filter);
      input = filter;
    }
    input.connect(gain);
    gain.connect(master);

    const safeAttack = Math.min(attack, Math.max(0.005, dur * 0.4));
    const releaseStart = Math.max(start + safeAttack, end - Math.max(0.015, release));
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + safeAttack);
    gain.gain.setValueAtTime(Math.max(0.0002, vol), releaseStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.start(start);
    osc.stop(end + 0.03);
    nodes.push(osc);

    if (vib) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(vib.rate, start);
      lfoGain.gain.setValueAtTime(vib.depth, start);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(start);
      lfo.stop(end + 0.03);
      nodes.push(lfo);
    }
  }

  function noise(nodes, at, opts) {
    const {
      dur = 0.3,
      vol = 0.12,
      filter = "bandpass",
      f = 1000,
      f2 = null,
      q = 0.8,
      attack = 0.008,
      release = 0.08,
      when = 0,
    } = opts;

    const start = at + when;
    const end = start + Math.max(dur, attack + 0.01);
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.setValueAtTime(Math.max(40, f), start);
    biquad.Q.value = q;
    if (f2) biquad.frequency.exponentialRampToValueAtTime(Math.max(40, f2), end);

    const gain = ctx.createGain();
    source.connect(biquad);
    biquad.connect(gain);
    gain.connect(master);

    const safeAttack = Math.min(attack, Math.max(0.005, dur * 0.4));
    const releaseStart = Math.max(start + safeAttack, end - Math.max(0.015, release));
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + safeAttack);
    gain.gain.setValueAtTime(Math.max(0.0002, vol), releaseStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    source.start(start);
    source.stop(end + 0.03);
    nodes.push(source);
  }

  function schedule(nodes, at, key) {
    const T = (options) => tone(nodes, at, options);
    const N = (options) => noise(nodes, at, options);

    switch (key) {
      case "notif":
        T({ f: 880, dur: 0.12, vol: 0.18 });
        T({ f: 1175, dur: 0.14, vol: 0.18, when: 0.15 });
        break;

      case "knock":
        [0, 0.18, 0.36].forEach((when) => {
          T({ f: 130, f2: 65, type: "triangle", dur: 0.12, vol: 0.34, lowpass: 320, when });
          N({ dur: 0.05, vol: 0.1, filter: "lowpass", f: 260, when });
        });
        break;

      case "faucet":
        N({ dur: 1.4, vol: 0.16, f: 1600, f2: 1250, q: 0.5, attack: 0.08, release: 0.25 });
        N({ dur: 1.2, vol: 0.045, filter: "highpass", f: 3200, attack: 0.1, release: 0.25 });
        [0.28, 0.72, 1.03].forEach((when) => T({ f: 1150, f2: 700, dur: 0.05, vol: 0.035, when }));
        break;

      case "spoon_glass":
        [0, 0.43].forEach((when, hit) => {
          const level = hit === 0 ? 1 : 0.62;
          T({ f: 2090, dur: 0.72, vol: 0.13 * level, when });
          T({ f: 3160, dur: 0.58, vol: 0.075 * level, when });
          T({ f: 4280, dur: 0.42, vol: 0.04 * level, when });
          N({ dur: 0.035, vol: 0.055, filter: "highpass", f: 5000, when });
        });
        break;

      case "cat":
        T({ f: 520, f2: 860, dur: 0.34, vol: 0.17, lowpass: 1900, vib: { rate: 6, depth: 16 } });
        T({ f: 860, f2: 540, dur: 0.44, vol: 0.15, lowpass: 1800, when: 0.3, vib: { rate: 6, depth: 18 } });
        break;

      case "paper_tear":
        [
          [0, 0.08, 0.12],
          [0.07, 0.09, 0.15],
          [0.15, 0.06, 0.1],
          [0.22, 0.12, 0.14],
        ].forEach(([when, dur, vol]) => {
          N({ dur, vol, filter: "highpass", f: 2600, q: 0.5, when });
        });
        break;

      case "dog":
        [0, 0.28].forEach((when) => {
          T({ f: 235, f2: 110, type: "sawtooth", dur: 0.16, vol: 0.2, lowpass: 1100, when });
          N({ dur: 0.1, vol: 0.06, f: 520, q: 0.7, when });
        });
        break;

      case "rooster":
        T({ f: 500, f2: 690, type: "triangle", dur: 0.2, vol: 0.17, lowpass: 1700, vib: { rate: 7, depth: 10 } });
        T({ f: 690, f2: 620, type: "triangle", dur: 0.18, vol: 0.16, lowpass: 1700, when: 0.22, vib: { rate: 7, depth: 10 } });
        T({ f: 640, f2: 560, type: "triangle", dur: 0.16, vol: 0.15, lowpass: 1700, when: 0.42, vib: { rate: 7, depth: 10 } });
        T({ f: 560, f2: 430, type: "triangle", dur: 0.3, vol: 0.14, lowpass: 1500, when: 0.61, vib: { rate: 6, depth: 10 } });
        break;

      case "microwave":
        [0, 0.26, 0.52].forEach((when) => T({ f: 1320, dur: 0.16, vol: 0.16, when }));
        break;

      case "duck":
        [0, 0.29].forEach((when) => {
          T({ f: 310, f2: 210, type: "sawtooth", dur: 0.18, vol: 0.14, lowpass: 1400, when, vib: { rate: 24, depth: 16 } });
        });
        break;

      case "bird":
        [0, 0.13, 0.26, 0.4, 0.54, 0.69].forEach((when, index) => {
          const high = index % 2 === 0;
          T({ f: high ? 1900 : 2450, f2: high ? 2550 : 1750, dur: 0.085, vol: 0.12, when: when + 0.01 });
          T({ f: high ? 2750 : 3200, f2: high ? 3400 : 2600, dur: 0.06, vol: 0.045, when: when + 0.04 });
        });
        break;

      case "broom":
        [0, 0.32, 0.64].forEach((when) => {
          N({ dur: 0.22, vol: 0.13, f: 560, q: 0.65, when, attack: 0.04 });
        });
        break;

      case "rain":
        N({ dur: 2.35, vol: 0.17, filter: "lowpass", f: 3100, f2: 2200, q: 0.4, attack: 0.14, release: 0.35 });
        N({ dur: 2.25, vol: 0.055, f: 650, q: 0.35, attack: 0.15, release: 0.3 });
        [0.35, 0.82, 1.18, 1.62, 1.95].forEach((when) => T({ f: 1750, f2: 1200, dur: 0.04, vol: 0.022, when }));
        break;

      case "door_creak":
        T({ f: 170, f2: 290, type: "sawtooth", dur: 0.88, vol: 0.1, lowpass: 1500, vib: { rate: 11, depth: 25 }, attack: 0.08 });
        T({ f: 720, f2: 880, type: "triangle", dur: 0.24, vol: 0.055, when: 0.72, attack: 0.05, vib: { rate: 14, depth: 12 } });
        break;

      case "horn":
        [0, 0.57].forEach((when) => {
          T({ f: 392, type: "sawtooth", dur: 0.42, vol: 0.105, lowpass: 1700, when });
          T({ f: 494, type: "sawtooth", dur: 0.42, vol: 0.08, lowpass: 1700, when });
        });
        break;

      case "thunder":
        N({ dur: 0.14, vol: 0.13, filter: "highpass", f: 1100, when: 0 });
        N({ dur: 2.4, vol: 0.28, filter: "lowpass", f: 240, f2: 75, q: 0.6, attack: 0.02, release: 0.5, when: 0.02 });
        N({ dur: 1.8, vol: 0.13, filter: "lowpass", f: 380, f2: 120, q: 0.5, attack: 0.05, release: 0.4, when: 0.38 });
        break;

      case "blender":
        T({ f: 92, f2: 112, type: "sawtooth", dur: 1.55, vol: 0.095, lowpass: 1000, vib: { rate: 22, depth: 8 }, attack: 0.07 });
        N({ dur: 1.5, vol: 0.06, f: 900, f2: 1150, q: 0.6, attack: 0.08 });
        break;

      case "phone_ring":
        [0, 0.52, 1.04].forEach((when) => {
          T({ f: 1000, type: "triangle", dur: 0.36, vol: 0.11, when, vib: { rate: 20, depth: 45 } });
          T({ f: 1260, type: "sine", dur: 0.36, vol: 0.055, when, vib: { rate: 20, depth: 35 } });
        });
        break;

      case "frog":
        [0, 0.15, 0.3, 0.45, 0.62].forEach((when, index) => {
          T({ f: index < 3 ? 150 : 128, f2: 92, type: "triangle", dur: 0.11, vol: 0.18, lowpass: 750, when });
          N({ dur: 0.075, vol: 0.035, f: 460, q: 1.2, when });
        });
        break;

      case "goat":
        [0, 0.82].forEach((when) => {
          T({ f: 440, f2: 350, type: "sawtooth", dur: 0.56, vol: 0.15, lowpass: 1500, when, vib: { rate: 8, depth: 30 } });
        });
        break;

      case "stove":
        N({ dur: 0.05, vol: 0.12, filter: "highpass", f: 1900 });
        N({ dur: 0.95, vol: 0.09, filter: "lowpass", f: 3600, q: 0.4, attack: 0.05, release: 0.2, when: 0.1 });
        T({ f: 1200, f2: 820, dur: 0.03, vol: 0.08, when: 0.16 });
        break;

      case "cow":
        T({ f: 175, f2: 125, type: "sawtooth", dur: 1.0, vol: 0.16, lowpass: 620, attack: 0.12, vib: { rate: 3, depth: 5 } });
        T({ f: 165, f2: 120, type: "triangle", dur: 0.72, vol: 0.08, lowpass: 500, when: 1.15, attack: 0.08 });
        break;

      case "fan":
        N({ dur: 2.25, vol: 0.095, f: 420, f2: 460, q: 0.65, attack: 0.18, release: 0.3 });
        T({ f: 92, f2: 100, type: "sine", dur: 2.2, vol: 0.045, attack: 0.2, release: 0.3 });
        break;

      case "bottle_pop":
        T({ f: 190, f2: 65, dur: 0.09, vol: 0.28, attack: 0.004 });
        N({ dur: 0.035, vol: 0.09, filter: "highpass", f: 1600 });
        break;

      case "washing_machine":
        N({ dur: 2.05, vol: 0.105, filter: "lowpass", f: 560, q: 0.5, attack: 0.1, release: 0.25 });
        T({ f: 68, f2: 74, type: "triangle", dur: 2.0, vol: 0.06, lowpass: 300, attack: 0.1, release: 0.25 });
        [0.12, 0.74, 1.36].forEach((when) => {
          T({ f: 105, f2: 55, type: "triangle", dur: 0.12, vol: 0.16, lowpass: 350, when });
          N({ dur: 0.065, vol: 0.07, f: 1300, q: 0.7, when });
        });
        break;

      case "alarm":
        for (let index = 0; index < 8; index += 1) {
          T({
            f: index % 2 === 0 ? 880 : 990,
            type: "triangle",
            dur: 0.105,
            vol: 0.135,
            lowpass: 1900,
            when: index * 0.16,
          });
        }
        break;

      case "scissors":
        [0, 0.21].forEach((when) => {
          N({ dur: 0.075, vol: 0.13, filter: "highpass", f: 2800, q: 0.6, when });
          T({ f: 3100, f2: 1700, dur: 0.04, vol: 0.045, when });
        });
        break;

      case "kettle":
        N({ dur: 1.2, vol: 0.105, f: 900, f2: 2200, q: 0.7, attack: 0.15, release: 0.2 });
        T({ f: 520, f2: 880, type: "triangle", dur: 1.3, vol: 0.065, lowpass: 2200, attack: 0.18, release: 0.25, vib: { rate: 5.5, depth: 10 } });
        N({ dur: 1.45, vol: 0.05, f: 1500, f2: 2600, q: 0.5, attack: 0.2, release: 0.25 });
        break;

      case "clock_tick":
        [0, 0.5, 1.0, 1.5].forEach((when, index) => {
          const high = index % 2 === 0;
          T({ f: high ? 1450 : 980, f2: high ? 920 : 620, dur: 0.035, vol: high ? 0.15 : 0.11, when, attack: 0.004 });
          T({ f: high ? 420 : 330, f2: high ? 300 : 230, type: "triangle", dur: 0.06, vol: 0.06, when });
        });
        break;

      case "vacuum":
        T({ f: 105, f2: 128, type: "sawtooth", dur: 1.85, vol: 0.1, lowpass: 1100, attack: 0.1, release: 0.22, vib: { rate: 9, depth: 3 } });
        N({ dur: 1.8, vol: 0.09, f: 720, f2: 900, q: 0.6, attack: 0.12, release: 0.22 });
        break;

      default:
        T({ f: 660, f2: 880, dur: 0.15, vol: 0.14 });
        break;
    }
  }

  function play(key) {
    const audio = ensureContext();
    if (!audio) return false;
    stopAll();
    const nodes = [];
    schedule(nodes, audio.currentTime + 0.03, key);
    active = nodes;
    return true;
  }

  return {
    play,
    stopAll,
  };
}
