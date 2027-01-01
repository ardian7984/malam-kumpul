const NOTE_OFFSETS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToFrequency(token) {
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(String(token || "").trim());
  if (!match) return null;
  const [, letter, accidental, octaveText] = match;
  const accidentalOffset = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;
  const semitone = NOTE_OFFSETS[letter.toUpperCase()] + accidentalOffset;
  const midi = 12 * (Number(octaveText) + 1) + semitone;
  return 440 * 2 ** ((midi - 69) / 12);
}

function parseSequence(text) {
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const [notePart, durationPart] = token.split(":");
      const frequency = notePart === "R" ? null : noteToFrequency(notePart);
      const beats = Number(durationPart);
      return {
        frequency,
        rest: frequency === null,
        beats: Number.isFinite(beats) && beats > 0 ? beats : 1,
      };
    });
}

function sequenceDuration(sequence, secondsPerBeat) {
  return sequence.reduce((total, note) => total + note.beats * secondsPerBeat, 0);
}

/**
 * Pemutar melodi dan musik latar bebas hak cipta dengan Web Audio.
 * Semua suara dijadwalkan lokal; tidak ada berkas audio eksternal.
 */
export function createMusicPlayer() {
  let ctx = null;
  let master = null;
  let volume = 0.8;
  let active = new Set();
  let timers = new Set();
  let playId = 0;

  function ensureContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!ctx) {
      try {
        ctx = new AudioContextClass();
        master = ctx.createGain();
        master.gain.value = volume;
        master.connect(ctx.destination);
      } catch {
        ctx = null;
        master = null;
        return null;
      }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function setVolume(value) {
    volume = Math.min(1, Math.max(0, Number(value) || 0));
    if (ctx && master) {
      master.gain.setTargetAtTime(volume, ctx.currentTime, 0.025);
    }
  }

  function stop() {
    playId += 1;
    timers.forEach((timer) => window.clearTimeout(timer));
    timers.clear();
    active.forEach((node) => {
      try {
        node.stop();
      } catch {
        /* Node mungkin sudah selesai. */
      }
    });
    active.clear();
  }

  function scheduleNote(frequency, type, level, when, duration) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, when);

    const safeDuration = Math.max(0.03, duration);
    const attack = Math.min(0.014, safeDuration * 0.3);
    const release = Math.min(0.075, safeDuration * 0.35);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + attack);
    gain.gain.setValueAtTime(level, Math.max(when + attack, when + safeDuration - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + safeDuration);

    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(when);
    oscillator.stop(when + safeDuration + 0.03);
    active.add(oscillator);
    oscillator.addEventListener("ended", () => active.delete(oscillator));
  }

  function scheduleVoice({
    sequenceText,
    type,
    level,
    startTime,
    bpm,
    limitTime,
    loop,
  }) {
    const sequence = parseSequence(sequenceText);
    if (sequence.length === 0) return;

    const secondsPerBeat = 60 / bpm;
    const passDuration = sequenceDuration(sequence, secondsPerBeat);
    if (!Number.isFinite(passDuration) || passDuration <= 0.02) return;

    let passStart = startTime;
    let guard = 0;
    do {
      let cursor = passStart;
      for (const note of sequence) {
        const noteDuration = note.beats * secondsPerBeat;
        if (cursor >= limitTime - 0.015) break;
        if (!note.rest) {
          const remaining = limitTime - cursor;
          const playDuration = Math.min(noteDuration * 0.9, remaining);
          if (playDuration >= 0.025) {
            scheduleNote(note.frequency, type, level, cursor, playDuration);
          }
        }
        cursor += noteDuration;
      }
      passStart += passDuration;
      guard += 1;
    } while (loop && passStart < limitTime - 0.015 && guard < 250);
  }

  /**
   * Putar melodi. `maxSeconds` memotong klip secara presisi; `loop` mengulang
   * pola hingga batas waktu tersebut.
   */
  function playSong({
    lead,
    bass = null,
    bpm = 100,
    loop = false,
    maxSeconds = 0,
    onEnded = null,
    leadType = "triangle",
    bassType = "sine",
    leadLevel = 0.16,
    bassLevel = 0.075,
  } = {}) {
    const audio = ensureContext();
    if (!audio) return false;
    stop();
    const currentId = playId;
    const startAt = ctx.currentTime + 0.07;
    const secondsPerBeat = 60 / bpm;
    const leadSequence = parseSequence(lead);
    const leadDuration = sequenceDuration(leadSequence, secondsPerBeat);
    if (!Number.isFinite(leadDuration) || leadDuration <= 0.02) return false;

    const hasLimit = Number(maxSeconds) > 0;
    const limitTime = hasLimit ? startAt + Number(maxSeconds) : startAt + leadDuration + 0.08;

    scheduleVoice({
      sequenceText: lead,
      type: leadType,
      level: leadLevel,
      startTime: startAt,
      bpm,
      limitTime,
      loop: Boolean(loop),
    });
    if (bass) {
      scheduleVoice({
        sequenceText: bass,
        type: bassType,
        level: bassLevel,
        startTime: startAt,
        bpm,
        limitTime,
        loop: hasLimit || Boolean(loop),
      });
    }

    const endAt = hasLimit ? limitTime : Math.min(limitTime, startAt + leadDuration);
    const delay = Math.max(0, (endAt - ctx.currentTime) * 1000) + 35;
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      if (currentId !== playId) return;
      active.forEach((node) => {
        try {
          node.stop();
        } catch {
          /* Node mungkin sudah selesai. */
        }
      });
      active.clear();
      if (typeof onEnded === "function") onEnded();
    }, delay);
    timers.add(timer);
    return true;
  }

  return {
    playSong,
    stop,
    setVolume,
  };
}
