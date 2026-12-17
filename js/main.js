/* ==========================================================================
   Velika ada — interakcije
   Bez biblioteka. Sve animacije na skrol rade po istom principu:
   1) izmjeri gdje je element u odnosu na ekran (getBoundingClientRect)
   2) pretvori to u broj od 0 do 1 ("progress")
   3) upiši taj broj u CSS varijablu, a CSS odradi ostatak
   ========================================================================== */

const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);

// Animiramo veliku priču samo na širim ekranima i ako korisnik nije tražio manje pokreta
const pinnedQuery = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Zaglavlje i mobilni meni ---------- */
const header = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const toggle = document.querySelector('.site-header__toggle');
const nav = document.querySelector('.site-nav');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  // Tekst dolazi iz HTML-a (data-label-*) da bude na jeziku stranice
  toggle.querySelector('.visually-hidden').textContent = open ? toggle.dataset.labelClose : toggle.dataset.labelOpen;
  nav.classList.toggle('is-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
}

toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false); });

/* ---------- Priča: voda koja raste ---------- */
// Na podstranicama (npr. rezervacija) nema priče ni heroja — sve ispod to provjerava
const story = document.querySelector('.story');
const track = story?.querySelector('.story__track');
const chapters = story ? [...story.querySelectorAll('.chapter')] : [];
const figures = chapters.map((c) => c.querySelector('.chapter__figure'));
const gauge = story?.querySelector('.gauge');
const gaugeLabels = story ? [...story.querySelectorAll('.gauge__labels li')] : [];

story?.style.setProperty('--chapters', chapters.length);

function setActive(index) {
  chapters.forEach((c, i) => c.classList.toggle('is-active', i === index));
  gaugeLabels.forEach((l, i) => l.classList.toggle('is-active', i === index));
}

// Desktop: sekcija je "zakačena", a slike se smjenjuju kako skrolaš kroz track
function updatePinned() {
  const rect = track.getBoundingClientRect();
  const scrollable = rect.height - window.innerHeight;
  const progress = clamp(-rect.top / scrollable);

  // pos ide od 0 do (broj poglavlja - 1); cijeli dio = trenutno poglavlje
  const pos = progress * (chapters.length - 1);
  let active = 0;

  figures.forEach((fig, i) => {
    // Prva slika je uvijek puna. Ostale nadolaze u svom dijelu skrola,
    // uz malu pauzu na početku i kraju da se poglavlje stigne pročitati.
    const fill = i === 0 ? 1 : clamp((pos - (i - 1) - 0.2) / 0.6);
    fig.style.setProperty('--fill', fill.toFixed(4));
    if (fill > 0.5) active = i;
  });

  setActive(active);
  gauge.style.setProperty('--level', progress.toFixed(4));
}

// Mobitel: svaka slika nadolazi kad uđe u ekran
function updateStacked() {
  const vh = window.innerHeight;
  figures.forEach((fig) => {
    const top = fig.getBoundingClientRect().top;
    // 0 kad vrh slike dotakne dno ekrana, 1 kad dođe do 35% visine ekrana
    const fill = clamp((vh - top) / (vh * 0.65));
    fig.style.setProperty('--fill', fill.toFixed(4));
  });
}

/* ---------- Hero paralaksa ---------- */
const heroImg = document.querySelector('.hero__img');

function updateHero() {
  if (!hero) return;   // podstranica: zaglavlje je stalno puno (CSS .page--sub)
  const y = window.scrollY;
  header.classList.toggle('is-solid', y > hero.offsetHeight - 80);
  if (!reducedMotion.matches && y < hero.offsetHeight) {
    heroImg.style.transform = `translate3d(0, ${y * 0.25}px, 0)`;
  }
}

/* ---------- Jedna petlja za sve skrol efekte ---------- */
// requestAnimationFrame osigurava da računamo najviše jednom po frejmu, a ne na svaki scroll event
let ticking = false;

function update() {
  updateHero();
  if (!story) { ticking = false; return; }
  if (pinnedQuery.matches) updatePinned();
  else if (!reducedMotion.matches) updateStacked();
  ticking = false;
}

function requestUpdate() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(update);
  }
}

function applyMode() {
  if (!story) return;
  const pinned = pinnedQuery.matches;
  story.classList.toggle('story--pinned', pinned);
  if (!pinned) {
    chapters.forEach((c) => c.classList.remove('is-active'));
    // Bez animacije: sve slike odmah vidljive
    if (reducedMotion.matches) figures.forEach((f) => f.style.setProperty('--fill', 1));
  }
  requestUpdate();
}

pinnedQuery.addEventListener('change', applyMode);
window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', requestUpdate);
applyMode();

/* ---------- Galerija ---------- */
const strip = document.querySelector('.gallery__strip');

document.querySelectorAll('[data-gallery]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = strip.querySelector('.gallery__item');
    const step = item.getBoundingClientRect().width + 16;
    strip.scrollBy({
      left: btn.dataset.gallery === 'next' ? step : -step,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  });
});

/* ---------- Izbor jezika: ostani na istoj sekciji ---------- */
// Ako si na #menu i promijeniš jezik, nova stranica se otvori isto na #menu
document.querySelectorAll('.lang-switch__link').forEach((link) => {
  link.addEventListener('click', () => {
    if (location.hash) link.hash = location.hash;
  });
});

/* ---------- Godina u podnožju ---------- */
document.querySelector('[data-year]').textContent = new Date().getFullYear();
