// The strip with the nerpa on the home pages: <a class="nerpa-strip"><canvas></canvas>...</a>.
// It snows from 20 December to 14 January; the nerpa stays all year.
(function () {
  "use strict";
  const strip = document.querySelector(".nerpa-strip");
  const canvas = strip && strip.querySelector("canvas");
  if (!canvas || !window.NerpaCanvas || !window.WinterScene) return;
  const S = window.WinterScene;
  const now = new Date();
  const day = (now.getMonth() + 1) * 100 + now.getDate();
  const snowing = day >= 1220 || day <= 114;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  window.NerpaCanvas.load().then((pup) => {
    let view, back, flakes = [], t = 0, last = 0, frame = 0, seen = true;
    let nu = null, nextNu = 5, nextLook = 2, pointer = null;
    const water = () => view.h * 0.8;
    const size = () => Math.min(view.h * 0.86, 160, view.w * 0.36);
    const seat = () => (view.w < 600 ? view.w * 0.79 : view.w * 0.76);

    function resize() {
      if (!canvas.clientWidth || !canvas.clientHeight) return;     // not laid out: nothing to draw
      view = S.fit(canvas);
      back = S.backdrop(view.w, view.h, water(), view.dpr);
      const n = snowing ? Math.round(view.w / 14) : 0;
      flakes = Array.from({ length: n }, (_, i) => {
        const r = i % 3 ? 1 + 1.4 * Math.random() : 4 + 4 * Math.random();
        return { x: Math.random() * view.w, y: Math.random() * view.h, r, v: 9 + 4.5 * r, turn: Math.random() * 6,
          spin: Math.random() - 0.5, phase: Math.random() * 6 };
      });
      paint();
    }

    function paint() {
      const { ctx, w, h } = view;
      ctx.drawImage(back, 0, 0, w, h);
      S.swimmer(ctx, pup, seat(), water(), size(), t);
      const text = view.w * 0.58;               // the snow is fainter behind the words
      for (const f of flakes) {
        ctx.globalAlpha = f.x < text ? 0.35 : 1;
        S.flake(ctx, f);
      }
      ctx.globalAlpha = 1;
      if (nu) S.neutrino(ctx, nu, 120);
    }

    function step(dt) {
      const { w } = view;
      t += dt;
      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += Math.sin(t * 0.8 + f.phase) * 7 * dt;
        f.turn += f.spin * dt;
        if (f.y > water() + 4) { f.y = -10; f.x = Math.random() * w; }
      }
      if (pointer !== null) pup.look = Math.max(-1, Math.min(1, (pointer - seat()) / 260));
      else if (t > nextLook) { pup.look = [-1, 0, 0, 1][Math.floor(Math.random() * 4)]; nextLook = t + 1.5 + 2.5 * Math.random(); }
      if (!nu && t > nextNu) {
        const angle = -0.25 + 0.5 * Math.random();
        const s = Math.random() < 0.5 ? 1 : -1;
        const ux = s * Math.cos(angle), uy = Math.sin(angle), reach = w;
        nu = { x: seat() - ux * reach, y: water() - size() * 0.45 - uy * reach, ux, uy, left: 2 * reach, half: false };
      }
      if (nu) {
        const d = Math.max(w * 0.9, 420) * dt;
        nu.x += nu.ux * d; nu.y += nu.uy * d; nu.left -= d;
        if (!nu.half && nu.left < w) { nu.half = true; pup.surprise(); }
        if (nu.left < 0) { nu = null; nextNu = t + 9 + 8 * Math.random(); }
      }
    }

    function loop(ms) {
      frame = 0;
      if (!view || !canvas.clientWidth || !seen || document.hidden || still.matches) return;
      step(Math.min((ms - last) / 1000, 0.05));
      last = ms;
      paint();
      frame = requestAnimationFrame(loop);
    }
    function run() {
      if (frame || still.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }

    resize();
    new ResizeObserver(() => { if (!view || canvas.clientWidth !== view.w || canvas.clientHeight !== view.h) { resize(); run(); } }).observe(canvas);
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) run(); }).observe(strip);
    document.addEventListener("visibilitychange", run);
    still.addEventListener("change", run);
    strip.addEventListener("pointermove", (e) => { pointer = e.clientX - strip.getBoundingClientRect().left; });
    strip.addEventListener("pointerleave", () => { pointer = null; });
    run();
  }, () => {});
})();
