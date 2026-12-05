// Slats: open a little on load, further while scrolling, and extra around the pointer.
(() => {
  const hero = document.querySelector(".hero");
  const wall = document.querySelector(".slats");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = matchMedia("(max-width: 800px)");
  let slats = [];
  let pointer = null;
  let frame = 0;
  let start = 0;

  function build() {
    const count = phone.matches ? 7 : 14;
    wall.replaceChildren(...Array.from({ length: count }, () => document.createElement("i")));
    slats = [...wall.children];
  }

  function draw(now) {
    frame = 0;
    if (!start) start = now;
    const intro = Math.min(1, (now - start) / 1600);
    const travel = hero.offsetHeight - innerHeight;
    const scrolled = travel > 0 ? Math.min(1, Math.max(0, scrollY / travel)) : 0;
    slats.forEach((slat, i) => {
      const x = (i + 0.5) / slats.length;
      // The intro runs from the middle outwards, so each slat starts a bit later than its neighbour.
      const own = Math.min(1, Math.max(0, intro * 1.6 - Math.abs(x - 0.5) * 1.2));
      const eased = 1 - Math.pow(1 - own, 3);
      // Wider gaps in the middle leave a clear window into the room.
      const spread = Math.abs(x - 0.5) * 2;
      const near = pointer === null ? 0 : Math.max(0, 1 - Math.abs(x - pointer) * 5);
      const angle = Math.min(88, 8 + eased * (76 - 30 * spread) + scrolled * (8 + 18 * spread) + near * 26);
      // The middle slats fade away as the wall finishes opening.
      slat.style.opacity = (1 - scrolled * (1 - spread) * 0.9).toFixed(2);
      // Mirror the two halves so the wall opens from the middle.
      slat.style.setProperty("--a", (x < 0.5 ? angle : -angle).toFixed(1) + "deg");
    });
    if (intro < 1) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  build();
  if (!still) {
    phone.addEventListener("change", () => { build(); schedule(); });
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      pointer = e.clientX / innerWidth;
      schedule();
    });
    hero.addEventListener("pointerleave", () => { pointer = null; schedule(); });
    schedule();
  }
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
