// Winter night on Baikal for a canvas: sky, stars, mountains, ice, water, snowflakes, a neutrino.
// Used by the strip on the home page and by the game in games/nerpa/.
(function () {
  "use strict";
  const TAU = 2 * Math.PI;

  // repeatable numbers, so the stars and mountains stay put when the window is resized
  function random(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  function ridge(ctx, w, base, height, seed, color) {
    const r = random(seed);
    const waves = [1, 2.3, 4.1, 7.7].map((f, i) => [f * (0.8 + 0.4 * r()), r() * TAU, 1 / (1 + 1.4 * i)]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= w + 6; x += 6) {
      let v = 0;
      for (const [f, phase, a] of waves) v += a * Math.abs(Math.sin(f * x / 420 + phase));
      ctx.lineTo(x, base - height * (0.25 + 0.4 * v));
    }
    ctx.lineTo(w, base);
    ctx.fill();
  }

  // everything that does not move, painted once per size; water: y of the water edge
  function backdrop(w, h, water, dpr) {
    const c = document.createElement("canvas");
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    const shore = water - Math.max(h * 0.055, 9);
    const sky = ctx.createLinearGradient(0, 0, 0, shore);
    sky.addColorStop(0, "#071426");
    sky.addColorStop(0.6, "#11304f");
    sky.addColorStop(1, "#2b5a7d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const r = random(20261231);
    for (let i = 0; i < w * h / 5200 + 20; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * r()})`;
      ctx.beginPath();
      ctx.arc(r() * w, r() * shore * 0.8, 0.4 + 0.8 * r(), 0, TAU);
      ctx.fill();
    }
    const high = Math.min(h * 0.2, 130);
    ridge(ctx, w, shore + 1, high, 11, "#23496a");
    ridge(ctx, w, shore + 1, high * 0.55, 5, "#17354f");
    const ice = ctx.createLinearGradient(0, shore, 0, water);
    ice.addColorStop(0, "#a9cbe0");
    ice.addColorStop(1, "#e6f3fa");
    ctx.fillStyle = ice;
    ctx.fillRect(0, shore, w, water - shore);
    const lake = ctx.createLinearGradient(0, water, 0, h);
    lake.addColorStop(0, "#0f3a57");
    lake.addColorStop(1, "#061a2c");
    ctx.fillStyle = lake;
    ctx.fillRect(0, water, w, h - water);
    ctx.fillStyle = "rgba(190,225,245,.75)";
    ctx.fillRect(0, water - 1, w, 2);
    return c;
  }

  function flakeSprite(px) {
    const c = document.createElement("canvas");
    c.width = c.height = px;
    const ctx = c.getContext("2d");
    ctx.translate(px / 2, px / 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineCap = "round";
    ctx.lineWidth = px / 17;
    const R = px * 0.44;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(TAU / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -R);
      for (const [at, len] of [[0.5, 0.3], [0.76, 0.2]]) {
        ctx.moveTo(-R * len, -R * (at + len * 0.6));
        ctx.lineTo(0, -R * at);
        ctx.lineTo(R * len, -R * (at + len * 0.6));
      }
      ctx.stroke();
    }
    return c;
  }
  let sprite = null;

  // f: {x, y, r, turn}
  function flake(ctx, f) {
    sprite = sprite || flakeSprite(96);
    if (f.r < 2.6) {                              // far snow: a dot is enough
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
      return;
    }
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.turn);
    ctx.drawImage(sprite, -f.r, -f.r, 2 * f.r, 2 * f.r);
    ctx.restore();
  }

  // the pup in the water: drawn down to the water line, with ripples around it
  function swimmer(ctx, pup, x, water, size, t) {
    const line = water + size * 0.1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - size, 0, 2 * size, line);
    ctx.ellipse(x, line, size * 0.43, size * 0.05, 0, 0, TAU);
    ctx.clip();
    pup.draw(ctx, x, line + size * 0.2, size, t);
    ctx.restore();
    ctx.lineWidth = Math.max(size / 110, 1);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.35 + i / 3) % 1;
      ctx.strokeStyle = `rgba(200,232,250,${0.6 * (1 - u)})`;
      ctx.beginPath();
      ctx.ellipse(x, line + size * 0.01, size * (0.42 + 0.3 * u), size * (0.05 + 0.045 * u), 0, 0, Math.PI);
      ctx.stroke();
    }
  }

  // n: {x, y, ux, uy} with the unit vector of motion; tail in pixels
  function neutrino(ctx, n, tail) {
    const g = ctx.createLinearGradient(n.x, n.y, n.x - n.ux * tail, n.y - n.uy * tail);
    g.addColorStop(0, "rgba(255,214,102,.95)");
    g.addColorStop(1, "rgba(255,214,102,0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(n.x, n.y);
    ctx.lineTo(n.x - n.ux * tail, n.y - n.uy * tail);
    ctx.stroke();
    const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 11);
    glow.addColorStop(0, "#fffbe8");
    glow.addColorStop(0.3, "rgba(255,214,102,.9)");
    glow.addColorStop(1, "rgba(255,214,102,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 11, 0, TAU);
    ctx.fill();
  }

  // sizes the canvas to its box; returns {w, h, dpr, ctx}
  function fit(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h, dpr, ctx };
  }

  window.WinterScene = { backdrop, flake, swimmer, neutrino, fit };
})();
