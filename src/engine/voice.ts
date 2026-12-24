// My recorded voice, clear and natural, and everything that hides behind it.
// First something breathes in and whispers, then I speak, then a crowd answers.

/** Seconds of sound before the first word. */
export const LEAD = 1.8;

export function haunt(ctx: BaseAudioContext, voice: AudioBuffer, to: AudioNode, begin = ctx.currentTime, parts = { voice: true, dark: true }) {
  const data = voice.getChannelData(0).slice(), rate = voice.sampleRate, t = begin + LEAD;
  // (a copy: Firefox empties the original as soon as the recording starts to play)
  let peak = 0, first = 0, last = data.length - 1;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  if (!peak) return;
  while (Math.abs(data[first]) < peak * 0.08) first++; // skip the silence around the words
  while (Math.abs(data[last]) < peak * 0.12) last--;
  const from = Math.max(0, first / rate - 0.04), length = (last - first) / rate + 0.08, end = t + length;

  const gain = (value: number, into: AudioNode) => { const g = ctx.createGain(); g.gain.value = value; g.connect(into); return g; };
  const filter = (type: BiquadFilterType, freq: number, q: number, into: AudioNode) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.connect(into); return f; };
  const side = (pan: number, into: AudioNode) => { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(into); return p; };

  // a huge empty hall, made of fading noise
  const noise = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 3), ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const n = noise.getChannelData(c); for (let i = 0; i < n.length; i++) n[i] = (Math.random() * 2 - 1) * (1 - i / n.length) ** 3; }
  const hall = ctx.createConvolver();
  hall.buffer = noise;
  hall.connect(filter("lowpass", 2600, 0.5, gain(0.5, to)));

  const say = (buffer: AudioBuffer, at: number, start: number, speed: number, volume: number, into: AudioNode, swell = false) => {
    const src = ctx.createBufferSource(), g = gain(volume / peak, into);
    src.buffer = buffer;
    src.playbackRate.value = speed;
    if (swell) { g.gain.setValueAtTime(0.001, at); g.gain.exponentialRampToValueAtTime(volume / peak, at + length / speed); }
    src.connect(g);
    src.start(at, start, length);
  };

  if (parts.voice) {
    const even = ctx.createDynamicsCompressor(); // quiet words come up to the level of the loud ones
    even.threshold.value = -36; even.knee.value = 12; even.ratio.value = 5; even.attack.value = 0.004; even.release.value = 0.12;
    even.connect(gain(1.35, to));
    even.connect(gain(0.3, hall));
    say(voice, t, from, 1, 0.6, even);
  }
  if (!parts.dark) return;

  const back = ctx.createBuffer(1, data.length, rate);
  back.getChannelData(0).set(data.slice().reverse());
  const backFrom = (data.length - 1 - last) / rate;

  // before: my own words breathe in backwards, and whispers move from ear to ear
  say(back, t - length / 0.85, backFrom, 0.85, 1, hall, true);
  for (const [wait, speed, pan] of [[0.1, 1.5, -0.9], [0.55, 1.3, 0.9], [0.95, 1.7, -0.6]]) say(voice, begin + wait, from, speed, 1.1, filter("highpass", 2400, 0.7, side(pan, gain(0.9, to))));

  // behind the words: something much bigger says them too
  say(voice, t + 0.02, from, 0.55, 0.26, filter("lowpass", 700, 0.7, to));

  // after: a crowd answers from every side, a little out of tune, then the words are pulled backwards
  for (const [wait, speed, pan] of [[0.12, 0.9, -1], [0.2, 0.8, 1], [0.29, 1.07, -0.5], [0.36, 0.7, 0.5]]) say(voice, end + wait, from, speed, 0.8, filter("lowpass", 1700, 0.5, side(pan, hall)));
  say(back, end + 0.5, backFrom, 0.75, 1.1, hall);

  // strings that do not fit together, trembling, climbing until I speak and again after
  const strings = filter("bandpass", 1300, 0.6, to), shake = ctx.createOscillator(), depth = ctx.createGain(), level = gain(0, strings);
  shake.frequency.value = 11; depth.gain.value = 0.006; shake.connect(depth).connect(level.gain);
  level.gain.setValueAtTime(0, begin);
  level.gain.linearRampToValueAtTime(0.065, t - 0.05);
  level.gain.linearRampToValueAtTime(0.04, t + 0.1); // they step back while I speak
  level.gain.setValueAtTime(0.04, end);
  level.gain.linearRampToValueAtTime(0.09, end + 0.7);
  level.gain.linearRampToValueAtTime(0, end + 1.5);
  shake.start(begin); shake.stop(end + 1.6);
  [587, 622, 659, 831, 880, 932].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f * 0.8, begin);
    o.frequency.exponentialRampToValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * (i % 2 ? 1.12 : 0.9), end + 1.5);
    o.connect(level);
    o.start(begin); o.stop(end + 1.6);
  });

  // metal dragged across the floor, before and after
  for (const [at, high] of [[begin + 0.3, 900], [end + 0.35, 1500]]) for (const ratio of [1, 1.47, 2.09]) {
    const src = ctx.createBufferSource(), g = gain(0, side(at < t ? 0.7 : -0.7, hall)), f = filter("bandpass", high * ratio, 28, g);
    src.buffer = noise;
    f.frequency.setValueAtTime(high * ratio, at);
    f.frequency.linearRampToValueAtTime(high * ratio * 1.35, at + 1.1);
    g.gain.linearRampToValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.9, at + 0.5);
    g.gain.linearRampToValueAtTime(0, at + 1.1);
    src.connect(f);
    src.start(at, 0, 1.2);
  }

  // everything below sits where a small laptop speaker can play it
  const air = (at: number, long: number, freq: number, to2: number, q: number, volume: number, into: AudioNode, rise = 0.5) => {
    const src = ctx.createBufferSource(), g = gain(0, into), f = filter("bandpass", freq, q, g);
    src.buffer = flat;
    src.loop = true;
    f.frequency.setValueAtTime(freq, at);
    f.frequency.exponentialRampToValueAtTime(to2, at + long);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + long * rise);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    src.connect(f);
    src.start(at, Math.random());
    src.stop(at + long + 0.05);
  };
  const flat = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), f0 = flat.getChannelData(0);
  for (let i = 0; i < f0.length; i++) f0[i] = Math.random() * 2 - 1;

  // someone breathes right next to you: in, out, in
  air(begin, 0.65, 700, 1500, 1.6, 1.3, side(-0.8, to), 0.8);
  air(begin + 0.62, 0.6, 1100, 450, 1.6, 1.1, side(-0.8, to), 0.25);
  air(begin + 1.15, 0.6, 800, 2200, 1.4, 1.6, side(0.8, to), 0.9);

  // a scream that is not quite human climbs, then stops dead. That gap is the scary part
  const throat = gain(0, filter("bandpass", 1500, 0.8, to));
  throat.connect(gain(0.5, hall));
  throat.gain.setValueAtTime(0.0001, begin + 0.35);
  throat.gain.exponentialRampToValueAtTime(0.4, t - 0.14);
  throat.gain.linearRampToValueAtTime(0, t - 0.1);
  for (const [f, off] of [[310, 9], [329, -14], [466, 21]]) {
    const o = ctx.createOscillator(), wob = ctx.createOscillator(), wide = ctx.createGain();
    wide.gain.setValueAtTime(0, begin + 0.35);
    wide.connect(o.frequency);
    o.type = "sawtooth";
    o.detune.value = off;
    o.frequency.setValueAtTime(f, begin + 0.35);
    o.frequency.exponentialRampToValueAtTime(f * 3.4, t - 0.1);
    wob.frequency.value = 7 + f / 200;
    wide.gain.linearRampToValueAtTime(55, t - 0.1);
    wob.connect(wide);
    o.connect(throat);
    for (const x of [o, wob]) { x.start(begin + 0.35); x.stop(t); }
  }

  // radio static cracks between the words
  for (let i = 0; i < 9; i++) air(t + (length * (i + Math.random() * 0.6)) / 9, 0.03 + Math.random() * 0.05, 1800 + Math.random() * 3000, 1500, 0.8, 0.4, side(Math.random() * 1.6 - 0.8, to));

  // the shock, exactly when the last word ends
  const hit = gain(0, filter("lowpass", 3200, 0.7, to));
  hit.connect(gain(0.5, hall));
  hit.gain.setValueAtTime(0, end);
  hit.gain.linearRampToValueAtTime(0.13, end + 0.012);
  hit.gain.exponentialRampToValueAtTime(0.0001, end + 1.9);
  for (const f of [196, 208, 277, 294, 415, 440, 622, 659]) {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f * 1.06, end);
    o.frequency.exponentialRampToValueAtTime(f, end + 0.09);
    o.frequency.linearRampToValueAtTime(f * 0.93, end + 1.9);
    o.connect(hit);
    o.start(end); o.stop(end + 2);
  }
  air(end, 1.1, 5200, 900, 0.5, 0.6, to, 0.01);

  // a music box, broken, still playing in the dark
  [1319, 1245, 1319, 988, 932, 740].forEach((f, i) => {
    const at = end + 0.75 + i * 0.27 + (i > 3 ? 0.12 * (i - 3) : 0);
    for (const [m, v] of [[1, 0.24], [2.76, 0.09]]) {
      const o = ctx.createOscillator(), g = gain(0, side(i % 2 ? 0.5 : -0.5, to));
      g.connect(gain(1, hall));
      o.frequency.setValueAtTime(f * m, at);
      o.frequency.linearRampToValueAtTime(f * m * (0.985 - i * 0.004), at + 0.9); // it runs down
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(v, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
      o.connect(g);
      o.start(at); o.stop(at + 1);
    }
  });

  // a heavy door, far below, when the last word ends
  const door = ctx.createOscillator(), thud = gain(0, to);
  door.frequency.setValueAtTime(95, end); door.frequency.exponentialRampToValueAtTime(28, end + 0.5);
  thud.gain.setValueAtTime(0.0001, end); thud.gain.exponentialRampToValueAtTime(0.9, end + 0.01); thud.gain.exponentialRampToValueAtTime(0.0001, end + 1.4);
  thud.connect(gain(0.25, hall));
  door.connect(thud); door.start(end); door.stop(end + 1.5);
}
