// Depth: as the mouse moves, near things shift a few pixels and far things barely do.
// It only works while something is moving, then rests.
(() => {
if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
// how far each thing moves, in pixels, sideways and up or down
const layers = [
  ['.cloud', 4, 0], ['.tree', 2, 0],                       // outside the window: the opposite way
  ['.item-cat-note', -1, 0],  // on the wall
  ['.item-monitor', -2.5, 0],
  ['.desk-left', -4, 0], ['.item-keyboard', -4, 0], ['.desk-right', -4, 0], // front of the desk
].flatMap(([s, x, y]) => [...document.querySelectorAll(s)].map(el => ({ el, x, y })));
layers.forEach(l => l.el.classList.add('shifts'));

let toX = 0, toY = 0, x = 0, y = 0, running = false;
function step() {
  x += (toX - x) * 0.07; y += (toY - y) * 0.07;
  const done = Math.abs(toX - x) + Math.abs(toY - y) < 0.002;
  if (done) { x = toX; y = toY; }
  for (const l of layers) l.el.style.translate = `${(x * l.x).toFixed(2)}px ${(y * l.y).toFixed(2)}px`;
  running = !done;
  if (running) requestAnimationFrame(step);
}
function aim(a, b) { toX = a; toY = b; if (!running) { running = true; requestAnimationFrame(step); } }
addEventListener('mousemove', e => {
  if (innerWidth <= 768) return aim(0, 0);
  if (document.querySelector('.overlay.active, .photo-modal.active')) return;
  aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
}, { passive: true });
document.documentElement.addEventListener('mouseleave', () => aim(0, 0));
})();
