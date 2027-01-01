// Opens a project story full screen over the desk. The address gets #tax-dashboard,
// so the browser's Back button closes it and the link can be shared.
(() => {
const box = document.getElementById('story');
const cards = [...document.querySelectorAll('[data-story]')];
let frame = null, clean;
function show(card) {
  if (frame) return;
  clearTimeout(clean); box.replaceChildren();
  frame = document.createElement('iframe');
  frame.title = card.querySelector('h3').textContent;
  frame.src = card.getAttribute('href');
  frame.allow = 'autoplay';
  frame.onload = () => frame && frame.contentWindow.focus();
  box.append(frame); box.classList.add('open');
  dispatchEvent(new CustomEvent('story', { detail: true }));
}
function hide() {
  if (!frame) return;
  frame = null; box.classList.remove('open');
  clean = setTimeout(() => box.replaceChildren(), 400);
  dispatchEvent(new CustomEvent('story', { detail: false }));
  cards[0].focus({ preventScroll: true });
}
const follow = () => { const c = cards.find(c => '#' + c.dataset.story === location.hash); c ? show(c) : hide(); };
cards.forEach(c => c.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab as usual
  e.preventDefault(); location.hash = c.dataset.story;
}));
addEventListener('hashchange', follow);
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow || e.data !== 'back-to-desk') return;
  history.replaceState(null, '', location.pathname + location.search); hide();
});
follow();
})();
