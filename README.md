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

1. Struktura i HTML → `src/pages/*.html` i `src/partials/*.html` (tekst piše kao `{{menu.heading}}`)
2. Tekst → `locales/*.json`
3. Pokreni `node build.js` (treba samo Node.js, bez `npm install`)
4. Commitaj i generirane fajlove, jer ih GitHub Pages servira takve kakvi jesu

Ako u nekom jeziku fali prijevod, build stane i ispiše koji ključ fali.

**Novi jezik:** napravi `locales/it.json` (kopija `en.json`), prevedi, dodaj `'it'` u `LANGUAGES` u `build.js`.

Svaki jezik ima svoju adresu (a ne zamjenu teksta JavaScriptom) jer tako Google indeksira svaku verziju posebno. `hreflang` oznake u `<head>` mu govore da su to iste stranice na različitim jezicima. Kad dobiješ domenu, promijeni `SITE_URL` u `build.js`.

## Struktura

```
src/pages/          stranice: index.html (početna), rezervacija.html
src/partials/       zajednički dijelovi: head, header, footer
locales/*.json      prijevodi (en, hr, de)
config/rezervacije.json  postavke rezervacija
build.js            generira sve stranice na sva tri jezika
js/rezervacija.js   kalendar, termini i slanje rezervacija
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

Na mobitelu radi isto, samo je slika iznad teksta i nema vodostaja. Kad korisnik u sistemu uključi smanjene animacije (*reduce motion*), poglavlja idu jedno ispod drugog, bez animacije.

**Dodavanje poglavlja:** kopiraj jedan `<li class="chapter">` u `index.html` i dodaj oznaku u `.gauge__labels`. JS sam prepozna broj poglavlja.

## Rezervacije

Stranica: `/rezervacija/` (i `/hr/rezervacija/`, `/de/rezervacija/`). Sva dugmad "Rezervirajte stol" vode na nju.

Gost bira **datum → broj osoba → vrijeme → podatke**. Zahtjev stiže restoranu na email, a restoran ga potvrđuje telefonom ili emailom. Stranica ne zna koliko je stolova zauzeto. To dolazi u fazi 2 (vidi dolje).

### Postavke (`config/rezervacije.json`)

| Postavka | Značenje |
|---|---|
| `email.accessKey` | ključ s [web3forms.com](https://web3forms.com) (besplatno). **Dok je prazan, obrazac ne šalje ništa, nego gosta upućuje na telefon.** |
| `phone`, `phoneDisplay` | broj za poziv (format `+387…`) i kako se prikazuje |
| `timeZone` | vremenska zona restorana; "danas" i "sada" računaju se po njoj, ne po vremenu gosta |
| `slotMinutes` | razmak između termina (30 = 12:00, 12:30, …) |
| `minNoticeHours` | koliko sati unaprijed najranije (2 = u 15:00 prvi termin je 17:00) |
| `maxDaysAhead` | koliko dana unaprijed se može rezervirati |
| `maxPartySize` | najveća grupa online; veće grupe dobiju poruku da nazovu |
| `lastSeatingMinutesBeforeClose` | zadnji termin prije zatvaranja (90 = zatvaranje u 23:00 → zadnji termin 21:30) |
| `openingHours` | radno vrijeme po danu (`mon`…`sun`); dan postavi na `null` ako je zatvoreno. Zatvaranje iza ponoći (npr. `"close": "01:00"`) radi |
| `closedDates` | pojedinačni zatvoreni dani, npr. `["2027-01-01", "2027-04-05"]` |
| `closedRanges` | zatvoreni periodi, npr. `[{ "from": "2027-01-10", "to": "2027-02-28" }]` |

Nakon izmjene: `node build.js`.

### Uključivanje emaila (prije objave)

1. Na [web3forms.com](https://web3forms.com) upiši email restorana i dobiješ **Access Key** (besplatno do 250 poruka mjesečno).
2. Upiši ga u `config/rezervacije.json` → `email.accessKey` i pokreni `node build.js`.
3. Pošalji probnu rezervaciju.

Ključ je javan po dizajnu (vidi se u kodu stranice). Može samo slati poruke na tvoj email, ništa drugo. Zaštita od spama: skriveno polje `botcheck`.

Email je uvijek na hrvatskom, bez obzira na jezik gosta, i sadrži polje **"Podaci (JSON)"**: cijelu rezervaciju u strojno čitljivom obliku (`id`, `date`, `time`, `guests`, `name`, `phone`, `email`, `note`, `lang`, `createdAt`).

### Faza 2: NovaKasa

Isti JSON objekt se umjesto (ili uz) emaila sprema u bazu (npr. Supabase), a NovaKasa čita rezervacije iz nje. Na stranici se mijenja samo funkcija za slanje u `js/rezervacija.js`, a kalendar i postavke ostaju isti. Kad je baza tu, mogu se dodati i kapacitet (broj slobodnih stolova po terminu) i automatska potvrda.

## Jelovnik

Jela su u `locales/*.json` pod `"menu" → "groups"`: svaka grupa ima `title` i listu `items` s `name` i opcionalnim `desc`. Cijene se namjerno ne prikazuju. Novo jelo dodaj u sva tri jezika, pa pokreni `node build.js`.

## Fotografije

Fotografije su u `assets/images/` kao WebP, svaka u dvije veličine (browser sam bira manju za mobitel):

| Fajl | Gdje |
|---|---|
| `hero-terasa-1200/2400.webp` | hero na desktopu i vodoravnim ekranima |
| `galerija-jutro-800/1080.webp` | hero na mobitelu (uspravan ekran) + galerija |
| `galerija-jutro-800/1080.webp` (s Instagrama, manja rezolucija), `galerija-vrt/odozgo/livada/paviljon/zgrada/buna-zimi-800/1600.webp` | galerija (opis za Google i čitače ekrana je u `locales/*.json` pod `gallery.alt`) |
| `prica-1-rusevina-1600.webp`, `prica-2-povratak-1600.webp` | priča, poglavlja 1–2 (stare fotografije, okrenute) |
| `galerija-zgrada-1600.webp`, `galerija-odozgo-1600.webp` | priča, poglavlja 3–4 (iste kao u galeriji) |

Nova fotografija: pošalji original u punoj rezoluciji. Pretvaranje u WebP, smanjivanje i brisanje EXIF podataka (model kamere, GPS) radi se prije ubacivanja. Alt tekst (opis za Google i čitače ekrana) ide u `locales/*.json` pod `gallery.alt`.

## Šta još treba (placeholderi)

- [ ] Priča: potvrditi 2014. (tekst prema članku Hercegovka.net, 12.10.2022., ispravljeno prema vlasniku: obitelj Puljić-Vlahić, otvaranje 1. 5. 2016.)
- [ ] Fotografije hrane za jelovnik/galeriju
- [ ] Telefon (kontakt + `config/rezervacije.json`); potvrditi adresu "Blagaj 5" i radno vrijeme 09–23
- [ ] Rezervacije: Web3Forms ključ u `config/rezervacije.json`, probna rezervacija
- [ ] Google Maps embed u `.contact__map`
- [ ] Linkovi na Instagram / Facebook
- [ ] Favicon i slika za dijeljenje (Open Graph)

## Objava (GitHub Pages)

Settings → Pages → Source: **Deploy from a branch** → `main` / `root` → Save.
Stranica će biti na `https://gabrielpuljic98.github.io/velikaada/`.
