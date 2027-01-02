// The resume is a picture Google Drive makes of Resume.pdf, so a new version there shows up here by itself.
// If Drive cannot be reached, the written summary stays in its place.
(() => {
const img = document.getElementById('resume-img'), sheet = document.querySelector('.resume-sheet'), backup = document.getElementById('resume-backup');
const sources = [id => `https://lh3.googleusercontent.com/d/${id}=w1800`, id => `https://drive.google.com/thumbnail?id=${id}&sz=w1800`];
let i = -1;
const tryNext = () => { if (++i < sources.length) img.src = sources[i](img.dataset.drive); };
img.addEventListener('load', () => { sheet.hidden = false; backup.hidden = true; });
img.addEventListener('error', tryNext);
// Fetched quietly after the desk is ready, or right away when someone reaches for it
const start = () => { if (i < 0) tryNext(); };
addEventListener('load', () => setTimeout(start, 2000));
document.querySelector('.item-resume').addEventListener('pointerenter', start);
document.querySelector('.item-resume').addEventListener('click', start);
document.getElementById('open-resume').addEventListener('click', () => { start(); closeAll(); openOverlay('resume'); });
})();
