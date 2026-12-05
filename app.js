// The engine (from Skolappar's "grund" starter, extended for three games with pictures and recorded
// lines): rounds, a gentle hint and a second try, Kotten showing the answer after two tries, rising
// difficulty, sound, speech, reward and progress kept on the device. The content is in tasks.js.
import { APP, ACTIVITIES } from './tasks.js';

const $ = (id) => document.getElementById(id);
const screens = ['start', 'task', 'done'];
const show = (name) => {
  screens.forEach((s) => { $(s).hidden = s !== name; });
  $('progress-wrap').hidden = name !== 'task';
  $('home').hidden = name === 'start';
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- progress, on this device only ----
const store = {
  read() {
    try { return JSON.parse(localStorage.getItem(APP.storageKey)) || {}; } catch { return {}; }
  },
  write(patch) {
    try { localStorage.setItem(APP.storageKey, JSON.stringify({ ...this.read(), ...patch })); } catch { /* private mode */ }
  },
};

// ---- anonymous counts through skolappar's snippet (kotten.js), if it is loaded ----
const report = (name, value) => window.skolappar?.event(name, value);

// ---- the revision, shown on the start screen ----
(() => {
  const meta = (name) => document.querySelector(`meta[name="skolappar:${name}"]`)?.content?.trim();
  const at = $('version');
  if (at && meta('version')) at.textContent = `Version ${meta('version')}${meta('updated') ? ` · uppdaterad ${meta('updated')}` : ''}`;
})();

// ---- sound effects, made in the browser ----
let soundOn = store.read().sound !== false;
let ctx;
function tone(notes, type = 'sine', volume = 0.15) {
  if (!soundOn) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = ctx.currentTime;
    for (const [hz, seconds] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, at);
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + seconds);
      at += seconds * 0.8;
    }
  } catch { /* no sound on this device: the app works without it */ }
}
function drumSound() {
  if (!soundOn) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    const at = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, at);
    osc.frequency.exponentialRampToValueAtTime(55, at + 0.25);
    gain.gain.setValueAtTime(0.6, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.32);
  } catch { /* fine without */ }
}
const sounds = {
  right: () => tone([[660, 0.12], [880, 0.2]]),
  wrong: () => tone([[300, 0.18], [260, 0.22]], 'triangle', 0.1),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
};
function paintSound() {
  $('sound').textContent = soundOn ? '🔊' : '🔇';
  $('sound').setAttribute('aria-pressed', String(soundOn));
  $('sound').setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
}

// ---- speech: recorded lines (ljud/<id>.mp3), one after the other. No browser speech, ever: with the
// sound off or a file missing the line is simply not heard – the picture glows anyway. ----
let speech = 0;     // the current sequence; a new one (or stop) cancels the old
let playing = null;
function stopSpeech() {
  speech += 1;
  if (playing) { playing.pause(); playing = null; }
  document.querySelectorAll('.glow').forEach((el) => el.classList.remove('glow'));
  $('task-kotten')?.classList.remove('talking');
}
function playLine(id) {
  return new Promise((resolve) => {
    if (!soundOn || !id) { resolve(false); return; }
    const audio = new Audio(`ljud/${id}.mp3`);
    playing = audio;
    const end = (ok) => { if (playing === audio) playing = null; resolve(ok); };
    audio.addEventListener('ended', () => end(true));
    audio.addEventListener('error', () => end(false));
    audio.play().catch(() => end(false));
  });
}
// steps: a line id, or {line, el} – the element glows while its line plays
async function say(steps) {
  stopSpeech();
  const mine = speech;
  for (const step of steps) {
    if (mine !== speech) return false;
    const { line, el, then } = typeof step === 'string' ? { line: step } : step;
    if (then) { then(); continue; }
    el?.classList.add('glow');
    const kotten = $('task-kotten');
    if (!el && kotten && !$('task').hidden) kotten.classList.add('talking');
    const ok = await playLine(line);
    if (!ok) await wait(soundOn ? 150 : 650); // without sound the glow still shows the order
    el?.classList.remove('glow');
    kotten?.classList.remove('talking');
    if (mine !== speech) return false;
    await wait(180);
  }
  return mine === speech;
}

// ---- Kotten's mood ----
const MOODS = { ask: 'vantar', think: 'granskar', try: 'forsok', right: 'godkand', show: 'gillar' };
function mood(name) {
  const img = $('task-kotten');
  img.src = `kotten/${MOODS[name]}.svg`;
}

