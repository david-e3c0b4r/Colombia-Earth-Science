// Horizontal scrolling and navigation. No frameworks required.
const portfolio = document.querySelector('#portfolio');
const sections = [...portfolio.querySelectorAll('.chapter')];
const links = [...document.querySelectorAll('.site-header nav a')];
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const position = document.querySelector('#position');
const progress = document.querySelector('#progress-fill');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let frame = 0;
function leftOf(element) { return element.getBoundingClientRect().left - portfolio.getBoundingClientRect().left + portfolio.scrollLeft; }
function update() {
  frame = 0;
  const x = portfolio.scrollLeft + 12;
  current = sections.reduce((last, section, index) => leftOf(section) <= x ? index : last, 0);
  if (portfolio.scrollLeft >= portfolio.scrollWidth - portfolio.clientWidth - 2) current = sections.length - 1;
  links.forEach((link, index) => index === current ? link.setAttribute('aria-current','page') : link.removeAttribute('aria-current'));
  position.textContent = `${String(current + 1).padStart(2,'0')} / ${String(sections.length).padStart(2,'0')} — ${links[current].textContent}`;
  progress.style.width = `${(current + 1) / sections.length * 100}%`;
  previous.disabled = current === 0;
  next.disabled = current === sections.length - 1;
}
function scheduleUpdate() { if (!frame) frame = requestAnimationFrame(update); }
function goTo(target, writeHash = true, smooth = true) {
  if (!target) return;
  const chapter = target.closest('.chapter');
  if (!chapter) return;
  const isChapter = target === chapter;
  const y = isChapter ? 0 : target.getBoundingClientRect().top - chapter.getBoundingClientRect().top + chapter.scrollTop - 20;
  chapter.scrollTo({top: Math.max(0, y), behavior: smooth && !reduceMotion.matches ? 'smooth' : 'instant'});
  portfolio.scrollTo({left: isChapter ? leftOf(chapter) : leftOf(target) - 30, top: 0, behavior: smooth && !reduceMotion.matches ? 'smooth' : 'instant'});
  if (writeHash && location.hash !== `#${target.id}`) history.pushState(null,'',`#${target.id}`);
}
function fromHash(smooth = true) { goTo(document.getElementById(location.hash.slice(1)) || sections[0], false, smooth); }
function changeSection(direction) { goTo(sections[Math.max(0, Math.min(sections.length-1, current+direction))]); }
previous.addEventListener('click', () => changeSection(-1));
next.addEventListener('click', () => changeSection(1));
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  goTo(target);
  if (link.classList.contains('skip')) portfolio.focus({preventScroll:true});
});
portfolio.addEventListener('scroll', scheduleUpdate, {passive:true});
// Trackpads and touch retain their native sideways movement. Turn a vertical mouse
// wheel into horizontal movement on desktop, unless the user needs vertical access.
portfolio.addEventListener('wheel', event => {
  if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  const chapter = event.target.closest('.chapter');
  if (chapter && chapter.scrollHeight > chapter.clientHeight + 2) {
    const canScrollDown = chapter.scrollTop < chapter.scrollHeight - chapter.clientHeight - 2;
    if ((event.deltaY > 0 && canScrollDown) || (event.deltaY < 0 && chapter.scrollTop > 2)) return;
  }
  const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? portfolio.clientWidth : 1;
  event.preventDefault();
  portfolio.scrollTo({left: portfolio.scrollLeft + event.deltaY * multiplier, behavior:'instant'});
}, {passive:false});
portfolio.addEventListener('keydown', event => {
  if (event.target !== portfolio || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    portfolio.scrollBy({left: (event.key === 'ArrowRight' ? 1 : -1) * portfolio.clientWidth * .75, behavior: reduceMotion.matches ? 'instant':'smooth'});
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault(); goTo(sections[event.key === 'Home' ? 0 : sections.length - 1]);
  }
});
window.addEventListener('popstate', () => fromHash());
window.addEventListener('resize', scheduleUpdate);
// An image source link remains available even if the external image cannot load.
document.querySelectorAll('.media img').forEach(img => {
  const fallback = img.parentElement.querySelector('.image-fallback');
  if (!fallback) return;
  const fail = () => { img.hidden = true; fallback.hidden = false; };
  img.addEventListener('error', fail);
  if (img.complete && img.naturalWidth === 0) fail();
});
fromHash(false);
update();
