// Hero: photo drifts back and darkens while scrolling (one CSS variable, no layout work).
(() => {
  const hero = document.querySelector(".hero");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let frame = 0;
  function draw() {
    frame = 0;
    const travel = hero.offsetHeight - innerHeight;
    const p = travel > 0 ? Math.min(1, Math.max(0, scrollY / travel)) : 0;
    hero.style.setProperty("--p", p.toFixed(3));
  }
  addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(draw); }, { passive: true });
  draw();
})();

// Mark the part of the day that is on right now (Brno time).
(() => {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  document.querySelectorAll(".day li").forEach((li) => {
    li.toggleAttribute("data-now", hour >= Number(li.dataset.from) && hour < Number(li.dataset.to));
  });
})();

// Opening state in Brno time, from the published hours (daily 9-20).
(() => {
  const el = document.querySelector("[data-status]");
  function update() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value]));
    const minutes = Number(parts.hour) * 60 + Number(parts.minute);
    const open = minutes >= 540 && minutes < 1200;
    let text;
    if (open) text = "Teď otevřeno, do 20:00";
    else if (minutes < 540) text = "Teď zavřeno, otevíráme v 9:00";
    else text = "Teď zavřeno, otevíráme zítra v 9:00";
    el.textContent = text;
    el.toggleAttribute("data-closed", !open);
  }
  update();
  setInterval(update, 60000);
})();

// Phone bar stays out of the way while the hero buttons are on screen.
(() => {
  const bar = document.querySelector(".bar");
  const actions = document.querySelector(".actions");
  new IntersectionObserver(([entry]) => bar.toggleAttribute("data-hidden", entry.isIntersecting))
    .observe(actions);
})();
