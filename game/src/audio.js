// All sound is synthesised with WebAudio: no audio files, no network. Every sound is a short
// envelope over an oscillator (or filtered noise for the thud), so the game stays silent until
// the player first interacts, as browsers require.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ type = 'sine', from = 440, to = null, seconds = 0.15, gain = 0.12, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise({ seconds = 0.15, gain = 0.15, frequency = 800, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(start);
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
    /** Two quick descending gobbles, the turkey's call. */
    gobble() {
      tone({ type: 'square', from: 520, to: 300, seconds: 0.09, gain: 0.07 });
      tone({ type: 'square', from: 460, to: 240, seconds: 0.11, gain: 0.07, delay: 0.1 });
      tone({ type: 'square', from: 380, to: 200, seconds: 0.12, gain: 0.06, delay: 0.2 });
    },
    jump() {
      tone({ type: 'sine', from: 280, to: 640, seconds: 0.14, gain: 0.09 });
    },
    slide() {
      noise({ seconds: 0.16, gain: 0.06, frequency: 1200 });
    },
    pickup() {
      tone({ type: 'sine', from: 880, to: 1320, seconds: 0.1, gain: 0.09 });
      tone({ type: 'sine', from: 1320, to: 1760, seconds: 0.1, gain: 0.07, delay: 0.08 });
    },
    feather() {
      [660, 880, 1100, 1320].forEach((freq, i) => tone({ type: 'triangle', from: freq, seconds: 0.12, gain: 0.08, delay: i * 0.07 }));
    },
    stumble() {
      noise({ seconds: 0.22, gain: 0.2, frequency: 500 });
      tone({ type: 'sawtooth', from: 220, to: 90, seconds: 0.25, gain: 0.1 });
    },
    caught() {
      [392, 370, 349, 311].forEach((freq, i) => tone({ type: 'sawtooth', from: freq, seconds: 0.22, gain: 0.09, delay: i * 0.16 }));
      noise({ seconds: 0.4, gain: 0.12, frequency: 300, delay: 0.1 });
    },
    escaped() {
      [523, 659, 784, 1047, 1319].forEach((freq, i) => tone({ type: 'triangle', from: freq, seconds: 0.18, gain: 0.09, delay: i * 0.1 }));
    },
    click() {
      tone({ type: 'sine', from: 700, to: 900, seconds: 0.06, gain: 0.06 });
    },
  };
}
