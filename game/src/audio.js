// All sound synthesised with WebAudio: lift bell, cable hum, coin fare,
// complaint buzzer, door thunk. No audio files, no network.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  board() { tone(520, 0.09, 'triangle', 0.1); tone(780, 0.08, 'triangle', 0.07, 0.05); },
  refuse() { tone(160, 0.16, 'square', 0.06); },
  bell() { tone(1318, 0.5, 'sine', 0.1); tone(1975, 0.35, 'sine', 0.05); },
  ride() { tone(90, 0.7, 'sawtooth', 0.03, 0, 60); },
  coin(n = 1) { for (let i = 0; i < Math.min(5, n); i++) tone(1180 + i * 160, 0.12, 'square', 0.045, i * 0.07); },
  complaint() { tone(220, 0.35, 'square', 0.08, 0, -90); },
  action() { tone(660, 0.1, 'triangle', 0.1); tone(990, 0.14, 'triangle', 0.09, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'triangle', 0.1, i * 0.15)); },
};
