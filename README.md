# Velika ada — web stranica restorana

Statična stranica (HTML, CSS, JavaScript) bez biblioteka i bez build koraka.

## Pokretanje

Otvori `index.html` u browseru. Bolje je pokrenuti lokalni server, npr. **Live Server** ekstenzijom u VS Code-u, ili:

```bash
npx serve .
```

## Struktura

```
index.html          sve sekcije stranice
css/style.css       stilovi (tokeni boja i fontova su na vrhu fajla)
js/main.js          meni, scroll animacija priče, paralaksa, galerija
assets/images/      slike (trenutno placeholderi .svg)
```

## Paleta

| Ime | Hex | Gdje se koristi |
|---|---|---|
| Korito rijeke | `#23291F` | tamne sekcije, tekst |
| Mahovina | `#4F5D3A` | dugmad, kontakt sekcija |
| Mulj | `#7C8C7A` | sporedni tekst na tamnom |
| Trska | `#C9B98F` | linije, vodostaj, oznake |
| Krečnjak | `#E6E1D3` | glavna pozadina |
| Hrđa | `#8A4B2A` | cijene, fokus |

Fontovi: **Young Serif** (naslovi) i **Hanken Grotesk** (tekst), s Google Fonts.

## Kako radi scroll priča

1. `.story__track` je visok `broj poglavlja × 100vh`, a `.story__stage` je `position: sticky`, pa ostaje na ekranu dok skrolaš.
2. `updatePinned()` u `main.js` računa napredak kroz track (0 → 1).
3. Svaka slika dobija CSS varijablu `--fill` (0 → 1). CSS je pretvara u `clip-path: inset(...)`, pa slika "nadolazi kao voda" odozdo.
4. Vodostaj lijevo dobija `--level` i puni se kako napreduješ.

Na mobitelu i kad korisnik u sistemu uključi smanjene animacije (*reduce motion*), poglavlja idu jedno ispod drugog. Na mobitelu se svaka slika otkriva kad uđe u ekran.

**Dodavanje poglavlja:** kopiraj jedan `<li class="chapter">` u `index.html` i dodaj oznaku u `.gauge__labels`. JS sam prepozna broj poglavlja.

## Zamjena slika

Svako mjesto za sliku u `index.html` ima komentar `<!-- ZAMIJENI: ... -->`.

| Fajl | Za šta | Preporuka |
|---|---|---|
| `hero.jpg` | glavna fotografija (restoran + voda) | vodoravna, min. 2000 px širine |
| `prica-1.jpg` … `prica-4.jpg` | poglavlja priče | uspravne 4:5, ~1200×1500 |
| `galerija-1.jpg` … | galerija | mješavina uspravnih i vodoravnih |

Prije uploada slike kompresuj (npr. [squoosh.app](https://squoosh.app), format WebP ili JPG ~80%). Ukupno bi trebalo ostati ispod ~300 KB po slici.

## Šta još treba (placeholderi)

- [ ] Tekst priče i godine za svako poglavlje
- [ ] Fotografije
- [ ] Jelovnik: jela i cijene
- [ ] Adresa, radno vrijeme, telefon
- [ ] Google Maps embed u `.contact__map`
- [ ] Linkovi na Instagram / Facebook
- [ ] Favicon i slika za dijeljenje (Open Graph)

## Objava (GitHub Pages)

Settings → Pages → Source: **Deploy from a branch** → `main` / `root` → Save.
Stranica će biti na `https://gabrielpuljic98.github.io/velikaada/`.
