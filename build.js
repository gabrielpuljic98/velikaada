/* ==========================================================================
   Generator stranica za sve jezike. Bez paketa — samo Node.js.

   Pokretanje:  node build.js

   Šta radi:
   1. Učita src/template.html (HTML s {{ključevima}})
   2. Za svaki jezik učita locales/<jezik>.json
   3. Zamijeni svaki {{ključ}} prijevodom i zapiše:
        en → index.html      (početna, engleski)
        hr → hr/index.html
        de → de/index.html
   Ako u nekom prijevodu fali ključ, build stane i kaže koji.

   NE UREĐUJ generirane index.html fajlove ručno — promjene idu u
   src/template.html ili locales/*.json, pa ponovo pokreni build.
   ========================================================================== */

const fs = require('fs');
const path = require('path');

// Adresa stranice — promijeni kad dobiješ svoju domenu (npr. https://velikaada.ba/)
const SITE_URL = 'https://gabrielpuljic98.github.io/velikaada/';

// Redoslijed = redoslijed u izborniku jezika. Prvi je početni (ide u root).
const LANGUAGES = ['en', 'hr', 'de'];
const DEFAULT_LANG = LANGUAGES[0];

const root = __dirname;
const template = fs.readFileSync(path.join(root, 'src/template.html'), 'utf8');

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
  LANGUAGES.map((code) => [code, JSON.parse(fs.readFileSync(path.join(root, `locales/${code}.json`), 'utf8'))])
);

// Putanja do jezika gledano iz root-a: '' za početni, 'hr/' za ostale
const dirFor = (code) => (code === DEFAULT_LANG ? '' : `${code}/`);

// Relativni link s jedne jezične stranice na drugu
function linkBetween(from, to) {
  const up = from === DEFAULT_LANG ? '' : '../';
  return up + dirFor(to) || './';
}

// <link rel="alternate" hreflang> govori Googleu koje su verzije iste stranice
const hreflang = [
  ...LANGUAGES.map((code) => `  <link rel="alternate" hreflang="${code}" href="${SITE_URL}${dirFor(code)}">`),
  `  <link rel="alternate" hreflang="x-default" href="${SITE_URL}">`,
].join('\n');

function langSwitch(current, label) {
  const items = LANGUAGES.map((code) => {
    const { short, name } = locales[code]._language;
    const isCurrent = code === current;
    return `        <li><a class="lang-switch__link" href="${linkBetween(current, code)}" hreflang="${code}" lang="${code}"`
      + ` title="${name}"${isCurrent ? ' aria-current="page"' : ''}>${short}</a></li>`;
  });
  return `      <ul class="lang-switch" aria-label="${label}">\n${items.join('\n')}\n      </ul>`;
}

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

let failed = false;

for (const code of LANGUAGES) {
  const strings = flatten(locales[code]);
  const vars = {
    ...strings,
    lang: code,
    base: code === DEFAULT_LANG ? '' : '../',
    home: './',
    hreflang,
    langSwitch: langSwitch(code, strings['a11y.langLabel']),
    menuGroups: menuGroups(locales[code].menu.groups),
  };

  const missing = new Set();
  const html = template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, key) => {
    if (!(key in vars)) { missing.add(key); return `{{${key}}}`; }
    return vars[key];
  });

  if (missing.size) {
    failed = true;
    console.error(`✗ ${code}: nedostaju prijevodi za: ${[...missing].join(', ')}`);
    continue;
  }

  const outDir = path.join(root, dirFor(code));
  fs.mkdirSync(outDir, { recursive: true });
  const banner = '<!-- GENERIRANO iz src/template.html + locales/' + code + '.json. Ne uređuj ručno — pokreni: node build.js -->\n';
  fs.writeFileSync(path.join(outDir, 'index.html'), html.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n' + banner));
  console.log(`✓ ${code} → ${path.join(dirFor(code), 'index.html')}`);
}

process.exit(failed ? 1 : 0);
