import { haunt, LEAD } from "./voice";

// Every sound is made by the browser: a low hum, a thin high tone, dry digital
// ticks, and breaking glass. The only audio file is my own voice, in src/voice/:
// put welcome.m4a (or .wav, .mp3) there. Without it, the browser speaks instead.
const VOICE = Object.values(import.meta.glob("../voice/welcome.*", { eager: true, query: "?url", import: "default" }))[0] as string | undefined;

export const Sound = (() => {
  let ctx: AudioContext | undefined, out: GainNode, hum: GainNode | undefined, noise: AudioBuffer;
  let on = true;
  try { on = localStorage.getItem("sound") !== "off"; } catch {}

  function ready() {
    if (!on) return false;
    if (!ctx) {
      ctx = new AudioContext();
      const limit = ctx.createDynamicsCompressor();
      out = ctx.createGain();
      out.gain.value = 0.5;
      out.connect(limit).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  function tone(freq: number, length: number, volume: number, type: OscillatorType = "sine", wait = 0, glideTo = freq) {
    const t = ctx!.currentTime + wait, osc = ctx!.createOscillator(), g = ctx!.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(glideTo, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  function hiss(length: number, volume: number, filter: BiquadFilterType, freq: number, wait = 0) {
    const t = ctx!.currentTime + wait, src = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
    src.buffer = noise;
    f.type = filter;
    f.frequency.value = freq;
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random());
    src.stop(t + length + 0.05);
  }

  return {
    get on() { return on; },
    set(value: boolean) {
      on = value;
      try { localStorage.setItem("sound", on ? "on" : "off"); } catch {}
      if (on) { this.room(); this.tick(); }
      else if (ctx) { ctx.close(); ctx = hum = undefined; }
    },

    /** The room: a very low hum that never quite sits still. */
    room() {
      if (!ready() || hum) return;
      const t = ctx!.currentTime, low = ctx!.createBiquadFilter(), slow = ctx!.createOscillator(), depth = ctx!.createGain();
      hum = ctx!.createGain();
      hum.gain.setValueAtTime(0.0001, t);
      hum.gain.linearRampToValueAtTime(0.035, t + 4);
      low.type = "lowpass";
      low.frequency.value = 210;
      slow.frequency.value = 0.07;
      depth.gain.value = 80;
      slow.connect(depth).connect(low.frequency);
      slow.start();
      for (const [f, type] of [[55, "sawtooth"], [55.7, "sawtooth"], [82.2, "triangle"], [116.9, "triangle"]] as const) {
        const osc = ctx!.createOscillator();
        osc.type = type;
        osc.frequency.value = f;
        osc.connect(low);
        osc.start();
      }
      low.connect(hum).connect(out);
    },

    tick() {
      if (!ready()) return;
      tone(1900, 0.03, 0.16, "square");
      tone(92, 0.14, 0.5, "sine", 0, 48);
    },
    /** A wrong, broken-screen sound, used when the picture changes. */
    glitch(volume = 0.12) {
      if (!ready()) return;
      for (let i = 0; i < 4; i++) hiss(0.018 + Math.random() * 0.03, volume, "bandpass", 700 + Math.random() * 4200, i * 0.035 + Math.random() * 0.02);
    },
    /** Walking past a frame of light. */
    pass() {
      if (!ready()) return;
      tone(74, 0.7, 0.16, "sine", 0, 46);
      hiss(0.5, 0.02, "bandpass", 320);
    },
    /** Memories running backwards. */
    rewind() {
      if (!ready()) return;
      for (let i = 0; i < 9; i++) { hiss(0.02, 0.1, "bandpass", 1200 + i * 420, i * 0.03); tone(260 + i * 90, 0.03, 0.05, "square", i * 0.03, 200 + i * 60); }
      tone(120, 0.3, 0.3, "sine", 0.26, 50);
    },
    crack() {
      if (!ready()) return;
      hiss(0.09, 0.7, "highpass", 2600);
      for (let i = 0; i < 6; i++) tone(2300 + Math.random() * 4200, 0.12 + Math.random() * 0.4, 0.07, "sine", Math.random() * 0.09);
      tone(140, 0.1, 0.4, "sine", 0, 60);
    },

    /** The entrance: a heartbeat, a voice, pressure that builds, then breaking glass. */
    opening(at: { eye: number; welcome: number; named: number; end: number }) {
      if (!ready()) return () => {};
      const t = ctx!.currentTime, all = ctx!.createGain(), parts: OscillatorNode[] = [], timers: ReturnType<typeof setTimeout>[] = [];
      all.connect(out);
      const when = (s: number, f: () => void) => timers.push(setTimeout(() => { if (ready()) f(); }, s * 1000));
      /** A tone that grows from a to b, then stops dead. */
      const grow = (type: OscillatorType, from: number, to: number, volume: number, a: number, b: number) => {
        const osc = ctx!.createOscillator(), g = ctx!.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, t + a);
        osc.frequency.exponentialRampToValueAtTime(to, t + b);
        g.gain.setValueAtTime(0.0001, t + a);
        g.gain.exponentialRampToValueAtTime(volume, t + b - 0.05);
        g.gain.setValueAtTime(0, t + b);
        osc.connect(g).connect(all);
        osc.start(t + a);
        osc.stop(t + b + 0.05);
        parts.push(osc);
      };
      grow("sine", 48, 58, 0.45, 0, at.welcome - 0.1);
      grow("sine", 2650, 3300, 0.045, at.eye, at.welcome - 0.1);
      grow("sine", 2668, 3372, 0.045, at.eye, at.welcome - 0.1);
      grow("sawtooth", 52, 110, 0.1, at.named, at.end);
      grow("sine", 52, 65, 0.5, at.named, at.end);
      grow("sine", 2500, 4200, 0.05, at.named, at.end);
      grow("sine", 2522, 4310, 0.05, at.named, at.end);

      for (let s = at.eye + 0.3, gap = 0.95; s < at.welcome - 0.2; s += gap, gap *= 0.86) { // the heart goes faster
        when(s, () => tone(62, 0.16, 0.8, "sine", 0, 38));
        when(s + 0.17, () => tone(54, 0.14, 0.5, "sine", 0, 34));
      }
      when(at.eye + 1.75, () => { this.glitch(0.25); tone(880, 0.5, 0.12, "triangle", 0, 830); tone(932, 0.5, 0.12, "triangle", 0, 860); });
      when(at.welcome - 1, () => { hiss(1, 0.02, "bandpass", 500); tone(90, 1, 0.35, "sawtooth", 0, 900); tone(40, 1, 0.7, "sine", 0, 130); }); // falling in
      for (const s of [0.25, 0.7, 1.15]) when(at.welcome + s, () => { // each word hits
        tone(s > 1 ? 58 : 74, s > 1 ? 1.5 : 0.5, 1, "sine", 0, 26);
        hiss(s > 1 ? 0.5 : 0.12, 0.35, "lowpass", 900);
        this.glitch(0.14);
      });
      let voice: AudioBuffer | undefined;
      const here = ctx!;
      if (VOICE) fetch(VOICE).then((f) => f.arrayBuffer()).then((b) => here.decodeAudioData(b)).then((b) => { voice = b; }).catch(() => {});
      let spoken = false;
      when(at.welcome + 0.2 - LEAD, () => { if (voice) { spoken = true; haunt(ctx!, voice, all); } });
      when(at.welcome + 0.2, () => {
        if (spoken) return;
        // the browser's own voice, as low as it goes
        if (!("speechSynthesis" in window)) return;
        const say = new SpeechSynthesisUtterance("Welcome to the future.");
        say.lang = "en-GB";
        say.pitch = 0.1;
        say.rate = 0.72;
        say.volume = 0.8;
        speechSynthesis.cancel();
        speechSynthesis.speak(say);
      });
      for (let i = 0; i < 15; i++) when(at.named + 0.2 + i * 0.1, () => hiss(0.02, 0.16, "bandpass", 1500 + Math.random() * 3500));
      when(at.end - 0.75, () => this.glitch(0.3));
      when(at.end, () => {
        hiss(0.5, 1, "highpass", 1800);
        hiss(1.6, 0.35, "highpass", 4200, 0.04);
        tone(70, 1.8, 1, "sine", 0, 28);
        for (let i = 0; i < 26; i++) tone(1900 + Math.random() * 5200, 0.2 + Math.random() * 0.9, 0.06, "sine", Math.random() ** 2 * 1.3);
      });
      return () => {
        timers.forEach(clearTimeout);
        all.gain.value = 0;
        parts.forEach((o) => { try { o.stop(); } catch {} });
        if ("speechSynthesis" in window) speechSynthesis.cancel();
      };
    },
  };
})();
