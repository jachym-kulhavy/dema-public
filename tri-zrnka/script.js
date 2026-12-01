document.documentElement.classList.add('js');

// Fade sections in once they scroll into view
const io = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e) => {
    e.target.classList.add('in');
    io.unobserve(e.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// Highlight today's opening hours (Brno time)
const day = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Prague' })).getDay();
document.querySelector(`.hours tr[data-day="${day}"]`).classList.add('today');