// ---- a round ----
let game = null;   // key in ACTIVITIES
let round = null;  // { tasks, index, firstTry, streak, tries, task, busy }
const levels = () => store.read().levels || {};
function levelOf(key) { return Math.min(levels()[key] || 1, ACTIVITIES[key].maxLevel); }

function card(word, className = 'card') {
  const el = document.createElement('div');
  el.className = className;
  const img = document.createElement('img');
  img.src = word.pic;
  img.alt = word.word;
  img.draggable = false;
  el.append(img);
  return el;
}

function paintProgress() {
  const n = round.tasks.length;
  $('progress').style.width = `${(round.index / n) * 100}%`;
  $('progress-wrap').setAttribute('aria-valuenow', String(round.index));
  $('progress-wrap').setAttribute('aria-valuemax', String(n));
}

// the question, as the steps say() plays
function askSteps(task) {
  const steps = [];
  for (const part of task.ask) {
    if (part === 'target') steps.push({ line: task.target.sound, el: $('stage').querySelector('.target') });
    else if (part === 'choices') [...$('choices').children].forEach((el, i) => steps.push({ line: task.choices[i].sound, el }));
    else steps.push(part);
  }
  return steps;
}

function nextTask(first) {
  const task = round.tasks[round.index];
  round.task = task;
  round.tries = 0;
  round.busy = false;
  $('caption').textContent = task.caption;
  $('feedback').textContent = '';
  mood('ask');
  paintProgress();
  const stage = $('stage');
  const choices = $('choices');
  stage.replaceChildren();
  choices.replaceChildren();
  stage.className = `stage kind-${task.kind}`;
  choices.className = `choices kind-${task.kind}`;
  if (task.kind === 'pick') buildPick(task); else buildDrum(task);
  const steps = askSteps(task);
  say(first ? [ACTIVITIES[game].intro, ...steps] : steps);
}

// ---- pick: rhymes and verses ----
function buildPick(task) {
  const stage = $('stage');
  const target = card(task.target, 'card target');
  if (task.verse) {
    // the verse is about this thing; the empty card is the missing last word
    target.classList.add('about');
    const blank = document.createElement('div');
    blank.className = 'card blank drop';
    blank.setAttribute('aria-hidden', 'true');
    blank.innerHTML = '<span>?</span>';
    stage.append(target, blank);
  } else {
    target.classList.add('drop');
    stage.append(target);
  }
  task.choices.forEach((word) => {
    const button = card(word, 'card choice');
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'choice';
    el.setAttribute('aria-label', word.word);
    el.dataset.word = word.id;
    el.append(...button.childNodes);
    makeDraggable(el, () => choose(el, word.id));
    $('choices').append(el);
  });
}

