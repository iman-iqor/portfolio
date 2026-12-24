// The camera. Nothing is recorded or sent anywhere: each picture is shrunk to a
// tiny grid, compared with the one before to find movement, then thrown away.
export const Mirror = (() => {
  const W = 104, H = 78;
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const small = document.createElement("canvas");
  small.width = W;
  small.height = H;
  const g = small.getContext("2d", { willReadFrequently: true })!;

  const light = new Float32Array(W * H);   // brightness of each cell, 0 to 1
  const before = new Float32Array(W * H);
  const motion = new Float32Array(W * H);  // how much each cell is moving
  const hand = { x: 0.5, y: 0.5, dx: 0, dy: 0, energy: 0 };
  let stream: MediaStream | null = null, frames = 0, lastTime = -1, low = 0, high = 1;

  return {
    W, H, light, motion, hand, video,
    get on() { return !!stream; },

    async start(onEnd: () => void) {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" }, audio: false,
      });
      stream.getVideoTracks()[0].addEventListener("ended", onEnd);
      frames = 0;
      lastTime = -1;
      video.srcObject = stream;
      try { await video.play(); } catch (e) { this.stop(); throw e; }
    },

    stop() {
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      video.srcObject = null;
      motion.fill(0);
      hand.energy = hand.dx = hand.dy = 0;
    },

    // Returns true when there was a new picture to look at.
    read() {
      if (!stream || video.readyState < 2 || video.currentTime === lastTime) return false;
      lastTime = video.currentTime;
      // Fill the grid without stretching, and flip it like a mirror
      const k = Math.max(W / video.videoWidth, H / video.videoHeight);
      const w = video.videoWidth * k, h = video.videoHeight * k;
      g.setTransform(-1, 0, 0, 1, W, 0);
      g.drawImage(video, (W - w) / 2, (H - h) / 2, w, h);
      const px = g.getImageData(0, 0, W, H).data;

      let min = 1, max = 0, sum = 0, sx = 0, sy = 0;
      for (let i = 0; i < W * H; i++) {
        const v = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
        if (v < min) min = v;
        if (v > max) max = v;
        const change = frames > 2 ? Math.abs(v - before[i]) : 0;
        before[i] = v;
        const m = change > 0.07 ? Math.min(1, change * 3.5) : 0; // ignore camera noise
        motion[i] = Math.max(m, motion[i] * 0.72);
        sum += m;
        sx += m * (i % W);
        sy += m * Math.floor(i / W);
        light[i] = v;
      }
      frames++;

      // Stretch the contrast so it works in dark rooms too
      low += (min - low) * 0.1;
      high += (max - high) * 0.1;
      const range = Math.max(0.25, high - low);
      for (let i = 0; i < W * H; i++) light[i] = Math.min(1, Math.max(0, (light[i] - low) / range));

      hand.energy = sum / (W * H);
      if (sum > 12) {
        const x = sx / sum / W, y = sy / sum / H;
        hand.dx = (x - hand.x) * 0.5;
        hand.dy = (y - hand.y) * 0.5;
        hand.x += hand.dx;
        hand.y += hand.dy;
      } else {
        hand.dx = hand.dy = 0;
      }
      return true;
    },
  };
})();
