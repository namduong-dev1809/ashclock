// Procedural Web Audio sound effects for ASHCLOCK (zero external audio files).

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) ctx = new Ctor();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'triangle', gainPeak = 0.08, delay = 0, endFreq = null) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playTap() {
      tone(520, 0.045, 'triangle', 0.04, 0, 420);
    },
    playInvalid() {
      tone(190, 0.14, 'sawtooth', 0.055, 0, 145);
    },
    playSafe() {
      tone(440, 0.14, 'triangle', 0.07, 0);
      tone(659.25, 0.22, 'sine', 0.075, 0.07);
    },
    playCheckpoint() {
      tone(392, 0.2, 'triangle', 0.07, 0);
      tone(523.25, 0.22, 'triangle', 0.07, 0.09);
      tone(783.99, 0.36, 'sine', 0.085, 0.18);
    },
    playCurseBell() {
      tone(146.83, 0.65, 'sawtooth', 0.09, 0, 110);
      tone(220, 0.55, 'triangle', 0.07, 0.04, 155);
      tone(98, 0.8, 'sine', 0.1, 0.08, 72);
    },
    playRewind() {
      tone(320, 0.12, 'sine', 0.06, 0, 620);
      tone(480, 0.18, 'triangle', 0.055, 0.08, 290);
    },
    playDawn() {
      const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
      chord.forEach((f, idx) => tone(f, 0.7, 'sine', 0.06, idx * 0.08));
    },
  };
}
