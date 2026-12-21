/* ==========================================================================
   Generator stranica za sve jezike. Bez paketa — samo Node.js.

   Pokretanje:  node build.js

   Šta radi:
   1. Za svaku stranicu iz PAGES učita src/pages/<stranica>.html
   2. Ubaci zajedničke dijelove: {{> head}}, {{> header}}, {{> footer}} iz src/partials/
   3. Za svaki jezik zamijeni {{ključeve}} prijevodima iz locales/<jezik>.json
   4. Zapiše:
        index       → index.html, hr/index.html, de/index.html
        rezervacija → rezervacija/index.html, hr/rezervacija/index.html, de/rezervacija/index.html
   Ako u nekom prijevodu fali ključ, build stane i kaže koji.

   NE UREĐUJ generirane index.html fajlove ručno — promjene idu u
   src/, locales/*.json ili config/, pa ponovo pokreni build.
   ========================================================================== */

const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

// Adresa stranice — promijeni kad dobiješ svoju domenu (npr. https://velikaada.ba/)
const SITE_URL = 'https://gabrielpuljic98.github.io/velikaada/';

// Redoslijed = redoslijed u izborniku jezika. Prvi je početni (ide u root).
const LANGUAGES = ['en', 'hr', 'de'];
const DEFAULT_LANG = LANGUAGES[0];

// Stranice: naziv fajla u src/pages/ → podfolder u kojem se objavljuje
const PAGES = {
  index: '',
  rezervacija: 'rezervacija/',
};

const root = __dirname;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// {"menu": {"heading": "Menu"}} → {"menu.heading": "Menu"}
function flatten(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(value)) continue;            // liste (npr. jelovnik) se renderiraju posebno
    if (value && typeof value === 'object') flatten(value, full, out);
    else out[full] = String(value);
  }
  return out;
}

const locales = Object.fromEntries(
  LANGUAGES.map((code) => [code, JSON.parse(read(`locales/${code}.json`))])
);

// Postavke rezervacija se ugrađuju u stranicu, pa ih JS čita bez dodatnog zahtjeva
const contact = JSON.parse(read('config/kontakt.json'));
const reservationConfig = { ...JSON.parse(read('config/rezervacije.json')), phone: contact.phone, phoneDisplay: contact.phoneDisplay };

// Društvene mreže u podnožju: prazan link se ne prikazuje
const socialLinks = [['Instagram', contact.instagram], ['Facebook', contact.facebook]]
  .filter(([, url]) => url)
  .map(([name, url]) => `      <li><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`)
  .join('\n');

// Putanja stranice gledano iz root-a, npr. 'hr/rezervacija/'
const dirFor = (lang, page) => (lang === DEFAULT_LANG ? '' : `${lang}/`) + PAGES[page];
const depth = (dir) => dir.split('/').filter(Boolean).length;

// Relativni link s jedne stranice na drugu (radi i lokalno i na GitHub Pages)
function link(from, to) {
  return '../'.repeat(depth(from)) + to || './';
}

function hreflang(page) {
  return [
    ...LANGUAGES.map((code) => `  <link rel="alternate" hreflang="${code}" href="${SITE_URL}${dirFor(code, page)}">`),
    `  <link rel="alternate" hreflang="x-default" href="${SITE_URL}${dirFor(DEFAULT_LANG, page)}">`,
  ].join('\n');
}

// Izbor jezika vodi na ISTU stranicu na drugom jeziku
function langSwitch(current, page, label) {
  const here = dirFor(current, page);
  const items = LANGUAGES.map((code) => {
    const { short, name } = locales[code]._language;
    const isCurrent = code === current;
    return `        <li><a class="lang-switch__link" href="${link(here, dirFor(code, page))}" hreflang="${code}" lang="${code}"`
      + ` title="${name}"${isCurrent ? ' aria-current="page"' : ''}>${short}</a></li>`;
  });
  return `      <ul class="lang-switch" aria-label="${label}">\n${items.join('\n')}\n      </ul>`;
}

