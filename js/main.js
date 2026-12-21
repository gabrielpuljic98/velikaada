/* ==========================================================================
   Velika ada — interakcije
   Bez biblioteka. Sve animacije na skrol rade po istom principu:
   1) izmjeri gdje je element u odnosu na ekran (getBoundingClientRect)
   2) pretvori to u broj od 0 do 1 ("progress")
   3) upiši taj broj u CSS varijablu, a CSS odradi ostatak
   ========================================================================== */

const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);

// Priča je "zakačena" na svim ekranima (raspored za mobitel je u CSS-u),
// osim ako je korisnik u sistemu tražio manje pokreta
const pinnedQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');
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

/* ---------- Hero paralaksa ---------- */
const heroImg = document.querySelector('.hero__img');

// Zaglavlje se prilagođava sekciji ispod sebe (data-header u HTML-u):
// preko svijetlih sekcija je zeleno, preko tamnih svijetlo, preko heroja prozirno.
const headerZones = [...document.querySelectorAll('[data-header]')];

function updateHeaderTheme() {
  const line = header.offsetHeight / 2;               // sredina zaglavlja
  let theme = 'cream';
  for (const zone of headerZones) {
    const r = zone.getBoundingClientRect();
    if (r.top <= line && r.bottom > line) theme = zone.dataset.header;
  }
  header.classList.toggle('is-green', theme === 'green');
}

function updateHero() {
  if (!hero) return;   // podstranica: zaglavlje je stalno puno (CSS .page--sub)
  const y = window.scrollY;
  header.classList.toggle('is-solid', y > hero.offsetHeight - 80);
  header.classList.toggle('is-scrolled', y > 24);   // preko heroja: poluprozirna pozadina čim se krene skrolati
  updateHeaderTheme();
  if (!reducedMotion.matches && y < hero.offsetHeight) {
    heroImg.style.transform = `translate3d(0, ${y * 0.25}px, 0) scale(1.04)`;   // scale: vidi .hero__img u CSS-u
  }
}

/* ---------- Jedna petlja za sve skrol efekte ---------- */
// requestAnimationFrame osigurava da računamo najviše jednom po frejmu, a ne na svaki scroll event
let ticking = false;

function update() {
  updateHero();
  if (!story) { ticking = false; return; }
  if (pinnedQuery.matches) updatePinned();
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
    // Bez animacije: poglavlja jedno ispod drugog, sve slike odmah vidljive
    figures.forEach((f) => f.style.setProperty('--fill', 1));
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

/* ---------- Linkovi na sekcije bez #oznake u adresi ---------- */
// Da klik na "Naša priča" ne ostavi #story u adresi: inače bi browser pri
// sljedećem otvaranju stranice odmah skočio na tu sekciju umjesto na vrh.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains('skip-link') || a.getAttribute('href') === '#') return;
  const target = document.getElementById(a.getAttribute('href').slice(1));
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
});

// Kad stranica dođe s #oznakom (npr. iz rezervacija na "Jelovnik"), browser skoči
// na sekciju; nakon toga oznaku brišemo, da ponovno otvaranje krene od vrha.
window.addEventListener('load', () => {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
});

/* ---------- Izbor jezika: ostani na istoj sekciji ---------- */
// Nova stranica se otvori na sekciji koju trenutno gledaš (npr. jelovnik)
const sections = [...document.querySelectorAll('main section[id]')];

function currentSectionId() {
  let id = '';
  for (const section of sections) {
    if (section.getBoundingClientRect().top < window.innerHeight * 0.4) id = section.id;
  }
  return id;
}

document.querySelectorAll('.lang-switch__link').forEach((link) => {
  link.addEventListener('click', () => {
    const id = currentSectionId();
    link.hash = id ? `#${id}` : '';
  });
});

/* ---------- Godina u podnožju ---------- */
document.querySelector('[data-year]').textContent = new Date().getFullYear();
