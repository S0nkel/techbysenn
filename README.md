# TechBySenn

**Artikels schrijven, inplannen, reservekopie, problemen: zie [HANDLEIDING.md](HANDLEIDING.md).**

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

Open `http://localhost:4321`. Je ziet wat gepubliceerd is in het paneel. Na een wijziging in het paneel start je dit opnieuw. Alleen zoeken werkt hier niet. Dat werkt pas in de gebouwde versie:

```bash
npm run build
```

```bash
npm run preview
```

## Artikels en teksten aanpassen

Dat doe je in je beheerpaneel: https://techbysenn.sanity.studio. Als je daar iets publiceert of offline haalt, seint Sanity GitHub en wordt de website opnieuw gebouwd. Een ingepland artikel verschijnt kort na het gekozen uur. Zelf starten kan op GitHub: **Actions > Publish website > Run workflow**.

Klopt er iets niet, dan stopt GitHub en blijft de vorige versie staan. Je krijgt dan een melding bij **Issues** op GitHub, en een mail.

## De site online zetten

### GitHub Pages (zo staat het nu klaar)

1. Gratis GitHub Pages werkt alleen met een **openbare** repository. Iedereen kan de bestanden dan lezen. Je concepten staan in Sanity en zijn niet openbaar.
2. Ga op GitHub naar **Settings > Pages** en kies bij **Source** voor **GitHub Actions**.
3. Ga naar **Actions > Publish website** en klik op **Run workflow**.

Een ingepland artikel wordt door `wait.yml` op tijd online gezet. Daarnaast bouwt GitHub de site geregeld opnieuw, zodat voorbije events verdwijnen; dat kan uren schelen. GitHub pauzeert dat na 60 dagen zonder wijzigingen in de code; de workflow zet zichzelf daarom telkens weer aan.

**Eigen domeinnaam:** vul die in bij **Settings > Pages > Custom domain**, volg de stappen van GitHub en start de workflow opnieuw. In de code hoeft niets te veranderen.

### Cloudflare Pages of Vercel

Dit werkt ook met een privérepository. Kies je repository, met als opdracht `npm run build` en als map `dist`. Stel de variabele `SITE_URL` in op je adres, bijvoorbeeld `https://jouwdomein.com`. Op Vercel moet je ook `cleanUrls` aanzetten in een bestand `vercel.json`. Het gratis plan van Vercel is alleen voor niet-commercieel gebruik.

Pas dan ook de privacypagina in het paneel aan, want daar staat GitHub als host. Automatisch bijwerken en inplannen moet je bij die dienst apart instellen.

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

`npm run test:drafts` test ook je concepten. Daarvoor heb je een leessleutel nodig: zie `.env.example`.