// Verzija CSS/JS fajlova: mijenja se čim se fajl promijeni, pa browser ne koristi staru kopiju iz keša
const assetVersion = crypto.createHash('sha1')
  .update(['css/style.css', 'js/main.js', 'js/rezervacija.js'].map(read).join(''))
  .digest('hex').slice(0, 8);

const escapeHtml = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Jelovnik: grupe i jela iz locales/<jezik>.json → HTML
function menuGroups(groups) {
  return groups.map((group) => {
    const dishes = group.items.map((item) => {
      const desc = item.desc ? `<span class="dish__desc">${escapeHtml(item.desc)}</span>` : '';
      return `            <li class="dish"><span class="dish__name">${escapeHtml(item.name)}</span>${desc}</li>`;
    }).join('\n');
    return `        <div class="menu__group">
          <h3 class="menu__group-title">${escapeHtml(group.title)}</h3>
          <ul class="menu__list">
${dishes}
          </ul>
        </div>`;
  }).join('\n');
}

// Ubacuje {{> ime}} iz src/partials/ime.html
const withPartials = (html) => html.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, name) => read(`src/partials/${name}.html`).replace(/\n$/, ''));

// Varijable koje ovise o stranici
function pageVars(page, lang, strings, here, base) {
  if (page === 'index') {
    return {
      pageTitle: strings['meta.title'],
      pageDescription: strings['meta.description'],
      pageScripts: '',
      bodyClass: '',
      menuGroups: menuGroups(locales[lang].menu.groups),
    };
  }
  if (page === 'rezervacija') {
    // < u JSON-u se escapira da sadržaj ne može zatvoriti <script> tag
    const json = JSON.stringify({ ...reservationConfig, lang }).replace(/</g, '\\u003c');
    return {
      pageTitle: strings['res.metaTitle'],
      pageDescription: strings['res.metaDescription'],
      pageScripts: `  <script id="res-config" type="application/json">${json}</script>\n  <script src="${base}js/rezervacija.js?v=${assetVersion}" defer></script>`,
      bodyClass: 'page--sub',
    };
  }
  return {};
}

let failed = false;

for (const [page] of Object.entries(PAGES)) {
  const template = withPartials(read(`src/pages/${page}.html`));

  for (const lang of LANGUAGES) {
    const strings = flatten(locales[lang]);
    const here = dirFor(lang, page);
    const base = '../'.repeat(depth(here));
    const home = link(here, dirFor(lang, 'index'));

    const vars = {
      ...strings,
      lang,
      base,
      home,
      homeAnchor: page === 'index' ? '' : home,      // na početnoj "#menu", drugdje "../#menu"
      reserveLink: link(here, dirFor(lang, 'rezervacija')),
      hreflang: hreflang(page),
      assetVersion,
      phone: contact.phone,
      phoneDisplay: contact.phoneDisplay,
      email: contact.email,
      mapsUrl: contact.mapsUrl,
      mapsEmbed: `https://www.google.com/maps?q=${contact.mapsLat},${contact.mapsLng}&z=16&output=embed`,   // oznaka tačno na restoranu
      socialLinks,
      langSwitch: langSwitch(lang, page, strings['a11y.langLabel']),
      ...pageVars(page, lang, strings, here, base),
    };

    const missing = new Set();
    const html = template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, key) => {
      if (!(key in vars)) { missing.add(key); return `{{${key}}}`; }
      return vars[key];
    });

    if (missing.size) {
      failed = true;
      console.error(`✗ ${here || '/'} (${lang}): nedostaju ključevi: ${[...missing].join(', ')}`);
      continue;
    }

    const outDir = path.join(root, here);
    fs.mkdirSync(outDir, { recursive: true });
    const banner = `<!-- GENERIRANO iz src/pages/${page}.html + locales/${lang}.json. Ne uređuj ručno — pokreni: node build.js -->\n`;
    fs.writeFileSync(path.join(outDir, 'index.html'), html.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n' + banner));
    console.log(`✓ ${lang} → ${here}index.html`);
  }
}

process.exit(failed ? 1 : 0);
