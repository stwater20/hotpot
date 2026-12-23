// 配樂與音效都用 Web Audio 即時合成，沒有任何音檔。預設靜音，按了才有聲音。
let ctx, bus, music, timer, step = 0, nextAt = 0;
const KEY = 'hotpot:sound';
const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const sound = { on: false, wanted: read() };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

function boot() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  bus = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); bus.connect(comp).connect(ctx.destination);
  music = ctx.createGain(); music.gain.value = .5; music.connect(bus);
}
function tone(at, freq, dur, { type = 'triangle', gain = .2, to = bus, slide, attack = .004 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + dur);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  o.connect(g).connect(to); o.start(at); o.stop(at + dur + .02);
}
let noiseBuf;
function noise(at, dur, { gain = .1, freq = 6000, type = 'highpass', to = bus } = {}) {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur); s.connect(f).connect(g).connect(to); s.start(at, Math.random() * .5, dur + .02);
}

/* 16 小節的小曲：五聲音階，像小吃店門口的電子琴。每格是八分音符，0 是休止。 */
const A1 = [72, 0, 76, 79, 0, 76, 74, 72, 69, 0, 72, 74, 0, 72, 69, 67];
const A2 = [72, 0, 76, 79, 0, 81, 79, 76, 74, 76, 74, 72, 74, 0, 0, 0];
const A3 = [72, 0, 76, 79, 0, 81, 79, 76, 74, 72, 69, 74, 72, 0, 0, 0];
const B1 = [81, 0, 81, 79, 76, 0, 79, 0, 81, 84, 81, 79, 76, 0, 74, 0];
const B2 = [76, 0, 76, 74, 72, 0, 69, 0, 72, 74, 76, 79, 74, 0, 0, 0];
const TUNE = [A1, A2, A1, A3, B1, B2, B1, A3].flat();
const ROOTS = [48, 45, 48, 43, 48, 45, 43, 48, 53, 48, 53, 48, 45, 50, 43, 48]; // 每小節一個根音
const LEN = 60 / 116 / 2;
function tick() {
  while (nextAt < ctx.currentTime + .2) {
    const i = step % TUNE.length, bar = Math.floor(i / 8), k = i % 8, at = nextAt + (k % 2 ? LEN * .14 : 0), n = TUNE[i], root = ROOTS[bar];
    if (n) { tone(at, hz(n), .42, { gain: .17, to: music }); tone(at, hz(n + 12), .16, { type: 'sine', gain: .07, to: music }); }
    if (k === 0 || k === 4) tone(at, hz(root - (k ? 5 : 0)), .3, { type: 'sine', gain: .3, to: music });
    if (k === 2 || k === 6) [12, 16, 19].forEach((d) => tone(at, hz(root + d + (root === 45 || root === 50 ? (d === 16 ? -1 : 0) : 0)), .13, { type: 'square', gain: .022, to: music }));
    noise(at, .035, { gain: k % 2 ? .05 : .025, to: music });
    if (k === 3 || k === 6) tone(at, 1150, .05, { type: 'sine', gain: .1, slide: 820, to: music });
    if (Math.random() < .12) tone(at + Math.random() * .1, 260 + Math.random() * 200, .09, { type: 'sine', gain: .08, slide: 900, to: music }); // 咕嚕
    nextAt += LEN; step++;
  }
}
export async function setSound(on) {
  sound.on = on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 無痕模式 */ }
  if (on) { if (!ctx) boot(); await ctx.resume(); nextAt = ctx.currentTime + .08; clearInterval(timer); timer = setInterval(tick, 60); }
  else if (ctx) { clearInterval(timer); await ctx.suspend(); }
}
document.addEventListener('visibilitychange', () => { if (!ctx || !sound.on) return; if (document.hidden) { clearInterval(timer); ctx.suspend(); } else setSound(true); });

const SFX = {
  plop: (t) => { tone(t, 420, .16, { type: 'sine', gain: .5, slide: 120 }); tone(t + .07, 300, .13, { type: 'sine', gain: .3, slide: 760 }); noise(t, .12, { gain: .12, freq: 1400, type: 'bandpass' }); },
  scoop: (t) => tone(t, 260, .12, { type: 'sine', gain: .35, slide: 700 }),
  lid: (t) => { [523, 1319, 2093, 2794].forEach((f, i) => tone(t, f * 1.01, .9 - i * .15, { gain: .14 })); noise(t + .1, 1, { gain: .18, freq: 2600 }); },
  stamp: (t) => { tone(t, 130, .2, { type: 'sine', gain: .9, slide: 45 }); noise(t, .07, { gain: .4, freq: 900, type: 'lowpass' }); },
  pass: (t) => [72, 76, 79, 84].forEach((n, i) => tone(t + i * .07, hz(n), .22, { gain: .25 })),
};
export const sfx = (name) => { if (sound.on && ctx) SFX[name](ctx.currentTime + .01); };
