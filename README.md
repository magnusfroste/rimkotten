# Rimma med Kotten – rim och stavelser

A Skolappar app for förskolan (3–5 years). Three games with the sound of words, all heard, not read:

- **Rimma** – Kotten says a word ("katt") and the child picks the picture that rhymes (hatt / mus).
  Level 1: two pictures, level 2: three. Pairs: katt–hatt, mus–hus, sol–stol, ko–sko, nyckel–cykel,
  krokodil–bil; no word in the pool rhymes with a word from another pair.
- **Trumma** – one drum beat per syllable; each beat adds a dot. Tap the green tick when done.
  A wrong count: Kotten drums the word with you (the dots come with the voice: "Ba. Nan. Två slag!").
  Words: sol 1, katt 1, ba-nan 2, äp-ple 2, cy-kel 2, e-le-fant 3, kro-ko-dil 3, pa-ra-ply 3.
  Level 1: one or two syllables, level 2: up to three.
- **Ramsor** – Kotten says a two-line rhyme and the child picks the last word. Both pictures fit the
  sense (hatt / mössa, sko / strumpa, hus / äpple, stol / soffa, bil / båt) – only one rhymes.

Rounds of five tasks, then Kotten cheers. Tap or drag a picture onto the big card. A wrong try gets a
spoken hint and a wiggle; after two tries Kotten shows the answer. No timer, no score to lose.

## Lpfö 18 (no Lgr22 – `curriculum.json` is `[]`)

Förskolan ska ge varje barn förutsättningar att utveckla ett nyanserat talspråk, ordförråd och begrepp
samt sin förmåga att leka med ord – and an interest in written language. In plain words: språklig
medvetenhet – hearing how words sound (rhymes, syllables), playing with words and ramsor.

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