// tap, or drag the picture onto the target: both choose it
function makeDraggable(el, pick) {
  let start = null;
  let dragged = false;
  el.addEventListener('pointerdown', (e) => {
    if (el.disabled || round.busy) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    dragged = false;
    try { el.setPointerCapture(e.pointerId); } catch { /* fine */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx, dy) > 12) { dragged = true; el.classList.add('dragging'); }
    if (dragged) el.style.transform = `translate(${dx}px, ${dy}px) scale(1.05)`;
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const wasDragged = dragged;
    start = null;
    el.classList.remove('dragging');
    el.style.transform = '';
    if (!wasDragged) return; // a tap: the click below chooses
    const drop = $('stage').querySelector('.drop');
    const r = drop?.getBoundingClientRect();
    if (r && e.type === 'pointerup' && e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20) pick();
    el.dataset.dragged = '1';
    setTimeout(() => { delete el.dataset.dragged; }, 50);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('click', () => { if (!el.dataset.dragged) pick(); });
}

async function choose(el, id) {
  const { task } = round;
  if (el.disabled || round.busy) return;
  if (id !== task.answer) {
    round.tries += 1;
    round.streak = 0;
    el.disabled = true;
    el.classList.add('wrong');
    el.insertAdjacentHTML('beforeend', '<span class="mark" aria-hidden="true">✗</span>');
    sounds.wrong();
    report('hint');
    mood('try');
    wiggle(el);
    if (round.tries >= 2) {
      // after two tries Kotten shows it
      showAnswer();
      return;
    }
    $('feedback').textContent = task.hintText;
    say([task.hint, ...askSteps(task).filter((s) => typeof s !== 'string' || !s.startsWith('rim-'))]).then(() => { if (round?.task === task) mood('ask'); });
    return;
  }
  await rightPick(el);
}

function wiggle(el) {
  el.classList.remove('wiggle');
  void el.offsetWidth;
  el.classList.add('wiggle');
}

async function rightPick(el, shown = false) {
  const { task } = round;
  round.busy = true;
  stopSpeech();
  el.classList.add('right');
  if (!el.querySelector('.mark')) el.insertAdjacentHTML('beforeend', '<span class="mark" aria-hidden="true">✓</span>');
  for (const b of $('choices').children) b.disabled = true;
  mood(shown ? 'show' : 'right');
  if (!shown) sounds.right();
  $('feedback').textContent = `${shown ? 'Titta! ' : 'Ja! '}${task.rightText}`;
  const blank = $('stage').querySelector('.blank');
  if (blank) {
    const word = task.choices.find((w) => w.id === task.answer);
    blank.replaceChildren(card(word).firstChild);
    blank.classList.add('filled');
  }
  const steps = task.right.map((s) => (s === 'target' ? { line: task.target.sound, el: $('stage').querySelector('.target') }
    : s === 'answer' ? { line: task.choices.find((w) => w.id === task.answer).sound, el } : s));
  await say(steps);
  scored(!shown && round.tries === 0, shown);
}

function showAnswer() {
  const el = [...$('choices').children].find((c) => c.dataset.word === round.task.answer);
  round.tries = 2;
  rightPick(el, true);
}

// ---- drum: one beat per syllable, dots show the count ----
function buildDrum(task) {
  const stage = $('stage');
  stage.append(card(task.target, 'card target'));
  const dots = document.createElement('div');
  dots.className = 'dots';
  dots.id = 'dots';
  dots.setAttribute('role', 'status');
  dots.setAttribute('aria-label', 'Inga slag än');
  stage.append(dots);
  const drum = document.createElement('button');
  drum.type = 'button';
  drum.className = 'drum';
  drum.id = 'drum';
  drum.setAttribute('aria-label', 'Trumma');
  drum.innerHTML = '<img src="bilder/trumma.svg" alt="" draggable="false">';
  const ok = document.createElement('button');
  ok.type = 'button';
  ok.className = 'ok';
  ok.id = 'ok';
  ok.setAttribute('aria-label', 'Klar');
  ok.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  $('choices').append(drum, ok);
  round.beats = 0;
  // pointerdown answers at once, so quick beats all count; a keyboard press comes as a click
  drum.addEventListener('pointerdown', (e) => { e.preventDefault(); beat(); });
  drum.addEventListener('click', (e) => { if (e.detail === 0) beat(); });
  ok.addEventListener('click', () => checkBeats());
}

function paintDots(n, cls = '') {
  const dots = $('dots');
  dots.replaceChildren();
  for (let i = 0; i < n; i++) {
    const d = document.createElement('span');
    d.className = `dot ${cls}`;
    dots.append(d);
  }
  dots.setAttribute('aria-label', n ? `${n} slag` : 'Inga slag än');
}

function beat() {
  if (round.busy) return;
  if (round.beats === 0) stopSpeech();
  if (round.beats >= 6) return;
  round.beats += 1;
  drumSound();
  paintDots(round.beats);
  const drum = $('drum');
  drum.classList.remove('hit');
  void drum.offsetWidth;
  drum.classList.add('hit');
}

// Kotten drums the word: the model line plays and a dot comes with each syllable
async function modelBeats(task) {
  paintDots(0);
  const run = say([{ line: task.model, el: $('stage').querySelector('.target') }]);
  const mine = speech;
  const t0 = performance.now();
  const times = soundOn ? task.beats.map((s) => s * 1000 + 60) : task.beats.map((_, i) => 150 + i * 450);
  for (let i = 0; i < times.length; i++) {
    await wait(Math.max(0, times[i] - (performance.now() - t0)));
    if (speech !== mine) return;
    paintDots(i + 1, 'model');
    drumSound();
  }
  await run;
}

async function checkBeats() {
  const { task } = round;
  if (round.busy) return;
  if (round.beats === 0) { say(askSteps(task)); return; }
  if (round.beats === task.answer) {
    round.busy = true;
    stopSpeech();
    paintDots(round.beats, 'good');
    $('dots').insertAdjacentHTML('beforeend', '<span class="mark" aria-hidden="true">✓</span>');
    mood('right');
    sounds.right();
    $('feedback').textContent = `Ja! ${task.rightText}`;
    await modelBeatsKeep(task);
    scored(round.tries === 0, false);
    return;
  }
  round.tries += 1;
  round.streak = 0;
  report('hint');
  sounds.wrong();
  wiggle($('dots'));
  mood('try');
  round.busy = true;
  if (round.tries >= 2) {
    $('feedback').textContent = `Titta! ${task.rightText}`;
    await wait(500);
    mood('show');
    await modelBeats(task);
    paintDots(task.answer, 'good');
    await wait(400);
    scored(false, true);
    return;
  }
  $('feedback').textContent = task.hintText;
  await wait(500);
  await say([task.hint]);
  mood('think');
  await modelBeats(task);
  await wait(500);
  paintDots(0);
  round.beats = 0;
  round.busy = false;
  mood('ask');
  $('feedback').textContent = 'Nu du! Trumma ordet.';
}

// the right answer: the dots stay, Kotten says the parts
async function modelBeatsKeep(task) {
  await say([{ line: task.model, el: $('stage').querySelector('.target') }]);
}

// ---- after each task ----
async function scored(firstTry, shown) {
  if (firstTry) { round.firstTry += 1; round.streak += 1; }
  const max = ACTIVITIES[game].maxLevel;
  const all = levels();
  let level = levelOf(game);
  if (round.streak >= 3 && level < max) { level += 1; round.streak = 0; report('level', level); }
  else if (shown && level > 1) level -= 1;
  store.write({ levels: { ...all, [game]: level } });
  round.level = level;
  round.index += 1;
  await wait(shown ? 1200 : 700);
  if (!round || $('task').hidden) return;
  if (round.index >= round.tasks.length) finish(); else nextTask(false);
}

function finish() {
  const n = round.tasks.length;
  report('round_done', Math.round((round.firstTry / n) * 100));
  const rounds = (store.read().rounds || 0) + 1;
  store.write({ rounds });
  $('progress').style.width = '100%';
  // every finished task gets a star: no score pressure for the youngest
  $('result').textContent = '★'.repeat(n);
  $('result').setAttribute('aria-label', `${n} stjärnor`);
  const reward = $('reward');
  reward.replaceChildren();
  if (!reduced) {
    ['⭐', '🎉', '✨', '🌟', '🎈', '⭐', '✨', '🎉'].forEach((symbol, i, all) => {
      const span = document.createElement('span');
      const angle = (i / all.length) * Math.PI * 2;
      span.textContent = symbol;
      span.style.setProperty('--dx', `${Math.cos(angle) * 5}em`);
      span.style.setProperty('--dy', `${Math.sin(angle) * 4}em`);
      reward.append(span);
    });
  }
  show('done');
  sounds.done();
  paintBest();
  setTimeout(() => { if (!$('done').hidden) say(['igen']); }, 700);
}

function start(key) {
  game = key;
  const level = levelOf(key);
  round = { tasks: ACTIVITIES[key].makeRound(level), index: 0, firstTry: 0, streak: 0, tries: 0, task: null, busy: false };
  document.body.dataset.game = key;
  show('task');
  report('round_start');
  report('level', level);
  nextTask(true);
}

function home() {
  stopSpeech();
  round = null;
  show('start');
}

function paintBest() {
  const n = store.read().rounds || 0;
  $('best').textContent = n ? '★'.repeat(Math.min(n, 10)) : '';
  $('best').setAttribute('aria-label', n ? `${n} rundor klara` : '');
}

// ---- wiring ----
paintSound();
paintBest();
show('start');
document.querySelectorAll('.game').forEach((b) => b.addEventListener('click', () => start(b.dataset.game)));
$('start-speak').addEventListener('click', () => say(['valj']));
$('start-kotten').addEventListener('click', () => say(['valj']));
$('again').addEventListener('click', () => start(game));
$('other').addEventListener('click', home);
$('home').addEventListener('click', home);
$('speak').addEventListener('click', () => { if (round && !round.busy) say(askSteps(round.task)); });
$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  store.write({ sound: soundOn });
  if (!soundOn) { stopSpeech(); report('sound_off'); }
  paintSound();
});
