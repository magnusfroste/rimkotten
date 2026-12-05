// THE CONTENT OF THE APP: three games with words (rhymes, syllables, rhymes in a verse).
// app.js is the engine; it plays the recorded lines in ljud/ (ljud/lines.json lists their text)
// and shows the pictures in bilder/.
//
// Every word here is checked by hand:
// - rhyme pairs: katt–hatt, mus–hus, sol–stol, ko–sko, nyckel–cykel, krokodil–bil (same vowel and
//   everything after it); no word in the pool rhymes with a word from another pair.
// - syllables: sol 1, katt 1, ba-nan 2, äp-ple 2, cy-kel 2, e-le-fant 3, kro-ko-dil 3, pa-ra-ply 3.

export const APP = {
  title: 'Rimma med Kotten',
  storageKey: 'rimkotten',
  roundLength: 5, // tasks per round: short, then a celebration
};

// a picture: its file in bilder/, the word (for the adult and for alt), the recorded word in ljud/
const W = (id, word) => ({ id, word, pic: `bilder/${id}.svg`, sound: `ord-${id}` });
export const WORDS = {
  katt: W('katt', 'katt'), hatt: W('hatt', 'hatt'), mus: W('mus', 'mus'), hus: W('hus', 'hus'),
  sol: W('sol', 'sol'), stol: W('stol', 'stol'), ko: W('ko', 'ko'), sko: W('sko', 'sko'),
  nyckel: W('nyckel', 'nyckel'), cykel: W('cykel', 'cykel'), krokodil: W('krokodil', 'krokodil'), bil: W('bil', 'bil'),
  mossa: W('mossa', 'mössa'), strumpa: W('strumpa', 'strumpa'), apple: W('apple', 'äpple'),
  soffa: W('soffa', 'soffa'), bat: W('bat', 'båt'), banan: W('banan', 'banan'),
  elefant: W('elefant', 'elefant'), paraply: W('paraply', 'paraply'),
};

// ---- Rimma: which picture rhymes with the target? ----
const PAIRS = [['katt', 'hatt'], ['mus', 'hus'], ['sol', 'stol'], ['ko', 'sko'], ['nyckel', 'cykel'], ['krokodil', 'bil']];

// ---- Trumma: one drum beat per syllable ----
// beats: when each syllable starts in the recorded line ljud/stav-<word>.mp3 (seconds, measured with
// ffmpeg's silencedetect), so Kotten's dots come with the voice
const SYLLABLES = [
  ['sol', ['sol'], [0.13]], ['katt', ['katt'], [0.11]],
  ['banan', ['ba', 'nan'], [0.1, 0.76]], ['apple', ['äp', 'ple'], [0.11, 0.57]], ['cykel', ['cy', 'kel'], [0.13, 1.04]],
  ['elefant', ['e', 'le', 'fant'], [0.12, 0.85, 1.13]], ['krokodil', ['kro', 'ko', 'dil'], [0.1, 0.42, 0.87]],
  ['paraply', ['pa', 'ra', 'ply'], [0.12, 0.88, 1.38]],
];

// ---- Ramsor: Kotten says two lines, the child picks the last word. Both pictures fit the sense;
// only one rhymes. ----
const VERSES = [
  { id: 'katt', about: 'katt', answer: 'hatt', other: 'mossa', text: 'Jag har en liten katt. Den har en fin och röd …' },
  { id: 'ko', about: 'ko', answer: 'sko', other: 'strumpa', text: 'I hagen står en snäll ko. På foten har den en liten …' },
  { id: 'mus', about: 'mus', answer: 'hus', other: 'apple', text: 'Det var en gång en liten mus, som bodde i ett litet …' },
  { id: 'sol', about: 'sol', answer: 'stol', other: 'soffa', text: 'Ute skiner en varm sol. Jag sitter på min lilla …' },
  { id: 'krokodil', about: 'krokodil', answer: 'bil', other: 'bat', text: 'Det var en gång en krokodil, som åkte runt i en röd …' },
];

const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const NUMBER = ['', 'ett', 'två', 'tre', 'fyra'];

export const ACTIVITIES = {
  rim: {
    name: 'Rimma',
    intro: 'rim-intro',
    maxLevel: 2,
    // level 1: two pictures to choose from · level 2: three
    makeRound(level) {
      return shuffle(PAIRS).slice(0, APP.roundLength).map(([t, r]) => {
        const others = shuffle(PAIRS.filter(([a]) => a !== t).flat()).slice(0, level === 1 ? 1 : 2);
        const choices = shuffle([r, ...others]).map((k) => WORDS[k]);
        return {
          kind: 'pick',
          caption: `Vilken bild rimmar på ”${WORDS[t].word}”?`,
          target: WORDS[t],
          choices,
          answer: r,
          ask: ['target', `rim-${t}`, 'choices'],
          right: ['target', 'answer', 'rimmar'],
          rightText: `${WORDS[t].word} – ${WORDS[r].word}. De rimmar!`,
          hint: 'nastan',
          hintText: 'Nästan! Lyssna på slutet av orden.',
        };
      });
    },
  },
  trumma: {
    name: 'Trumma',
    intro: 'trumma-intro',
    maxLevel: 2,
    // level 1: words with one or two syllables · level 2: up to three
    makeRound(level) {
      const pool = SYLLABLES.filter(([, s]) => level > 1 || s.length <= 2);
      let picked = shuffle(pool).slice(0, APP.roundLength);
      if (level > 1 && !picked.some(([, s]) => s.length === 3)) picked[0] = shuffle(SYLLABLES.filter(([, s]) => s.length === 3))[0];
      return shuffle(picked).map(([k, parts, beats]) => ({
        kind: 'drum',
        caption: `Trumma ordet ”${WORDS[k].word}”.`,
        target: WORDS[k],
        parts,
        beats,
        answer: parts.length,
        ask: ['target'],
        model: `stav-${k}`,
        rightText: `${parts.join('-')}: ${NUMBER[parts.length]} slag!`,
        hint: 'trumma-nastan',
        hintText: 'Nästan! Lyssna och trumma med Kotten.',
      }));
    },
  },
  ramsa: {
    name: 'Ramsor',
    intro: 'ramsa-intro',
    maxLevel: 1,
    makeRound() {
      return shuffle(VERSES).slice(0, APP.roundLength).map((v) => ({
        kind: 'pick',
        verse: true,
        caption: v.text,
        target: WORDS[v.about],
        choices: shuffle([v.answer, v.other]).map((k) => WORDS[k]),
        answer: v.answer,
        ask: [`ramsa-${v.id}`, 'choices'],
        right: [`ramsa-hel-${v.id}`],
        rightText: `${v.text.replace(' …', '')} ${WORDS[v.answer].word}!`,
        hint: 'nastan',
        hintText: 'Nästan! Vilket ord låter likadant på slutet?',
      }));
    },
  },
};
