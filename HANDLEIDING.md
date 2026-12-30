# Handleiding TechBySenn

- **Je paneel:** https://techbysenn.sanity.studio
- **Je website:** https://s0nkel.github.io/techbysenn/

Alles wat je typt, wordt vanzelf bewaard als concept. Bezoekers zien het pas als jij op **Publiceren** klikt.

## Een artikel schrijven

1. Ga naar **Artikels > Concepten** en klik op **Nieuw artikel**.
2. **Schrijven:** vul de titel, de korte inleiding, het coverbeeld en de tekst in. Met het plusje in de tekst voeg je een foto, galerij, video, citaat, Quick summary, stappenplan of tip toe.
3. **Instellingen:** maak de link, kies type, categorie en kleur, en voeg minstens één bron toe.
4. Bekijk het tabblad **Voorbeeld**, op telefoon- en computerbreedte.
5. Klik op **Publiceren**. Ontbreekt er iets, dan zegt het paneel wat. Na 1 à 3 minuten staat het online.

Liever niet zelf beginnen? Typ in Claude Code `/new-article`, met de link naar een bron en je slides. Claude zet een voorstel bij je concepten. Lees het na en publiceer het zelf. Waar `[CHECK]` staat, is Claude niet zeker.

## Foto's toevoegen

- **Slides:** sleep ze allemaal tegelijk naar het tabblad **Slides**, of kies ze op je telefoon uit je foto's. Versleep ze om de volgorde te veranderen.
- Beschrijf bij elke foto wat erop staat, voor wie de foto niet kan zien. Zet ook van wie ze is.
- Een PNG zonder achtergrond verschijnt als een los toestel.

## Inplannen

Kies bij **Instellingen** een **publicatiedatum en -uur** (Belgische tijd) en klik op **Inplannen**. Het staat dan bij **Ingepland** en verschijnt kort na dat uur.

Goed om te weten: een ingepland artikel is al gepubliceerd in Sanity. Je website toont het nog niet, maar iemand met technische kennis kan het daar vinden. Moet iets echt geheim blijven, laat het dan een concept en publiceer het zelf op het juiste moment.

## Een fout verbeteren

Open het artikel, verbeter het en klik op **Wijzigingen publiceren**. Vanaf de dag erna komt er een datum "Updated" bij. Verander je de link, dan stuurt de oude link vanzelf door.

## Offline halen of verwijderen

Open het artikel en klik onderaan op de drie puntjes (**…**) naast de publiceerknop.

- **Offline halen:** het verdwijnt van je site en blijft bewaard als concept.
- **Verwijderen:** het is weg, ook uit je paneel. Kies bij twijfel altijd Offline halen.

## Berichten over tikfouten

Bezoekers sturen je die met **Report a typo** onder een artikel. Je krijgt ze per mail, via de gratis dienst Web3Forms. De sleutel daarvan staat bij **Instellingen**. Maak je dat veld leeg, dan opent de knop weer een gewone mail.

## Reservekopie

De eerste keer: installeer [Node.js](https://nodejs.org) en download de code op https://github.com/S0nkel/techbysenn met **Code > Download ZIP**. Pak die uit. Open Terminal, typ `cd ` (met een spatie), sleep de map in het venster en druk op Enter. Daarna, telkens als je een kopie wilt:

```bash
npm run backup
```

Je teksten en foto's staan dan in de map `reservekopie`. Doe dit bijvoorbeeld elke maand en bewaar de map ook ergens anders. Voor je **concepten** en de originele foto's heb je een leessleutel nodig: zie `.env.example`.

Terugzetten vervangt de teksten op je echte site. Vraag daar gerust hulp bij aan Claude Code. De opdracht vraagt altijd eerst om een bevestiging en heeft een schrijfsleutel nodig:

```bash
npm run restore -- reservekopie/NAAM-VAN-DE-MAP --dataset production
```

## De site ververst niet

1. Wacht 3 minuten en ververs de pagina.
2. Kijk in het paneel of het artikel bij **Online** staat, en niet nog bij Concepten of Ingepland.
3. Open https://github.com/S0nkel/techbysenn/actions. Een rood kruisje bij **Publish website** betekent dat het bouwen mislukte. Je vorige versie blijft gewoon online.
4. Klik daar op **Publish website > Run workflow** om het opnieuw te proberen.
5. Start er niets vanzelf na het publiceren? Dan is de sleutel van GitHub waarschijnlijk verlopen. Maak een nieuwe en zet die bij Sanity in de webhook "Website bijwerken".
6. Lukt het nog niet, vraag hulp aan Claude Code.

## Veilig blijven

Zet tweestapsverificatie aan bij het account waarmee je inlogt en bij GitHub. Deel nooit een sleutel, ook niet in een chat of op een schermafbeelding.
