// Tiny WebAudio synth for Warung Senja: every sound is made here, no audio files.
// The context is created lazily on the first user gesture so browsers stay happy.

let ctx = null;
let master = null;
let muted = false;

function ensureContext() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // One gentle master bus so stacked pops and fanfare notes never clip.
    master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = Boolean(value);
  return muted;
}

export function isMuted() {
  return muted;
}

// One soft sine/triangle blip with a quick decay envelope.
function tone(freq, { at = 0, dur = 0.16, type = 'sine', gain = 0.16, slide = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

// Found one: a warm two-note pop, like a cork leaving a bottle.
export function popFound(step = 0) {
  const base = 520 * Math.pow(1.059, Math.min(step, 7));
  tone(base, { dur: 0.13, type: 'sine', gain: 0.2, slide: 260 });
  tone(base * 1.5, { at: 0.055, dur: 0.18, type: 'triangle', gain: 0.14 });
}

// Wrong guess: a low, friendly thud — never a buzzer.
export function thudWrong() {
  tone(150, { dur: 0.2, type: 'triangle', gain: 0.18, slide: -70 });
  tone(96, { at: 0.02, dur: 0.24, type: 'sine', gain: 0.14, slide: -30 });
}

// Hint: a little glass chime so the pulsing ring has a voice.
export function chimeHint() {
  tone(1318, { dur: 0.34, type: 'sine', gain: 0.09 });
  tone(1760, { at: 0.09, dur: 0.4, type: 'sine', gain: 0.07 });
}

// UI buttons and level cards.
export function clickUi() {
  tone(740, { dur: 0.07, type: 'triangle', gain: 0.1, slide: 120 });
}

// Level complete: a short pentatonic climb, leaves in the air.
export function fanfare() {
  const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  notes.forEach((freq, i) => {
    tone(freq, { at: i * 0.11, dur: 0.34, type: 'triangle', gain: 0.15 });
    tone(freq / 2, { at: i * 0.11, dur: 0.3, type: 'sine', gain: 0.07 });
  });
}
