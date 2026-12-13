let audioCtx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0) {
  const ctx = getContext();
  if (!ctx) return;

  const startAt = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);

  gain.gain.setValueAtTime(0.001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

export function playCatchSound() {
  playTone(587.33, 0.12, 'triangle', 0.15, 0);
  playTone(880, 0.16, 'triangle', 0.16, 0.07);
}

export function playHitSound() {
  playTone(210, 0.18, 'sawtooth', 0.12, 0);
  playTone(150, 0.22, 'sawtooth', 0.12, 0.1);
}

export function playGiftSound() {
  playTone(523.25, 0.14, 'triangle', 0.15, 0);
  playTone(659.25, 0.14, 'triangle', 0.15, 0.09);
  playTone(783.99, 0.16, 'triangle', 0.16, 0.18);
  playTone(1046.5, 0.28, 'triangle', 0.18, 0.27);
}

export function playVictorySound() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.22, 'triangle', 0.16, idx * 0.1);
  });
}