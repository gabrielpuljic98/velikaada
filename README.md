# Velika ada — web stranica restorana

Statična stranica (HTML, CSS, JavaScript) bez biblioteka i bez build koraka.

## Pokretanje

Pokreni lokalni server (npr. **Live Server** u VS Code-u, ili `npx serve .`) i otvori `http://localhost:…/`.
Direktno otvaranje fajla (`file://`) radi za početnu, ali linkovi na `hr/` i `de/` neće otvoriti stranicu.

## Jezici

| Jezik | Adresa | Prijevodi |
|---|---|---|
| English (početna) | `/` | `locales/en.json` |
| Hrvatski | `/hr/` | `locales/hr.json` |
| Deutsch | `/de/` | `locales/de.json` |

**Važno:** `index.html`, `hr/index.html` i `de/index.html` se **generiraju**. Ne uređuj ih ručno.

1. Struktura i HTML → `src/template.html` (tekst piše kao `{{menu.heading}}`)
2. Tekst → `locales/*.json`
3. Pokreni `node build.js` (treba samo Node.js, bez `npm install`)
4. Commitaj i generirane fajlove, jer ih GitHub Pages servira takve kakvi jesu

Ako u nekom jeziku fali prijevod, build stane i ispiše koji ključ fali.

**Novi jezik:** napravi `locales/it.json` (kopija `en.json`), prevedi, dodaj `'it'` u `LANGUAGES` u `build.js`.

Svaki jezik ima svoju adresu (a ne zamjenu teksta JavaScriptom) jer tako Google indeksira svaku verziju posebno. `hreflang` oznake u `<head>` mu govore da su to iste stranice na različitim jezicima. Kad dobiješ domenu, promijeni `SITE_URL` u `build.js`.

## Struktura

```
src/template.html   HTML šablon (ovdje se mijenja struktura)
locales/*.json      prijevodi (en, hr, de)
build.js            generira index.html, hr/index.html, de/index.html
css/style.css       stilovi (tokeni boja i fontova su na vrhu fajla)
js/main.js          meni, scroll animacija priče, paralaksa, galerija
assets/images/      slike (trenutno placeholderi .svg)
```

## Paleta (iz logotipa)

| Ime | Hex | Gdje se koristi |
|---|---|---|
| Šumska zelena | `#1C4837` | boja logotipa, tekst, tamne sekcije, dugmad |
| Meka zelena | `#2F4F3E` | kontakt sekcija, hover |
| Krem | `#FEFDF8` | pozadina logotipa i stranice |
| Lan | `#F6F1E7` | krem logo i tekst na zelenom |
| Trska | `#C9B98F` | vodostaj, oznake, svijetlo dugme |
| Hrđa | `#8A4B2A` | cijene, fokus |

## Logo

| Fajl | Za šta |
|---|---|
| `assets/logo/logo-green.svg` | puni logo, zeleni, za svijetlu pozadinu (štampa, dokumenti) |
| `assets/logo/logo-cream.svg` | puni logo, krem, za tamnu pozadinu i fotografije (hero, podnožje) |
| `assets/logo/wordmark.svg` | samo natpis "VELIKA ADA" za zaglavlje; koristi se kao CSS maska pa poprima boju teksta |
| `favicon.svg` | ikonica u tabu browsera (samo drvo na zelenoj pločici, deblje linije) |

Svi su napravljeni iz transparentne verzije originalnog logotipa.

Fontovi: **Playfair Display** (naslovi) i **Lato** (tekst, debljine 400 i 700), s Google Fonts.

## Kako radi scroll priča

1. `.story__track` je visok `broj poglavlja × 100vh`, a `.story__stage` je `position: sticky`, pa ostaje na ekranu dok skrolaš.
2. `updatePinned()` u `main.js` računa napredak kroz track (0 → 1).
3. Svaka slika dobija CSS varijablu `--fill` (0 → 1). CSS je pretvara u `clip-path: inset(...)`, pa slika "nadolazi kao voda" odozdo.
4. Vodostaj lijevo dobija `--level` i puni se kako napreduješ.

Na mobitelu i kad korisnik u sistemu uključi smanjene animacije (*reduce motion*), poglavlja idu jedno ispod drugog. Na mobitelu se svaka slika otkriva kad uđe u ekran.

**Dodavanje poglavlja:** kopiraj jedan `<li class="chapter">` u `index.html` i dodaj oznaku u `.gauge__labels`. JS sam prepozna broj poglavlja.

## Jelovnik

Jela su u `locales/*.json` pod `"menu" → "groups"`: svaka grupa ima `title` i listu `items` s `name` i opcionalnim `desc`. Cijene se namjerno ne prikazuju. Novo jelo dodaj u sva tri jezika, pa pokreni `node build.js`.

## Fotografije

Fotografije su u `assets/images/` kao WebP, svaka u dvije veličine (browser sam bira manju za mobitel):

| Fajl | Gdje |
|---|---|
| `hero-terasa-1200/2400.webp` | hero na desktopu i vodoravnim ekranima |
| `galerija-jutro-800/1080.webp` | hero na mobitelu (uspravan ekran) + galerija |
| `galerija-jutro-800/1080.webp` (s Instagrama, manja rezolucija), `galerija-vrt/odozgo/livada/paviljon/zgrada/buna-zimi-800/1600.webp` | galerija (opis ispod svake slike je u `locales/*.json` pod `gallery.caption`) |
| `prica-1-rusevina-1600.webp`, `prica-2-povratak-1600.webp` | priča, poglavlja 1–2 (stare fotografije, okrenute) |
| `galerija-zgrada-1600.webp`, `galerija-odozgo-1600.webp` | priča, poglavlja 3–4 (iste kao u galeriji) |

Nova fotografija: pošalji original u punoj rezoluciji. Pretvaranje u WebP, smanjivanje i brisanje EXIF podataka (model kamere, GPS) radi se prije ubacivanja. Alt tekst (opis za Google i čitače ekrana) ide u `locales/*.json` pod `gallery.alt`.

## Šta još treba (placeholderi)

- [ ] Priča: potvrditi 2014. i dopisati godinu otvaranja (tekst napisan prema članku Hercegovka.net, 12.10.2022.)
- [ ] Fotografije hrane za jelovnik/galeriju
- [ ] Adresa (ulica i broj), telefon; provjeriti radno vrijeme 09–23
- [ ] Google Maps embed u `.contact__map`
- [ ] Linkovi na Instagram / Facebook
- [ ] Favicon i slika za dijeljenje (Open Graph)

## Objava (GitHub Pages)

Settings → Pages → Source: **Deploy from a branch** → `main` / `root` → Save.
Stranica će biti na `https://gabrielpuljic98.github.io/velikaada/`.
