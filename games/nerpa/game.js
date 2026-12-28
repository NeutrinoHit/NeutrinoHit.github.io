// "Catch a neutrino": the nerpa follows the pointer and catches snowflakes for a minute;
// neutrinos fly through it and are caught very rarely.
(function () {
  "use strict";
  const S = window.WinterScene;
  const ROUND = 60;                 // s
  const CATCH = 1 / 40;             // chance that a neutrino crossing the nerpa is caught (hugely exaggerated)
  const RU = document.documentElement.lang === "ru";
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : many;
  };
  const T = RU ? {
    through: "насквозь!",
    caught: "поймано!",
    flew: (n) => `Сквозь нерпу ${plural(n, "пролетело", "пролетели", "пролетело")} ${n} нейтрино.`,
    none: "Не расстраивайтесь, их и телескопом ловить трудно.",
    some: "Вы поймали нейтрино! Покажите друзьям, такое случается редко.",
    best: (n) => `Лучший улов: ${n} ${plural(n, "снежинка", "снежинки", "снежинок")}.`,
    share: (s, n) => `Мой улов: ${s} ${plural(s, "снежинка", "снежинки", "снежинок")} и ${n} нейтрино. А у вас?`,
    copied: "Скопировано",
  } : {
    through: "right through!",
    caught: "caught!",
    flew: (n) => `${n} ${n === 1 ? "neutrino" : "neutrinos"} flew through the seal.`,
    none: "Don't worry, they are hard to catch even with a telescope.",
    some: "You caught a neutrino! Show your friends, this happens rarely.",
    best: (n) => `Best catch: ${n} ${n === 1 ? "snowflake" : "snowflakes"}.`,
    share: (s, n) => `My catch: ${s} ${s === 1 ? "snowflake" : "snowflakes"} and ${n} ${n === 1 ? "neutrino" : "neutrinos"}. And yours?`,
    copied: "Copied",
  };
  const $ = (id) => document.getElementById(id);
  const canvas = $("scene");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  let pup, view, back;
  let t = 0, last = 0;
  let playing = false, left = ROUND;
  let x = 0, target = 0, keys = 0;
  let flakes = [], sparks = [], words = [], nus = [];
  let snow = 0, through = 0, caught = 0, run = 0;
  let nextFlake = 0, nextNu = 0, flash = null;

  const water = () => view.h * 0.84;
  const size = () => Math.max(118, Math.min(Math.min(view.w, view.h) * 0.3, 230));
  const head = () => ({ x, y: water() - size() * 0.29, r: size() * 0.31 });

  function resize() {
    const old = view ? view.w : 0;
    view = S.fit(canvas);
    back = S.backdrop(view.w, view.h, water(), view.dpr);
    x = old ? x * view.w / old : view.w / 2;
    target = x;
  }

  function addFlake(y) {
    const r = 9 + 9 * Math.random();
    const hard = playing ? 1 + 0.7 * (1 - left / ROUND) : 0.6;
    flakes.push({ x: 20 + Math.random() * (view.w - 40), y, r, v: view.h * (0.17 + 0.13 * Math.random()) * hard,
      sway: 14 + 26 * Math.random(), phase: Math.random() * 6, turn: Math.random() * 6, spin: 1.6 * (Math.random() - 0.5) });
  }

  // a neutrino comes from any side, from below the ice as well, towards the level of the head
  function addNeutrino() {
    const h = head();
    const angle = Math.random() * 2 * Math.PI;
    const ux = Math.cos(angle), uy = Math.sin(angle);
    const aim = Math.max(30, Math.min(view.w - 30, x + (Math.random() - 0.5) * view.w * 0.5));
    const reach = Math.hypot(view.w, view.h);
    nus.push({ x: aim - ux * reach, y: h.y - uy * reach, ux, uy, left: 2 * reach, v: reach * 0.62, hit: false });
  }

  function word(text, wx, wy, color, life) { words.push({ text, x: wx, y: wy, color, life, age: 0 }); }

  function burst(bx, by, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 40 + 110 * Math.random();
      sparks.push({ x: bx, y: by, vx: v * Math.cos(a), vy: v * Math.sin(a) - 40, age: 0, life: 0.5 + 0.3 * Math.random(), color });
    }
  }

  function hud() {
    $("snow").textContent = snow;
    $("nu").textContent = caught;
    const s = Math.max(0, Math.ceil(left));
    $("time").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function step(dt) {
    t += dt;
    if (playing) {
      left -= dt;
      if (keys) target = Math.max(0, Math.min(view.w, x + keys * view.w));
      const reach = Math.max(view.w * 1.1, 620) * dt;
      const edge = size() * 0.36;
      const goal = Math.max(edge, Math.min(view.w - edge, target));
      const move = Math.max(-reach, Math.min(reach, (goal - x) * Math.min(1, dt * 14)));
      x += move;
      pup.look = Math.max(-1, Math.min(1, (goal - x) / 60));
      if (t > nextNu) { addNeutrino(); nextNu = t + 2.6 + 2.4 * Math.random(); }
    } else {
      pup.look = Math.round(Math.sin(t * 0.7));
    }
    if (t > nextFlake) {
      addFlake(-20);
      const rate = (playing ? 1.7 + 1.7 * (1 - left / ROUND) : 1.5) * Math.max(0.8, Math.min(view.w / 900, 1.5));
      nextFlake = t + 1 / rate;
    }

    const h = head();
    flakes = flakes.filter((f) => {
      f.y += f.v * dt;
      f.x += Math.sin(t * 1.3 + f.phase) * f.sway * dt;
      f.turn += f.spin * dt;
      if (playing && Math.hypot(f.x - h.x, f.y - h.y) < h.r + f.r * 0.5) {
        snow++; run++;
        pup.bite();
        burst(f.x, f.y, 6, "#e9f7ff");
        if (run % 15 === 0) pup.laugh();
        return false;
      }
      if (f.y > water() + 6) { if (playing) run = 0; return false; }
      return true;
    });

    nus = nus.filter((n) => {
      const d = n.v * dt;
      n.x += n.ux * d; n.y += n.uy * d; n.left -= d;
      if (playing && !n.hit && Math.hypot(n.x - h.x, n.y - h.y) < h.r) {
        n.hit = true;
        if (Math.random() < CATCH) {
          caught++;
          flash = { x: n.x, y: n.y, age: 0 };
          pup.surprise(2.2);
          burst(n.x, n.y, 40, "#7fd4ff");
          word(T.caught, h.x, h.y - h.r * 1.5, "#ffd666", 2.4);
          return false;
        }
        through++;
        pup.surprise(0.7);
        word(T.through, h.x, h.y - h.r * 1.35, "#ffd666", 1.1);
      }
      return n.left > 0;
    });

    sparks = sparks.filter((p) => { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; return p.age < p.life; });
    words = words.filter((w) => { w.age += dt; w.y -= 26 * dt; return w.age < w.life; });
    if (flash && (flash.age += dt) > 1.4) flash = null;
    if (playing) { hud(); if (left <= 0) finish(); }
  }

  function paint() {
    const { ctx, w, h } = view;
    ctx.drawImage(back, 0, 0, w, h);
    S.swimmer(ctx, pup, x, water(), size(), t);
    for (const f of flakes) S.flake(ctx, f);
    for (const n of nus) S.neutrino(ctx, n, 190);
    for (const p of sparks) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.4, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (flash) {                    // blue light spreads over the lake; no full-screen blinking
      const u = flash.age / 1.4, r = Math.hypot(w, h) * 0.55 * Math.sqrt(u);
      const g = ctx.createRadialGradient(flash.x, flash.y, r * 0.2, flash.x, flash.y, r + 1);
      g.addColorStop(0, "rgba(80,180,255,0)");
      g.addColorStop(0.8, `rgba(110,205,255,${(still.matches ? 0.25 : 0.5) * (1 - u)})`);
      g.addColorStop(1, "rgba(80,180,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.max(22, size() * 0.14)}px "Source Sans Pro", "Segoe UI", Arial, sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(6,20,36,.75)";
    for (const q of words) {
      const half = ctx.measureText(q.text).width / 2 + 8;
      const wx = Math.max(half, Math.min(w - half, q.x));
      ctx.globalAlpha = Math.min(1, 2 * (1 - q.age / q.life));
      ctx.strokeText(q.text, wx, q.y);
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, wx, q.y);
    }
    ctx.globalAlpha = 1;
  }

  function loop(ms) {
    const dt = Math.min((ms - last) / 1000, 0.05);   // a hidden tab simply pauses the round
    last = ms;
    step(dt);
    paint();
    requestAnimationFrame(loop);
  }

  function start() {
    snow = through = caught = run = 0;
    left = ROUND;
    nus = []; words = []; sparks = []; flash = null;
    nextFlake = t;
    nextNu = t + 4;
    playing = true;
    $("intro").hidden = $("result").hidden = true;
    $("hud").hidden = false;
    document.activeElement.blur();
    hud();
  }

  function finish() {
    playing = false;
    keys = 0;
    let best = snow;
    try {
      best = Math.max(snow, +localStorage.getItem("nerpa-best") || 0);
      localStorage.setItem("nerpa-best", best);
    } catch (e) { /* storage is off: the best catch is this one */ }
    $("r-snow").textContent = snow;
    $("r-nu").textContent = caught;
    $("r-words").textContent = `${through ? T.flew(through) + " " : ""}${caught ? T.some : T.none}`;
    $("r-best").textContent = best > snow ? T.best(best) : "";
    $("hud").hidden = true;
    $("result").hidden = false;
    if (caught) pup.laugh();
    // the finger may still be on the screen: do not let it press a button at once
    $("result").style.pointerEvents = "none";
    setTimeout(() => { $("result").style.pointerEvents = ""; $("again").focus({ preventScroll: true }); }, 500);
  }

  async function share() {
    const text = T.share(snow, caught), url = location.origin + location.pathname;
    if (navigator.share) { navigator.share({ text, url }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); } catch (e) { return; }
    const b = $("share"), was = b.textContent;
    b.textContent = T.copied;
    setTimeout(() => { b.textContent = was; }, 1600);
  }

  window.NerpaCanvas.load("../../assets/nerpa/nerpa.webp").then((p) => {
    pup = p;
    resize();
    for (let i = 0; i < 9; i++) addFlake(Math.random() * water());
    window.addEventListener("resize", resize);
    for (const type of ["pointerdown", "pointermove"]) window.addEventListener(type, (e) => { target = e.clientX; });
    const key = (e, on) => {
      const dir = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
      if (!dir || !playing) return;
      e.preventDefault();
      if (on) keys = dir; else if (keys === dir) { keys = 0; target = x; }
    };
    window.addEventListener("keydown", (e) => key(e, true));
    window.addEventListener("keyup", (e) => key(e, false));
    window.addEventListener("blur", () => { keys = 0; });
    $("start").addEventListener("click", start);
    $("again").addEventListener("click", start);
    $("share").addEventListener("click", share);
    last = performance.now();
    requestAnimationFrame(loop);
  });
})();
