// The sketchbook: pages turn with Next, the arrow keys or a swipe
(() => {
const overlay = document.getElementById('overlay-sketchbook'), stage = overlay.querySelector('.spreads');
const spreads = [...stage.querySelectorAll('.spread')], back = document.getElementById('book-back'), next = document.getElementById('book-next');
const count = document.getElementById('book-count');
let at = 0, turning = null;
// Pictures load only once someone reaches for the book
let loaded = false;
const load = () => { if (loaded) return; loaded = true; stage.querySelectorAll('[data-src]').forEach(i => { i.src = i.dataset.src; }); };
function label() {
  back.disabled = at === 0; next.textContent = at === spreads.length - 1 ? 'Back to my desk' : at === 0 ? 'Start' : 'Next';
  count.textContent = `${at + 1} of ${spreads.length}`;
}
function settle() { if (!turning) return; turning.leaf.cancel(); turning.parts.forEach(p => p.remove()); turning = null; stage.classList.remove('turning'); }
function go(to) {
  if (to < 0 || to >= spreads.length || to === at) return;
  settle();
  const from = spreads[at], target = spreads[to], forward = to > at;
  const flat = innerWidth <= 900 || matchMedia('(prefers-reduced-motion: reduce)').matches;
  at = to; from.hidden = true; target.hidden = false; stage.scrollTop = 0; label();
  if (flat) { target.animate([{ opacity: 0 }, { opacity: 1 }], 220); return; }
  // One sheet of paper turns over the middle: the earlier spread's right page on its front, the later one's left page on its back
  const [a, b] = forward ? [from, target] : [target, from];
  const copy = (s, side) => s.querySelector('.' + side).cloneNode(true);
  const leaf = document.createElement('div'), under = forward ? copy(from, 'left') : copy(from, 'right');
  leaf.className = 'leaf'; under.classList.add('under'); leaf.append(copy(a, 'right'), copy(b, 'left'));
  [leaf, under].forEach(e => e.setAttribute('aria-hidden', 'true'));
  stage.append(under, leaf); stage.classList.add('turning');
  const open = 'rotateY(0deg)', over = 'rotateY(-180deg)';
  const anim = leaf.animate([{ transform: forward ? open : over }, { transform: forward ? over : open }], { duration: 720, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
  turning = { leaf: anim, parts: [leaf, under] };
  anim.onfinish = settle;
}
const open = () => { load(); settle(); spreads[at].hidden = true; at = 0; spreads[0].hidden = false; label(); };
back.addEventListener('click', () => { go(at - 1); if (at === 0) next.focus({ preventScroll: true }); });
next.addEventListener('click', () => at === spreads.length - 1 ? closeAll() : go(at + 1));
const books = document.querySelector('.item-books');
['pointerenter', 'focus'].forEach(e => books.addEventListener(e, load));
new MutationObserver(() => { if (overlay.classList.contains('active') && !overlay.dataset.on) { overlay.dataset.on = 1; open(); } else if (!overlay.classList.contains('active')) delete overlay.dataset.on; }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
// Straight from the sketchbook into the case study
stage.addEventListener('click', e => { if (e.target.closest('.to-story')) { closeAll(); location.hash = 'tax-dashboard'; } });
document.getElementById('open-book').addEventListener('click', () => { closeAll(); openOverlay('sketchbook'); });
addEventListener('keydown', e => {
  if (!overlay.classList.contains('active')) return;
  if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1);
});
let sx = 0, sy = 0;
stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
stage.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1)); }, { passive: true });
label();
})();
