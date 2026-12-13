// Tiny WebAudio sound bank: paper steps, stamp chimes, a fold sweep.
// No audio files, everything is synthesised after the first user gesture.
export function createSoundBank() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    step() {
      tone(520 + Math.random() * 80, 0.05, 'triangle', 0.035);
    },
    bump() {
      tone(140, 0.09, 'square', 0.05, 90);
    },
    stamp() {
      tone(880, 0.14, 'sine', 0.14);
      tone(1318, 0.2, 'sine', 0.12, null, 0.07);
    },
    fold() {
      tone(300, 0.38, 'sawtooth', 0.045, 980);
      tone(1200, 0.3, 'triangle', 0.05, 420, 0.05);
    },
    locked() {
      tone(220, 0.16, 'square', 0.07, 180);
    },
    levelClear() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.1));
    },
    win() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
        tone(f, 0.3, 'triangle', 0.13, null, i * 0.13),
      );
    },
  };
}
