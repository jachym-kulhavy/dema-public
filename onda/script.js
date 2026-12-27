// Live "what is served now" status in Brno time, header state and scroll reveals.
(function () {
  // Current time in Prague, independent of the visitor's time zone
  var parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Prague", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date());
  var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
  var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  var h = Number(get("hour")) + Number(get("minute")) / 60;

  // Open daily 8-24, Fri and Sat until 2 (early hours of Sat and Sun)
  var lateNight = h < 2 && (day === 6 || day === 0);
  var lateClose = (day === 5 || day === 6) ? "2:00" : "24:00";
  var wave = -1, text = "Zavřeno · otevíráme v 8:00";
  if (h >= 8 && h < 12) { wave = 0; text = "Otevřeno · teď snídaně, do 12:00"; }
  else if (h >= 12 && h < 17) { wave = 1; text = "Otevřeno · teď brunch, do 17:00"; }
  else if (h >= 17) { wave = 2; text = "Otevřeno · tapas a koktejly do " + lateClose; }
  else if (lateNight) { wave = 2; text = "Otevřeno · koktejly do 2:00"; }

  document.getElementById("now").textContent = text;
  if (wave < 0) document.querySelector(".dot").classList.add("is-closed");
  var waves = document.querySelectorAll(".wave");
  if (wave >= 0 && waves[wave]) {
    waves[wave].classList.add("is-now");
    document.querySelectorAll(".seg")[wave].classList.add("is-now");
    document.querySelector(".timeline").classList.add("has-now");
    placeDot(document.querySelectorAll(".seg")[wave], lateNight ? h + 24 : h);
  }

  // Put the pulsing dot on the wave at the current hour (8:00 = left edge, 24:00 = right edge)
  function placeDot(seg, hour) {
    var x = Math.min(1200, Math.max(0, (hour - 8) / 16 * 1200));
    var len = seg.getTotalLength(), best = seg.getPointAtLength(0);
    for (var l = 0; l <= len; l += 2) {
      var pt = seg.getPointAtLength(l);
      if (Math.abs(pt.x - x) < Math.abs(best.x - x)) best = pt;
    }
    var dot = document.getElementById("dot");
    dot.style.left = (best.x / 12) + "%";
    dot.style.top = (best.y / 1.2) + "%";
    dot.hidden = false;
  }

  // Header turns solid once the hero is scrolled past
  var top = document.querySelector(".top");
  var hero = document.querySelector(".hero");
  new IntersectionObserver(function (e) {
    top.classList.toggle("is-solid", !e[0].isIntersecting);
  }, { rootMargin: "-72px 0px 0px 0px" }).observe(hero);

  // Header switches to dark over the evening and visit sections
  var dark = new Set();
  var darkIo = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { en.isIntersecting ? dark.add(en.target) : dark.delete(en.target); });
    top.classList.toggle("is-dark", dark.size > 0);
  }, { rootMargin: "0px 0px -92% 0px" });
  document.querySelectorAll(".night, .visit, .foot").forEach(function (el) { darkIo.observe(el); });

  // Reveal on scroll
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

})();
