// The nerpa pup on a canvas (front view), for web pages. No dependencies.
//   const pup = await NerpaCanvas.load();        // takes nerpa.webp next to this script
//   pup.look = -1 | 0 | 1;  pup.bite(); pup.laugh(); pup.surprise();
//   pup.draw(ctx, x, y, size, t);                // x: centre, y: bottom edge, t: seconds
(function () {
  "use strict";
  // part: [atlas x, y, w, h, viewBox x, y, w, h]; the puppet is drawn in a 400 x 400 box
  const PARTS = {"flipper_L": [174, 676, 171, 139, 4.67, 299.0, 114.0, 92.67], "flipper_R": [0, 676, 172, 141, 281.0, 299.33, 114.67, 94.0], "body": [0, 358, 520, 316, 26.33, 189.33, 347.0, 210.67], "head": [0, 0, 392, 356, 75.0, 41.67, 261.33, 237.0], "eye_L": [115, 819, 106, 103, 109.67, 129.67, 70.67, 68.67], "glint_L": [228, 928, 76, 61, 123.0, 137.67, 51.0, 40.33], "eye_R": [223, 819, 106, 103, 219.67, 129.67, 70.67, 68.67], "glint_R": [306, 928, 76, 61, 233.0, 137.67, 51.0, 40.33], "eyelid_L": [347, 676, 113, 107, 107.33, 128.33, 75.33, 71.33], "eyelid_R": [0, 819, 113, 107, 217.33, 128.33, 75.33, 71.33], "mouth_open": [150, 928, 76, 70, 174.67, 231.33, 50.67, 46.33], "whiskers_L": [0, 928, 148, 80, 83.33, 209.33, 98.33, 53.33], "whiskers_R": [331, 819, 145, 82, 218.33, 211.0, 97.0, 54.67]};
  const PIVOTS = {"flipper_L": [108.0, 318.0], "flipper_R": [292.0, 318.0], "body": [200.0, 400.0], "head": [200.0, 310.0], "eye_L": [145.0, 164.0], "eye_R": [255.0, 164.0], "mouth_open": [200.0, 234.0], "eyelid_L": [145.0, 129.0], "eyelid_R": [255.0, 129.0], "whiskers_L": [182.0, 228.0], "whiskers_R": [218.0, 228.0]};
  const HERE = document.currentScript.src.replace(/[^/]*$/, "");

  const smooth = (x) => { const u = Math.min(Math.max(x, 0), 1); return u * u * (3 - 2 * u); };
  // rises during a, falls during the last b seconds of an action of length T
  const envelope = (t, T, a, b) => (t < 0 || t > T ? 0 : smooth(t / a) * (1 - smooth((t - T + b) / b)));

  class Pup {
    constructor(img) {
      this.img = img;
      this.look = 0;
      this.lookNow = 0;
      this.t = 0;
      this.start = { bite: -9, laugh: -9, surprise: -9 };
      this.length = { bite: 0.24, laugh: 1.3, surprise: 1.1 };
      this.nextBlink = 1.5;
    }

    bite() { if (this.t - this.start.bite > 0.16) this.start.bite = this.t; }
    laugh() { this.start.laugh = this.t; }
    surprise(seconds = 1.1) { this.start.surprise = this.t; this.length.surprise = seconds; }

    pose(t) {
      const dt = Math.min(Math.max(t - this.t, 0), 0.1);
      this.t = t;
      this.lookNow += (this.look - this.lookNow) * (1 - Math.exp(-dt * 9));
      if (t > this.nextBlink + 0.28) this.nextBlink = t + 1.3 + 2.2 * Math.random();
      const lid = Math.sin(Math.PI * Math.min(Math.max((t - this.nextBlink) / 0.28, 0), 1));
      const at = (k) => t - this.start[k];
      const laugh = envelope(at("laugh"), this.length.laugh, 0.18, 0.3);
      const wow = envelope(at("surprise"), this.length.surprise, 0.12, 0.25);
      const bite = envelope(at("bite"), this.length.bite, 0.08, 0.14);
      const osc = Math.sin(2 * Math.PI * 3.2 * at("laugh"));
      const flap = laugh * (12 + 8 * osc) + 5 * (0.5 + 0.5 * Math.sin(t * 2.2));
      return {
        head: 9 * this.lookNow - 3 * laugh * osc,
        glint: 6 * this.lookNow,
        lift: -4 * laugh * Math.abs(osc) - 6 * wow - 2 * Math.sin(t * 1.85),
        lid: wow > 0.1 ? 0 : lid,
        mouth: Math.max(laugh * (0.85 + 0.15 * osc), wow, 0.8 * bite),
        eye: 1 + 0.12 * wow,
        flipper: flap,
        whisker: 2.2 * Math.sin(t * 3.1),
      };
    }

    draw(ctx, x, y, size, t) {
      const p = this.pose(t);
      const k = size / 400;
      const put = (name) => {
        const [sx, sy, sw, sh, dx, dy, dw, dh] = PARTS[name];
        ctx.drawImage(this.img, sx, sy, sw, sh, dx, dy, dw, dh);
      };
      // turn (degrees) and scale about the pivot of a part, then draw inside
      const about = (name, deg, kx, ky, inside) => {
        const [px, py] = PIVOTS[name];
        ctx.save();
        ctx.translate(px, py);
        if (deg) ctx.rotate(deg * Math.PI / 180);
        ctx.scale(kx, ky);
        ctx.translate(-px, -py);
        inside();
        ctx.restore();
      };
      ctx.save();
      ctx.translate(x - size / 2, y - size + p.lift * k);
      ctx.scale(k, k);
      about("flipper_L", p.flipper, 1, 1, () => put("flipper_L"));
      about("flipper_R", -p.flipper, 1, 1, () => put("flipper_R"));
      put("body");
      about("head", p.head, 1, 1, () => {
        put("head");
        for (const s of ["L", "R"]) {
          about("eye_" + s, 0, p.eye, p.eye, () => {
            put("eye_" + s);
            ctx.translate(p.glint, 0);
            put("glint_" + s);
          });
          if (p.lid > 0.02) about("eyelid_" + s, 0, 1, p.lid, () => put("eyelid_" + s));
        }
        if (p.mouth > 0.02) about("mouth_open", 0, 1, p.mouth, () => put("mouth_open"));
        about("whiskers_L", p.whisker, 1, 1, () => put("whiskers_L"));
        about("whiskers_R", -p.whisker, 1, 1, () => put("whiskers_R"));
      });
      ctx.restore();
    }
  }

  window.NerpaCanvas = {
    load(src = HERE + "nerpa.webp") {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(new Pup(img));
        img.onerror = reject;
        img.src = src;
      });
    },
  };
})();
