// All clickable elements
const clickables = document.querySelectorAll('[data-label]');
const overlays = document.querySelectorAll('.overlay');
const tag = document.getElementById('tag');
const tagHead = document.getElementById('tag-head');
const tagSub = document.getElementById('tag-sub');
const hint = document.getElementById('hint');
// The welcome line leaves once someone has clicked something or explored three things
const seen = new Set();
const hintDone = () => hint.classList.add('gone');
const box = s => document.querySelector(s).getBoundingClientRect();
function placeAll() {
  const note = box('.item-cat-note'), screen = box('.item-monitor'), board = box('.bulletin-board'), win = box('.window-panel');
  // Welcome line: centred on the monitor, in the middle of the gap above it. If there is no gap, beside the monitor instead.
  const phone = innerWidth <= 768, top = (phone ? note : board).bottom, gap = screen.top - top;
  const side = !phone && gap < 32;
  hint.classList.toggle('short', !side && gap < 90);
  hint.classList.toggle('side', side);
  hint.style.left = (side ? win.right + screen.left : screen.left + screen.right) / 2 + 'px';
  hint.style.top = scrollY + (side ? screen.top + 50 : top + (gap - hint.offsetHeight) / 2) + 'px';
  // Sound button: right below the window. If the desk is in the way, next to the window's lower corner.
  const desk = box('.cream-stripe').top, below = win.bottom + 62 < desk, sound = document.getElementById('sound');
  sound.style.left = below ? '18px' : win.right + 12 + 'px';
  sound.style.top = (below ? win.bottom + 8 : Math.min(win.bottom, desk) - 46) + 'px';
}
placeAll();
addEventListener('load', placeAll);
addEventListener('resize', placeAll);

clickables.forEach(el => {
  el.addEventListener('mouseenter', () => {
    tagHead.textContent = el.getAttribute('data-label');
    tagSub.textContent = el.getAttribute('data-sub') || '';
    // Sit just above the item, or below it when there is no room or it would cover the screen
    const r = el.getBoundingClientRect(), w = tag.offsetWidth, h = tag.offsetHeight;
    const below = r.top < h + 24 || el.classList.contains('item-keyboard');
    const x = el.classList.contains('window-panel') ? r.right + 20 : Math.min(Math.max(r.left + r.width / 2 - w / 2, 14), innerWidth - w - 14);
    const beside = el.classList.contains('window-panel');
    const y = beside ? r.top + r.height * 0.55 : Math.min(below ? r.bottom + 14 : r.top - h - 18, innerHeight - h - 12);
    tag.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
    tag.classList.add('visible');
    seen.add(el);
    if (seen.size > 2) hintDone();
  });
  el.setAttribute('role', 'button');
  el.tabIndex = 0;
  el.setAttribute('aria-label', el.getAttribute('data-label') + '. ' + (el.getAttribute('data-sub') || ''));
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
  el.addEventListener('mouseleave', () => tag.classList.remove('visible'));
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    hintDone();
    if (!el.dataset.target) return; // the window changes the weather instead, see weather.js
    tag.classList.remove('visible');
    document.querySelectorAll(`[data-target=${el.dataset.target}]`).forEach(e => e.classList.add('opened')); // no need to shine any more
    openOverlay(el.dataset.target);
  });
});

function openOverlay(target) {
  const ov = document.getElementById('overlay-' + target);
  if (!ov) return;
  opener = document.activeElement;
  ov.classList.add('active');
  ov.querySelector('.panel').scrollTop = 0;
  ov.querySelector('.close-btn').focus({ preventScroll: true });
}

let opener = null;
function closeAll() {
  overlays.forEach(o => o.classList.remove('active'));
  if (opener) { opener.focus({ preventScroll: true }); opener = null; }
}

document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', closeAll));
overlays.forEach(o => o.addEventListener('click', (e) => { if (e.target === o) closeAll(); }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });



// Cat-note is now a wall element on .scene (not inside .desk-canvas) and
// is repositioned for mobile via CSS @media. No JS relocation needed.

// ===== BULLETIN BOARD PHOTOS — modal handling =====
// Defer until DOM is fully parsed: the modal HTML element lives just before
// </body>, which is AFTER this <script> closes. Without DOMContentLoaded,
// document.getElementById('photo-modal') returns null at this point and the
// guard below bails before attaching any click handlers.
document.addEventListener('DOMContentLoaded', function() {
  const modal     = document.getElementById('photo-modal');
  const modalImg  = document.getElementById('photo-modal-img');
  const closeBtn  = document.getElementById('photo-modal-close');
  if (!modal || !modalImg || !closeBtn) return;

  const photoSrcMap = {
    art:     { src: 'assets/photos/art.webp',     alt: 'Watercolour abstract art' },
    concert: { src: 'assets/photos/concert.webp', alt: 'Concert in college days' },
    devfest: { src: 'assets/photos/devfest.webp', alt: 'Speaking at Dev Fest Bhilai 2022' },
    ncc:     { src: 'assets/photos/ncc.webp',     alt: 'NCC camp memory' }
  };

  // Fetch the photos quietly once the desk is ready, or as soon as the mouse reaches one
  const ready = {};
  const fetchPhoto = key => ready[key] ||= new Promise(done => { const i = new Image(); i.onload = i.onerror = done; i.src = photoSrcMap[key].src; });
  addEventListener('load', () => setTimeout(() => { if (innerWidth > 768) Object.keys(photoSrcMap).forEach(fetchPhoto); }, 2500));

  function openPhoto(key) {
    const photo = photoSrcMap[key];
    if (!photo) return;
    // The photo and its close button appear together, never an empty box
    modal.classList.add('loading');
    fetchPhoto(key).then(() => { modalImg.src = photo.src; modalImg.alt = photo.alt; return modalImg.decode().catch(() => {}); })
      .then(() => modal.classList.remove('loading'));
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('photo-modal-open');
    // Focus the close button for keyboard accessibility
    setTimeout(() => closeBtn.focus(), 100);
  }

  function closePhoto() {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('photo-modal-open');
    // Clear src after the fade-out completes (avoids brief flash of old img)
    setTimeout(() => {
      if (!modal.classList.contains('active')) {
        modalImg.src = '';
        modalImg.alt = '';
      }
    }, 300);
  }

  // Attach click handlers to all photo hotspots
  document.querySelectorAll('.bb-photo').forEach(el => {
    el.addEventListener('pointerenter', () => fetchPhoto(el.getAttribute('data-photo')));
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openPhoto(el.getAttribute('data-photo'));
    });
    // Keyboard activation (Enter/Space) for accessibility
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPhoto(el.getAttribute('data-photo'));
      }
    });
  });

  // Close: × button
  closeBtn.addEventListener('click', closePhoto);

  // Close: click outside the image (anywhere on the dark backdrop)
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closePhoto();
  });

  // Close: Esc key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closePhoto();
    }
  });
});
