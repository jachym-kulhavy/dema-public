// Opening status in Prague time, header state, the vitrína picker, photo reveals and the falling sugar.
(function () {
  // Opening hours by weekday (0 = Sunday): [open, close] in hours
  var HOURS = [[10, 18], [9, 20], [9, 20], [9, 20], [9, 20], [9, 20], [10, 19]];
  var DAY_NAMES = ["v neděli", "v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu"];

  // Current time in Prague, independent of the visitor's time zone
  var parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Prague", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date());
  var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
  var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  var h = Number(get("hour")) + Number(get("minute")) / 60;

  if (day >= 0) {
    var today = HOURS[day], text, open = false;
    if (h < today[0]) text = "Zavřeno · dnes otevíráme v " + today[0] + ":00";
    else if (h < today[1]) { text = "Otevřeno dnes do " + today[1] + ":00"; open = true; }
    else {
      var next = (day + 1) % 7;
      text = "Zavřeno · zítra od " + HOURS[next][0] + ":00";
      if (next === 0 || next === 6) text = "Zavřeno · " + DAY_NAMES[next] + " od " + HOURS[next][0] + ":00";
    }
    document.getElementById("now").textContent = text;
    if (!open) document.querySelector(".dot").classList.add("is-closed");
    document.querySelectorAll(".hours [data-days]").forEach(function (row) {
      if (row.getAttribute("data-days").split(",").indexOf(String(day)) > -1) row.classList.add("is-today");
    });
  }

  // Header turns solid after the hero, dark over the coffee section and footer
  var top = document.querySelector(".top");
  var hero = document.querySelector(".hero");
  new IntersectionObserver(function (e) {
    top.classList.toggle("is-solid", !e[0].isIntersecting);
  }, { rootMargin: "-76px 0px 0px 0px" }).observe(hero);
  var dark = new Set();
  var darkIo = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { en.isIntersecting ? dark.add(en.target) : dark.delete(en.target); });
    top.classList.toggle("is-dark", dark.size > 0);
  }, { rootMargin: "0px 0px -92% 0px" });
  document.querySelectorAll(".coffee, .foot").forEach(function (el) { darkIo.observe(el); });

  // Vitrína: tap a dessert to show it on the stage
  var picks = document.querySelectorAll(".pick");
  var stageImgs = document.querySelectorAll(".case__photo img");
  var textBox = document.querySelector(".case__text");
  picks.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var i = Number(btn.getAttribute("data-i"));
      picks.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      stageImgs.forEach(function (img) { img.classList.toggle("is-on", Number(img.getAttribute("data-for")) === i); });
      document.getElementById("case-no").textContent = "0" + (i + 1) + " / 04";
      document.getElementById("case-name").textContent = btn.getAttribute("data-name");
      document.getElementById("case-desc").textContent = btn.getAttribute("data-desc");
      textBox.classList.remove("is-swap");
      void textBox.offsetWidth; // restart the text animation
      textBox.classList.add("is-swap");
    });
  });
  // Load the other stage photos early so a tap swaps instantly
  new IntersectionObserver(function (e, o) {
    if (e[0].isIntersecting) { stageImgs.forEach(function (img) { img.loading = "eager"; }); o.disconnect(); }
  }, { rootMargin: "400px" }).observe(document.querySelector(".case"));

  // Reveal photos on scroll
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  // Falling powdered sugar in the hero
  var canvas = document.querySelector(".hero__sugar");
  if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  var W = 0, H = 0, dpr = 1, flakes = [], running = false, visible = true, last = 0, raf = 0;
  var mouse = { x: -999, y: -999 };

  function flake(anyY) {
    var deep = Math.random() < 0.18; // a few big soft flakes for depth
    var r = deep ? 2.4 + Math.random() * 1.6 : 0.6 + Math.random() * 1.5;
    return {
      x: Math.random() * W, y: anyY ? Math.random() * H : -10 - Math.random() * 60,
      r: r, vy: 10 + r * 9 + Math.random() * 10, vx: 0,
      sway: 6 + Math.random() * 16, phase: Math.random() * 6.28, speed: 0.4 + Math.random() * 0.8,
      a: deep ? 0.22 + Math.random() * 0.15 : 0.5 + Math.random() * 0.45
    };
  }

  function size() {
    var rect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = W < 600 ? 34 : 60;
    while (flakes.length < n) flakes.push(flake(true));
    flakes.length = n;
  }

  function frame(t) {
    var dt = Math.min((t - (last || t)) / 1000, 0.05);
    last = t;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      var dx = f.x - mouse.x, dy = f.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 8100) f.vx += (dx > 0 ? 1 : -1) * (1 - d2 / 8100) * 40 * dt * 10; // breath of air from the cursor
      f.vx *= 0.94;
      f.y += f.vy * dt;
      f.x += f.vx * dt + Math.sin(t / 1000 * f.speed + f.phase) * f.sway * dt;
      if (f.y > H + 10 || f.x < -20 || f.x > W + 20) flakes[i] = flake(false);
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  function setRun() {
    var should = visible && !document.hidden;
    if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    if (!should && running) { running = false; cancelAnimationFrame(raf); }
  }

  size();
  ctx.fillStyle = "#fffdf8";
  window.addEventListener("resize", function () { size(); ctx.fillStyle = "#fffdf8"; });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; setRun(); }).observe(hero);
  document.addEventListener("visibilitychange", setRun);
  if (matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });
  }
  setRun();
})();
