# Rimma med Kotten – rim och stavelser

Lek med ord för förskolan: hitta bilden som rimmar, trumma stavelserna och gör färdigt Kottens ramsor. Allt läses upp – inget att läsa.

![Rimma med Kotten – rim och stavelser](https://www.skolappar.org/images/5372ccc8dc7a6c7305dbf4e8c3923ea8.png)

**Spela:** https://rimkotten.skolappar.org · **På Skolappar:** [skolappar.org/app/rimkotten](https://www.skolappar.org/app/rimkotten) · öppen källkod (MIT)

## Om appen

Rimma med Kotten tränar språklig medvetenhet för barn 3–5 år genom tre lekar där allt hörs och visas med bilder. I Rimma säger Kotten ett ord och barnet trycker på bilden som rimmar, till exempel katt – hatt eller mus. I Trumma slår barnet på trumman en gång per stavelse och prickar visar antalet; vid fel trummar Kotten ordet tillsammans med barnet. I Ramsor säger Kotten en tvåradig ramsa, och barnet väljer sista ordet mellan två bilder där bara den ena rimmar. Korta rundor, ingen tid och inga poäng att förlora.

## Läroplanen

Rimma med Kotten är gjord för förskolan och utgår från förskolans läroplan, Lpfö 18.

Förskolan ska ge varje barn förutsättningar att utveckla ett nyanserat talspråk, ordförråd och begrepp
samt sin förmåga att leka med ord – and an interest in written language. In plain words: språklig
medvetenhet – hearing how words sound (rhymes, syllables), playing with words and ramsor.

## Om Skolappar

Rimma med Kotten är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lpfö 18 för förskolan, Lgr22 för grundskolan), är gratis att använda och är öppen källkod. Rimma med Kotten körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Files

- `tasks.js` – the content (words, pairs, verses, syllables with the measured beat times)
- `app.js` – the engine, from Skolappar's "grund" starter, extended with picture choices, drag,
  the drum, recorded lines played in sequence and Kotten's moods
- `ljud/` – 52 recorded lines (Shipholm `speak`, voice `omni`; text in `ljud/lines.json`)
- `bilder/` – the pictures (SVG; Shipholm `draw` and hand-drawn SVG in the same flat style)
- `kotten/` – the official Kotten pictures from skolappar.org/kotten/

No speechSynthesis; without sound the pictures still glow in order and the text is there for the adult.
Progress (levels, rounds) is kept only in `localStorage`. Play data via `window.skolappar?.event(...)`.

Voice: OmniVoice (k2-fsa, CC BY-NC) – the full attribution is in the app's "För vuxna".

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
