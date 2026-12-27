// Hour slider: relights the hero photo and says what is open at that time.
const root = document.documentElement;
const hour = document.getElementById('hour');
const out = document.getElementById('time');
const state = document.getElementById('state');
const dayButtons = document.querySelectorAll('[data-day]');
let day = 'week';

const clamp = (n) => Math.min(1, Math.max(0, n));
const format = (h) => `${Math.floor(h) % 24}:${h % 1 ? '30' : '00'}`;

function describe(h) {
  const cafe = h >= (day === 'week' ? 8 : 10) && h < 22;
  const club = day === 'week' && h >= 18 && h < 24.5;
  if (cafe && club) return 'Otevřená je kavárna i Club Absenter.';
  if (cafe) return 'Kavárna má otevřeno.';
  if (club) return 'Kavárna už má zavřeno, Club Absenter jede do 0:30.';
  return h < 12 ? 'Ještě zavřeno, otevíráme v 10:00.' : 'Zavřeno.';
}

function update() {
  const h = Number(hour.value);
  const night = clamp((h - 16) / 4);
  root.style.setProperty('--night', night.toFixed(2));
  root.style.setProperty('--day', (1 - night).toFixed(2));
  out.textContent = format(h);
  hour.setAttribute('aria-valuetext', format(h));
  state.textContent = describe(h);
}

function setDay(next) {
  day = next;
  dayButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.day === day)));
  update();
}

// Start at the visitor's current time when it falls inside the slider.
const now = new Date();
const current = now.getHours() + (now.getMinutes() >= 30 ? 0.5 : 0);
if (current >= 8) hour.value = current;
hour.addEventListener('input', update);
dayButtons.forEach((b) => b.addEventListener('click', () => setDay(b.dataset.day)));
setDay(now.getDay() === 0 || now.getDay() === 6 ? 'weekend' : 'week');

if ('IntersectionObserver' in window) {
  root.classList.add('js');
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach((el) => seen.observe(el));
}
