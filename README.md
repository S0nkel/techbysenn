# TechBySenn

De website bij [@techbysenn](https://www.tiktok.com/@techbysenn).

## De site op je eigen computer bekijken

Installeer eerst [Node.js](https://nodejs.org) (versie 22.23.4 of nieuwer). Open daarna een terminal in deze map.

De eerste keer:

```bash
npm install
```

Daarna telkens:

```bash
npm run dev
```

Open `http://localhost:4321`. Hier zie je ook concepten, met het label "Draft". Alleen zoeken werkt hier niet. Dat werkt pas in de gebouwde versie:

```bash
npm run build
```

```bash
npm run preview
```

## Een artikel toevoegen

**Met Claude Code (het makkelijkst).** Zet je slides in een map onder `input/slides/` en typ:

```
/new-article https://link-naar-de-bron input/slides/naam-van-de-map
```

Je krijgt een concept en een lijstje van wat je moet nakijken.

**Zelf.** Kopieer een map in `src/content/news/`. De naam van de map wordt de link: `ios-27-3-1` wordt `/news/ios-27-3-1`. Verander die naam niet meer na publicatie. Pas daarna `index.md` aan en zet de afbeeldingen in dezelfde map:

```yaml
cover: ./cover.png
coverAlt: An iPhone showing the update screen
imageCredits: "Image: Apple"
slides:
  - src: ./slide-1.jpg
    alt: "Update your iPhone now"
```

Een PNG met transparante achtergrond verschijnt als los toestel. Alle velden staan uitgelegd in `CLAUDE.md`.

## Een artikel publiceren

1. Lees het artikel na en haal elke `[CHECK]` weg.
2. Verander `draft: true` in `draft: false`.
3. Bewaar de wijziging op GitHub (commit naar `main`). Of vraag het aan Claude Code: "Publiceer dit artikel".

Na een paar minuten staat het online. Klopt er iets niet, dan stopt GitHub en blijft de vorige versie staan. De melding vind je op het tabblad **Actions**.

## De kalender aanpassen

Alles staat in `src/data/events.json`. `until` is de laatste dag waarop iets zichtbaar is. Gebruik `confirmed` alleen als Apple de datum zelf bekendmaakte.

## De site online zetten

### GitHub Pages (zo staat het nu klaar)

1. Gratis GitHub Pages werkt alleen met een **openbare** repository. Iedereen kan de bestanden dan lezen, ook concepten.
2. Ga op GitHub naar **Settings > Pages** en kies bij **Source** voor **GitHub Actions**.
3. Ga naar **Actions > Publish website** en klik op **Run workflow**.

De site wordt elke nacht opnieuw gebouwd, zodat voorbije events verdwijnen. Na 60 dagen zonder wijzigingen kan GitHub dat pauzeren. Je zet het weer aan op het tabblad **Actions**.

**Eigen domeinnaam:** vul die in bij **Settings > Pages > Custom domain**, volg de stappen van GitHub en start de workflow opnieuw. In de code hoeft niets te veranderen.

### Cloudflare Pages of Vercel

Dit werkt ook met een privérepository. Kies je repository, met als opdracht `npm run build` en als map `dist`. Stel de variabele `SITE_URL` in op je adres, bijvoorbeeld `https://jouwdomein.com`. Op Vercel moet je ook `cleanUrls` aanzetten in een bestand `vercel.json`. Het gratis plan van Vercel is alleen voor niet-commercieel gebruik.

Pas dan ook `src/pages/privacy.astro` aan, want daar staat GitHub als host. De nachtelijke bouw moet je bij die dienst apart instellen.

## Testen

De eerste keer:

```bash
npx playwright install chromium
```

Bouw eerst de site en start dan de tests:

```bash
npm run build
```

```bash
npm test
```

`npm run test:drafts` test ook je concepten.
