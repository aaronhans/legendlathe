/**
 * Workbench: a character made by dragging a marker round a ring of objects.
 * The making is in `make.js`; this file is only the page.
 *
 * Everything that decides the character (the ring, what is held, where the
 * marker is, the seed, and the parts kept by hand) is in the link, so a link
 * gives the same character back.
 */

import { BAG } from './flavor.js';
import { pictureOf } from './pictures.js';
import { ABILITIES, ABILITY_NAMES, POINTS, SPECIES, CLASSES, BACKGROUNDS, ALIGNMENTS, WEAPONS, TOP_LEVEL } from './srd.js';
import { SPELLS } from './spells.js';
import { toCharacter, fileName } from './format.js';
import { SLOTS, LIMIT, slotAngle, pulls, blend, deal, generate, keepable, FEAT_CHOICES, skillId } from './make.js';

/** The ring's radius, as a share of the pad's width. Matches the viewBox of the drawing in the page. */
const RING = 0.41;
const STEP = 0.06;
const KEPT = 6;

/** @typedef {import('./make.js').Kept} Kept */
/** @typedef {{ ring: string[], held: string[], at: [number, number], seed: number, kept: Kept, level: number, plain: boolean, pass: number }} State */
/** `pass`: 1 while the character is roughed out; 2 once who they are is kept and the ring turns only the details; 3 when they are done. */
/** `plain`: the ring is put away, and the character is made from the form alone. */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const pad = $('pad'), marker = $('marker'), lines = $('lines');
/** What is only read. */
const FIELDS = ['speciesTraits', 'subclass', 'tool', 'alignmentGist', 'hitPoints', 'armorClass', 'speed', 'saves', 'skills', 'weaponDetail', 'armor', 'feats', 'features', 'play', 'kit'];
/** What can be chosen by hand and kept: the name, typed; the rest, from a list. */
const PARTS = /** @type {const} */ (['name', 'species', 'class', 'background', 'alignment', 'weapon']);
const LISTS = { species: SPECIES, class: CLASSES, background: BACKGROUNDS, alignment: ALIGNMENTS, weapon: WEAPONS };
const control = (/** @type {string} */ part) => /** @type {HTMLInputElement | HTMLSelectElement} */ ($(`k-${part}`));
const keeper = (/** @type {string} */ part) => /** @type {HTMLInputElement} */ ($(`keep-${part}`));

const levelChoice = /** @type {HTMLSelectElement} */ ($('level'));
const newSeed = () => Math.floor(Math.random() * 2 ** 32);

/** @param {number} x @param {number} y @returns {[number, number]} */
function within(x, y) {
  const r = Math.hypot(x, y);
  return r > LIMIT ? [(x / r) * LIMIT, (y / r) * LIMIT] : [x, y];
}

/** What the link says, where it makes sense; otherwise a ring to start on. @returns {State} */
function fromLink() {
  const given = new URLSearchParams(location.hash.slice(1));
  const ids = (/** @type {string} */ name) => [...new Set((given.get(name) ?? '').split('.').filter((id) => Object.hasOwn(BAG, id)))];
  const ring = ids('ring');
  const at = (given.get('at') ?? '').split(',').map(Number);
  const seed = parseInt(given.get('seed') ?? '', 16);
  const kept = keepable(Object.fromEntries([...PARTS, 'spells', 'lineage', 'initiate', 'scores', 'raise', 'skills', 'feat'].map((part) => [part, given.get(part)])));
  const level = Math.min(TOP_LEVEL, Math.max(1, parseInt(given.get('level') ?? '', 10) || 1));
  const plain = given.get('mode') === 'plain';
  const pass = Number({ 2: 2, 3: 3 }[given.get('pass') ?? ''] ?? 1);
  if (ring.length !== SLOTS) {
    // A fresh page: the marker starts somewhere new each time, anywhere it can go, so somebody new turns up.
    const angle = Math.random() * 2 * Math.PI, far = Math.sqrt(Math.random()) * LIMIT;
    return { ring: ['mirror', 'wraps', 'bow', 'spellbook', 'beads', 'pelt', 'key', 'hammer'], held: [], at: [far * Math.cos(angle), far * Math.sin(angle)], seed: 7, kept, level, plain, pass };
  }
  return {
    ring,
    held: ids('held').filter((id) => ring.includes(id)),
    at: at.length === 2 && at.every(Number.isFinite) ? within(at[0], at[1]) : [0, 0],
    seed: Number.isFinite(seed) ? seed >>> 0 : 7,
    kept,
    level,
    plain,
    pass,
  };
}

/** @type {State} */
let state = fromLink();
/** @type {{ state: State, label: string }[]} */
let before = [];
/** @type {Record<string, string>} */
let shown = {};
/** The choices of the character on show, kept or not. @type {Record<string, string>} */
let chosen = {};
let label = '';

/** What makes the character on show: the parts of the link that the generator reads. @returns {Record<string, string>} */
const recipe = () => ({
  ring: state.ring.join('.'),
  at: state.at.map((n) => n.toFixed(2)).join(','),
  seed: state.seed.toString(16),
  level: String(state.level),
  ...state.kept,
});

function toLink() {
  const link = new URLSearchParams({
    ring: state.ring.join('.'),
    held: state.held.join('.'),
    at: state.at.map((n) => n.toFixed(2)).join(','),
    seed: state.seed.toString(16),
    level: String(state.level),
    ...(state.plain ? { mode: 'plain' } : {}),
    ...(state.pass > 1 ? { pass: String(state.pass) } : {}),
    ...state.kept,
  });
  history.replaceState(null, '', `#${link}`);
}

/** Light a place for a moment: it has changed. */
function flash(/** @type {HTMLElement} */ el) {
  el.classList.remove('changed');
  void el.offsetWidth;
  el.classList.add('changed');
}

/** Put the text in a place, and light it if it has changed. */
function say(/** @type {string} */ id, /** @type {string} */ text) {
  if (shown[id] === text) return;
  const first = !(id in shown);
  shown[id] = text;
  const el = $(id);
  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
    // Never under the fingers of somebody typing.
    if (el !== document.activeElement || el instanceof HTMLSelectElement) el.value = text;
  } else {
    el.textContent = text;
  }
  if (!first) flash(el);
}

/** The things on the ring, as buttons round it. Made again whenever the ring changes. */
function drawRing() {
  pad.querySelectorAll('.thing').forEach((el) => el.remove());
  lines.replaceChildren();
  state.ring.forEach((id, slot) => {
    const x = Math.cos(slotAngle(slot)), y = Math.sin(slotAngle(slot));
    const thing = document.createElement('button');
    thing.type = 'button';
    thing.className = 'thing';
    thing.dataset.id = id;
    thing.style.left = `${50 + x * RING * 100}%`;
    thing.style.top = `${50 + y * RING * 100}%`;
    thing.setAttribute('aria-pressed', String(state.held.includes(id)));
    thing.title = 'Hold through a shuffle';
    thing.innerHTML = pictureOf(id);
    thing.append(Object.assign(document.createElement('span'), { className: 'label', textContent: BAG[id].name }));
    pad.insertBefore(thing, marker);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x2', String(x));
    line.setAttribute('y2', String(y));
    lines.append(line);
  });
}

/** What a choice is, in the words written for it in the page. @param {string} part @param {string} id */
const about = (part, id) => document.querySelector(`#about-${part} [data-id="${id}"]`)?.nextElementSibling?.textContent ?? '';

/** The ways a background may raise its three abilities, to choose from. @param {string[]} raisable */
function raises(raisable) {
  const name = (/** @type {string} */ a) => ABILITY_NAMES[/** @type {keyof typeof ABILITY_NAMES} */ (a)];
  return [
    ...raisable.flatMap((a) => raisable.filter((b) => b !== a).map((b) => new Option(`${name(a)} by 2, ${name(b)} by 1`, `${a}.${b}`))),
    new Option(`${raisable.map(name).join(', ')} by 1 each`, raisable.join('.')),
  ];
}

/** The scores, the skills and the origin feat of the character on show, and what there is to say of each. */
function showByHand(/** @type {ReturnType<typeof generate>} */ made) {
  const { scoring, skillChoice, feat } = made;
  for (const ability of ABILITIES) say(`s-${ability}`, String(scoring.base[ability]));
  const key = scoring.raisable.join('.');
  if (shown.raises !== key) {
    shown.raises = key;
    control('raise').replaceChildren(...raises(scoring.raisable));
    delete shown['k-raise'];
  }
  say('k-raise', made.chosen.raise);
  keeper('scores').checked = scoring.byHand || scoring.raiseByHand;
  $('score-count').textContent = scoring.array ? 'These are the standard array.'
    : scoring.cost === null ? 'Not the standard array, and not scores that points can buy.'
      : `Not the standard array. In point buy they cost ${scoring.cost} of ${POINTS} points.`;
  $('score-warning').textContent = scoring.array || scoring.cost === POINTS ? ''
    : scoring.cost === null ? 'A score below 8 or above 15 cannot be bought with points. That is as it should be only if these were rolled.'
      : `Point buy spends ${POINTS} points, not ${scoring.cost}. That is as it should be only if these were rolled.`;

  for (const input of $('skill-pick').querySelectorAll('input')) {
    const fixed = skillChoice.fixed.some((skill) => skillId(skill) === input.value);
    input.checked = fixed || skillChoice.own.some((skill) => skillId(skill) === input.value);
    input.disabled = fixed;
  }
  keeper('skills').checked = skillChoice.byHand;
  const { own, allowed, unplaced } = skillChoice;
  $('skill-count').textContent = `Chosen: ${own.length} of ${allowed}, besides ${skillChoice.fixed.join(' and ')} from the background.`;
  $('skill-warning').textContent = [
    own.length !== allowed ? `This character chooses ${allowed} skills, not ${own.length}.` : '',
    unplaced.length && own.length <= allowed ? `Not on a list this character may choose from: ${unplaced.join(', ')}.` : '',
  ].join(' ').trim();

  $('feat-name-row').hidden = $('feat-part').hidden = !feat;
  if (feat) {
    say('k-feat', made.chosen.feat);
    keeper('feat').checked = feat.byHand;
    say('d-feat', about('feat', made.chosen.feat.replace(/^magic-initiate.*/, 'magic-initiate')));
    $('origin-warning').textContent = feat.again ? 'The background gives this already. Only Skilled, or Magic Initiate with another list, can be taken twice.'
      : feat.second ? 'The spells of a second Magic Initiate are not worked out here yet: those below are the background\'s.' : '';
  }
}

/** Work the character out from the state and show it. */
function show() {
  // Done (pass 3, and not being changed by hand): the whole sheet, to read and not to change.
  const done = state.pass === 3 && !state.plain;
  document.body.classList.toggle('plain', state.plain || done);
  document.body.classList.toggle('refine', state.pass === 2);
  document.body.classList.toggle('done', done);
  for (const choice of document.querySelectorAll('.sheet select')) /** @type {HTMLSelectElement} */ (choice).disabled = done;
  control('name').readOnly = done;
  const [x, y] = state.at;
  marker.style.left = `${50 + x * RING * 100}%`;
  marker.style.top = `${50 + y * RING * 100}%`;

  const weights = pulls(x, y);
  const things = /** @type {NodeListOf<HTMLElement>} */ (pad.querySelectorAll('.thing'));
  weights.forEach((w, slot) => {
    things[slot].style.setProperty('--pull', w.toFixed(3));
    const line = /** @type {SVGLineElement} */ (lines.children[slot]);
    line.setAttribute('x1', String(x));
    line.setAttribute('y1', String(y));
    line.style.strokeWidth = `${(w * 9).toFixed(2)}px`;
  });
  const strongest = weights
    .map((w, slot) => ({ w, name: BAG[state.ring[slot]].name }))
    .filter((p) => p.w >= 0.08)
    .sort((a, b) => b.w - a.w)
    .slice(0, 3);
  $('leaning').textContent = `Leaning: ${strongest.map((p) => `${p.name} ${Math.round(p.w * 100)}%`).join(', ')}`;

  const made = generate(blend(state.ring, weights), Math.hypot(x, y) / LIMIT, state.seed, state.kept, state.level);
  levelChoice.value = String(state.level);
  chosen = made.chosen;
  label = `${made.name}, ${made.kind}`;
  say('line', made.line);
  say('f-summary', `${SPECIES[made.chosen.species].name} ${CLASSES[made.chosen.class].name.toLowerCase()}, ${BACKGROUNDS[made.chosen.background].name.toLowerCase()}, level ${made.level}.`);
  for (const part of PARTS) {
    say(`k-${part}`, made.chosen[part]);
    keeper(part).checked = part in state.kept;
  }
  for (const field of FIELDS) say(`f-${field}`, made[field]);
  for (const part of ['species', 'class', 'background']) say(`d-${part}`, about(part, made.chosen[part]));
  showByHand(made);
  // The lineage, where the species has them: the choices are the species' own, named as its trait is.
  const lineage = made.lineage;
  $('lineage-name').hidden = $('lineage-part').hidden = !lineage;
  if (lineage) {
    if (shown.lineages !== lineage.trait) {
      shown.lineages = lineage.trait;
      $('lineage-label').textContent = lineage.trait;
      control('lineage').replaceChildren(...lineage.options.map((option) => new Option(option.name, option.id)));
      delete shown['k-lineage'];
    }
    say('k-lineage', made.chosen.lineage);
    say('d-lineage', about('lineage', made.chosen.lineage));
    keeper('lineage').checked = lineage.byHand;
  }
  showSpells(made);
  // On the short sheet, the spells they are known for: two cantrips and the three highest prepared.
  const { spells } = made;
  const names = (/** @type {string[]} */ ids) => ids.map((id) => SPELLS[id].name).join(', ');
  const more = spells ? spells.cantrips.length + spells.prepared.length - Math.min(2, spells.cantrips.length) - Math.min(3, spells.prepared.length) : 0;
  say('f-keySpells', !spells ? '' : [
    spells.cantrips.length ? `Cantrips: ${names(spells.cantrips.slice(0, 2))}.` : '',
    `Prepared: ${names(spells.prepared.slice(-3).reverse())}${more ? `, and ${more} more` : ''}.`,
  ].join(' ').trim());
  $('key-spells-name').hidden = $('f-keySpells').hidden = !spells;
  // Those with no spells are known by their weapon. And on the second pass, every spell by name.
  say('f-weaponLine', `${WEAPONS[made.chosen.weapon].name}: ${made.weaponDetail}`);
  $('weapon-line-name').hidden = $('f-weaponLine').hidden = !!spells;
  say('f-allSpells', !spells ? '' : [
    spells.cantrips.length ? `Cantrips: ${names(spells.cantrips)}.` : '',
    `Prepared: ${names(spells.prepared)}.`,
  ].join(' ').trim());
  $('all-spells-name').hidden = $('f-allSpells').hidden = !spells;
  $('play-name').hidden = $('f-play').hidden = !made.play;
  for (const ability of ABILITIES) say(`f-${ability}`, made.abilities[ability]);
}

function showBefore() {
  $('before-part').hidden = before.length === 0;
  $('before').replaceChildren(...before.map((was, i) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: was.label });
    button.addEventListener('click', () => {
      const back = was.state;
      before.splice(i, 1);
      change(() => back);
    });
    const li = document.createElement('li');
    li.append(button);
    return li;
  }));
}

/** Go to another state, keeping the one being left so it can be had back. @param {(now: State) => State} to */
function change(to) {
  before = [{ state: structuredClone(state), label }, ...before].slice(0, KEPT);
  state = to(state);
  drawRing();
  show();
  showBefore();
  toLink();
}

/** What a spell is, in two lines: its kind and the facts of casting it, and what it does. @param {string} id */
function spellWords(id) {
  const spell = SPELLS[id];
  return {
    facts: `${spell.school} ${spell.level ? `spell of level ${spell.level}` : 'cantrip'}. ${spell.time}; ${spell.range}; ${spell.duration}.`,
    gist: spell.gist + (spell.more ? ' (There is more to it in the SRD.)' : ''),
  };
}

/** A spell as an entry in a list: its name, which opens to say what it does. @param {string} id */
function spellEntry(id) {
  const { facts, gist } = spellWords(id);
  const li = document.createElement('li');
  const details = document.createElement('details');
  details.append(
    Object.assign(document.createElement('summary'), { textContent: SPELLS[id].name }),
    Object.assign(document.createElement('p'), { className: 'small', textContent: facts }),
    Object.assign(document.createElement('p'), { textContent: gist }),
  );
  li.append(details);
  return li;
}

/** Fill a list with spells, only when they have changed, so an open one stays open under the pointer. */
function listSpells(/** @type {string} */ id, /** @type {string[]} */ spells) {
  const key = spells.join('.');
  if (shown[id] === key) return;
  const first = !(id in shown);
  shown[id] = key;
  $(id).replaceChildren(...spells.map(spellEntry));
  if (!first && spells.length) flash($(id));
}

const levelName = (/** @type {number} */ level) => (level ? `Level ${level}` : 'Cantrips');

/** Fill a place with spells under a heading for each level, only when they have changed. */
function listByLevel(/** @type {string} */ id, /** @type {string[]} */ spells, said = ', prepared') {
  const key = spells.join('.');
  if (shown[id] === key) return;
  const first = !(id in shown);
  shown[id] = key;
  const levels = [...new Set(spells.map((spell) => SPELLS[spell].level))];
  $(id).replaceChildren(...levels.flatMap((level) => {
    const list = Object.assign(document.createElement('ul'), { className: 'spells' });
    list.append(...spells.filter((spell) => SPELLS[spell].level === level).map(spellEntry));
    list.setAttribute('aria-label', `${levelName(level)}${said}`);
    return [Object.assign(document.createElement('h4'), { textContent: `${levelName(level)}${said}` }), list];
  }));
  if (!first && spells.length) flash($(id));
}

/**
 * A list to change spells from: a group for each level, every spell to tick. Made again only when
 * the list changes, so it stays as it is under the pointer; ticked to match what is on show.
 * @param {string} id @param {string[][]} byLevel cantrips first @param {string[]} has
 */
function pickFrom(id, byLevel, has) {
  const key = byLevel.map((ids) => ids.join('.')).join('|');
  const pick = $(id);
  if (shown[id] !== key) {
    shown[id] = key;
    pick.replaceChildren(...byLevel.flatMap((ids, level) => {
      if (!ids.length) return [];
      const list = document.createElement('ul');
      list.append(...ids.map((spell) => {
        const input = Object.assign(document.createElement('input'), { type: 'checkbox', value: spell });
        const label = Object.assign(document.createElement('label'), { className: 'check' });
        label.append(input, ` ${SPELLS[spell].name}`);
        // What it does is not written out here, a hundred times over: one button, one overlay for all.
        const about = Object.assign(document.createElement('button'), { type: 'button', className: 'about', textContent: '?' });
        about.dataset.spell = spell;
        about.setAttribute('aria-label', `What ${SPELLS[spell].name} does`);
        const li = document.createElement('li');
        li.append(label, about);
        return li;
      }));
      const group = document.createElement('fieldset');
      group.append(Object.assign(document.createElement('legend'), { textContent: levelName(level) }), list);
      return [group];
    }));
  }
  for (const input of pick.querySelectorAll('input')) input.checked = has.includes(input.value);
}

/** The spells of the character on show: their own, those from elsewhere, and the lists to change them from. */
function showSpells(/** @type {ReturnType<typeof generate>} */ made) {
  const { spells, extras } = made;
  $('spells-part').hidden = !spells && extras.length === 0;
  $('own-spells').hidden = !spells;
  say('f-casting', spells ? `${spells.ability}. Spell attack ${spells.attack}, save DC ${spells.save}. ${spells.slots}.` : '');
  $('f-casting').hidden = !spells;

  if (spells) {
    listSpells('s-cantrips', spells.cantrips);
    listByLevel('s-prepared', spells.prepared);
    listByLevel('s-book', spells.book, ', not prepared');
    $('cantrips-name').hidden = $('s-cantrips').hidden = spells.cantrips.length === 0;
    $('book-name').hidden = $('s-book').hidden = spells.book.length === 0;
    keeper('spells').checked = spells.byHand;

    // The list to change them from: every spell on the class's list that can be cast yet.
    pickFrom('pick', spells.list, [...spells.cantrips, ...spells.prepared]);
    const counts = [
      ...(spells.allowed.cantrips ? [`${spells.cantrips.length} of ${spells.allowed.cantrips} cantrips`] : []),
      `${spells.prepared.length} of ${spells.allowed.prepared} prepared spells`,
    ];
    $('pick-count').textContent = `Chosen: ${counts.join(', ')}.`;
    const kind = `level ${made.level} ${made.kind.split(' ').pop()}`;
    $('spell-warning').textContent = [
      spells.cantrips.length !== spells.allowed.cantrips ? `A ${kind} has ${spells.allowed.cantrips} cantrips, not ${spells.cantrips.length}.` : '',
      spells.prepared.length !== spells.allowed.prepared ? `A ${kind} has ${spells.allowed.prepared} prepared spells, not ${spells.prepared.length}.` : '',
      spells.twice.length ? `Had already from elsewhere, so need not be chosen here: ${spells.twice.map((id) => SPELLS[id].name).join(', ')}.` : '',
    ].join(' ').trim();
  }

  // Spells from a subclass or a lineage: shown here. A lineage is changed above, with the species.
  const given = extras.filter((e) => !e.list);
  const key = given.map((e) => `${e.source}:${e.spells.join('.')}:${e.attack}`).join('|');
  if (shown['s-extras'] !== key) {
    shown['s-extras'] = key;
    $('s-extras').replaceChildren(...given.flatMap((extra) => {
      const list = Object.assign(document.createElement('ul'), { className: 'spells' });
      list.append(...extra.spells.map(spellEntry));
      return [
        Object.assign(document.createElement('h4'), { textContent: `From ${extra.source}` }),
        Object.assign(document.createElement('p'), { className: 'small', textContent: `${extra.ability}. Spell attack ${extra.attack}, save DC ${extra.save}. ${extra.note ?? ''}` }),
        list,
      ];
    }));
  }

  // Spells from the Magic Initiate feat, and its list to change them from.
  const feat = extras.find((e) => e.list);
  $('feat-spells').hidden = !feat;
  if (feat?.list) {
    say('feat-name', `From ${feat.source}`);
    say('feat-casting', `${feat.ability}. Spell attack ${feat.attack}, save DC ${feat.save}. ${feat.note}`);
    listSpells('s-feat', feat.spells);
    keeper('initiate').checked = feat.byHand;
    pickFrom('feat-pick', feat.list, feat.spells);
    const cantrips = feat.spells.filter((id) => SPELLS[id].level === 0).length, others = feat.spells.length - cantrips;
    $('feat-count').textContent = `Chosen: ${cantrips} of 2 cantrips, ${others} of 1 spell of level 1.`;
    $('feat-warning').textContent = [
      cantrips !== 2 ? `The feat gives 2 cantrips, not ${cantrips}.` : '',
      others !== 1 ? `The feat gives 1 spell of level 1, not ${others}.` : '',
      feat.twice.length ? `Had already from elsewhere, so need not be chosen here: ${feat.twice.map((id) => SPELLS[id].name).join(', ')}.` : '',
    ].join(' ').trim();
  }
}

/** @param {number} x @param {number} y */
function moveTo(x, y) {
  state.at = within(x, y);
  show();
}

/** Keep a part as given, or with nothing given let the ring choose it again. */
function keep(/** @type {string} */ part, /** @type {string | undefined} */ value) {
  const { [part]: _, ...rest } = /** @type {Record<string, string>} */ (state.kept);
  state.kept = keepable(value === undefined ? rest : { ...rest, [part]: value });
  show();
  toLink();
}

// The marker follows the pointer anywhere on the pad, except on a thing: that is a tap to hold it.
pad.addEventListener('pointerdown', (e) => {
  if (/** @type {Element} */ (e.target).closest('.thing')) return;
  e.preventDefault();
  pad.setPointerCapture(e.pointerId);
  marker.focus({ preventScroll: true });
  const follow = (/** @type {PointerEvent} */ ev) => {
    const box = pad.getBoundingClientRect();
    moveTo(((ev.clientX - box.left) / box.width - 0.5) / RING, ((ev.clientY - box.top) / box.height - 0.5) / RING);
  };
  follow(e);
  const stop = () => {
    pad.removeEventListener('pointermove', follow);
    pad.removeEventListener('pointerup', stop);
    pad.removeEventListener('pointercancel', stop);
    toLink();
  };
  pad.addEventListener('pointermove', follow);
  pad.addEventListener('pointerup', stop);
  pad.addEventListener('pointercancel', stop);
});

marker.addEventListener('keydown', (e) => {
  const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!by) return;
  e.preventDefault();
  moveTo(state.at[0] + by[0] * STEP, state.at[1] + by[1] * STEP);
  toLink();
});

pad.addEventListener('click', (e) => {
  const thing = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('.thing'));
  if (!thing) return;
  const id = /** @type {string} */ (thing.dataset.id);
  state.held = state.held.includes(id) ? state.held.filter((h) => h !== id) : [...state.held, id];
  thing.setAttribute('aria-pressed', String(state.held.includes(id)));
  toLink();
});

/*
 * Movement, for those who have not asked for less of it. When the ring is dealt anew the things
 * on it go up in a puff where they are, one after another, and new ones come out of the haze in
 * their places; a thing that is held slides round to where it now sits. (Tried and set aside,
 * 2026-12-05: sinking into the middle of the pot and rising out of it.) When the sheet turns to its next step
 * it slides away to one side and the next slides in from the other.
 */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sheet = /** @type {HTMLElement} */ (document.querySelector('.sheet'));
const middle = (/** @type {DOMRect} */ r) => [r.left + r.width / 2, r.top + r.height / 2];
/** A puff: swollen, blurred and gone. And the haze a new thing comes out of. */
const PUFF = { transform: 'scale(1.7)', opacity: 0, filter: 'blur(7px)' };
const HAZE = { transform: 'scale(0.55)', opacity: 0, filter: 'blur(5px)' };
let turning = false;
/**
 * Go to another state with the movement that suits it.
 * @param {(now: State) => State} to @param {{ ring?: boolean, sheet?: 1 | -1 }} how `sheet`: 1 onward, -1 back
 */
async function turn(to, how) {
  if (turning) return;
  if (calm.matches) { change(to); return; }
  turning = true;
  /** Where each thing was, to slide those that stay. @type {Map<string, number[]>} */
  const was = new Map();
  const leaving = [];
  if (how.ring) {
    const things = /** @type {HTMLElement[]} */ ([...pad.querySelectorAll('.thing')]);
    for (const thing of things) was.set(/** @type {string} */ (thing.dataset.id), middle(thing.getBoundingClientRect()));
    const going = things.filter((thing) => !state.held.includes(/** @type {string} */ (thing.dataset.id)));
    // The threads from the marker dissolve with the things they led to.
    leaving.push(lines.animate([{}, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).finished);
    leaving.push(...going.map((thing, i) => thing.animate([{}, PUFF], { duration: 260, delay: i * 30, easing: 'ease-out', fill: 'forwards' }).finished));
  }
  if (how.sheet) leaving.push(sheet.animate([{}, { opacity: 0, transform: `translateX(${-how.sheet * 3}rem)` }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished);
  await Promise.all(leaving);
  const held = state.held;
  change(to);
  if (how.ring) {
    lines.getAnimations().forEach((animation) => animation.cancel());
    lines.animate([{ opacity: 0 }, {}], { duration: 420, delay: 250, easing: 'ease-in', fill: 'backwards' });
    let risen = 0;
    for (const thing of /** @type {HTMLElement[]} */ ([...pad.querySelectorAll('.thing')])) {
      const from = was.get(/** @type {string} */ (thing.dataset.id));
      if (from && held.includes(/** @type {string} */ (thing.dataset.id))) {
        const [x, y] = middle(thing.getBoundingClientRect());
        thing.animate([{ transform: `translate(${from[0] - x}px, ${from[1] - y}px)` }, {}], { duration: 480, easing: 'ease-in-out' });
      } else {
        thing.animate([HAZE, {}], { duration: 380, delay: risen++ * 45, easing: 'ease-out', fill: 'backwards' });
      }
    }
  }
  if (how.sheet) {
    for (const lit of sheet.querySelectorAll('.changed')) lit.classList.remove('changed');
    sheet.getAnimations().forEach((animation) => animation.cancel());
    sheet.animate([{ opacity: 0, transform: `translateX(${how.sheet * 3}rem)` }, {}], { duration: 280, easing: 'ease-out' });
  }
  turning = false;
}

// The second pass. Who they are (class, species, background, ability scores) is kept as it stands, the ring is dealt
// anew with the marker in the middle, and from there it turns only the details.
/** The character as it was roughed out, to go back to. @type {State | null} */
let rough = null;
$('refine').addEventListener('click', () => {
  if (turning) return;
  rough = structuredClone(state);
  // Nothing is held over into the second pass: every thing sinks.
  state.held = [];
  // The press is at the foot of the sheet; the ring it changes is at the head of the page.
  $('ring-name').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
  turn((now) => ({
    ...now, pass: 2, at: [0, 0], ring: deal(newSeed(), [], now.ring),
    // The scores are part of who they are, so they are kept too, and the second pass leaves them be.
    kept: keepable({ ...now.kept, class: chosen.class, species: chosen.species, background: chosen.background, scores: chosen.scores, raise: chosen.raise }),
  }), { ring: true, sheet: 1 });
});
// Done: the whole sheet as it stands, to read. Back from it to refining; or on from it to the form.
const toTop = () => document.querySelector('.top')?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
$('done').addEventListener('click', () => { toTop(); turn((now) => ({ ...now, pass: 3 }), { sheet: 1 }); });
$('undone').addEventListener('click', () => { toTop(); turn((now) => ({ ...now, pass: 2 }), { sheet: -1 }); });
$('tweak').addEventListener('click', () => {
  state.pass = 2;
  state.plain = true;
  show();
  toLink();
  toTop();
});
// The sheet on paper, by the print stylesheet (`print.css`); and the character as a file in our format.
$('print').addEventListener('click', () => window.print());
$('save').addEventListener('click', () => {
  const [x, y] = state.at;
  const made = generate(blend(state.ring, pulls(x, y)), Math.hypot(x, y) / LIMIT, state.seed, state.kept, state.level);
  const character = toCharacter(made, recipe());
  const link = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([`${JSON.stringify(character, null, 2)}\n`], { type: 'application/json' })),
    download: fileName(character),
  });
  link.click();
  URL.revokeObjectURL(link.href);
  $('copied').textContent = `Saved as ${link.download}.`;
});
$('copy').addEventListener('click', async () => {
  toLink();
  try {
    await navigator.clipboard.writeText(location.href);
    $('copied').textContent = 'Link copied.';
  } catch {
    $('copied').textContent = 'Could not copy: the link is in the address bar.';
  }
});

// Back: as it was before, where that is still known; otherwise the three let go again.
$('unrefine').addEventListener('click', () => turn((now) => {
  if (rough) return { ...rough, plain: now.plain };
  const { class: _c, species: _s, background: _b, scores: _n, raise: _r, ...kept } = now.kept;
  return { ...now, pass: 1, kept };
}, { ring: !!rough, sheet: -1 }));

$('shuffle').addEventListener('click', () => turn((now) => ({ ...now, ring: deal(newSeed(), now.held, now.ring) }), { ring: true }));

// Choosing a part by hand keeps it; so does ticking Keep, which keeps whatever is on show.
for (const [part, list] of Object.entries(LISTS)) {
  // By name, but for the alignments, which have an order of their own.
  const entries = Object.entries(list);
  if (part !== 'alignment') entries.sort(([, a], [, b]) => a.name.localeCompare(b.name));
  control(part).append(...entries.map(([id, thing]) => new Option(thing.name, id)));
  control(part).addEventListener('change', () => keep(part, control(part).value));
}
for (const part of PARTS) {
  keeper(part).addEventListener('change', () => keep(part, keeper(part).checked ? chosen[part] : undefined));
}
// What a spell in that list does: the one overlay, filled for whichever was asked about.
const aboutSpell = /** @type {HTMLDialogElement} */ ($('spell-about'));
$('spells-part').addEventListener('click', (e) => {
  const id = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('.about'))?.dataset.spell;
  if (!id) return;
  const { facts, gist } = spellWords(id);
  $('about-name').textContent = SPELLS[id].name;
  $('about-facts').textContent = facts;
  $('about-gist').textContent = gist;
  aboutSpell.showModal();
});
// A click on the dark round it shuts it, where the browser does not do that itself.
aboutSpell.addEventListener('click', (e) => { if (e.target === aboutSpell) aboutSpell.close(); });

// The level: any from 1 to the top. The character is worked out again at it; nothing is rolled anew.
levelChoice.append(...Array.from({ length: TOP_LEVEL }, (_, i) => new Option(String(i + 1), String(i + 1))));
levelChoice.addEventListener('change', () => {
  state.level = Number(levelChoice.value);
  show();
  toLink();
});

// Spells: ticking Keep keeps those on show; ticking a spell in the list keeps exactly what is ticked.
keeper('spells').addEventListener('change', () => keep('spells', keeper('spells').checked ? chosen.spells : undefined));
$('change-spells').addEventListener('change', (e) => {
  if (!(e.target instanceof HTMLInputElement)) return;
  const ticked = [...$('change-spells').querySelectorAll('input:checked')].map((input) => /** @type {HTMLInputElement} */ (input).value);
  keep('spells', ticked.join('.') || undefined);
});

// The lineage and the feat's spells: the same again.
control('lineage').addEventListener('change', () => keep('lineage', control('lineage').value));
keeper('lineage').addEventListener('change', () => keep('lineage', keeper('lineage').checked ? chosen.lineage : undefined));
keeper('initiate').addEventListener('change', () => keep('initiate', keeper('initiate').checked ? chosen.initiate : undefined));
$('change-feat').addEventListener('change', (e) => {
  if (!(e.target instanceof HTMLInputElement)) return;
  const ticked = [...$('change-feat').querySelectorAll('input:checked')].map((input) => /** @type {HTMLInputElement} */ (input).value);
  keep('initiate', ticked.join('.') || undefined);
});

// Ability scores: six typed that make sense are kept as they are typed; the background's raises, as chosen.
const scoreInputs = ABILITIES.map((ability) => /** @type {HTMLInputElement} */ ($(`s-${ability}`)));
scoreInputs.forEach((input, i) => {
  input.addEventListener('input', () => {
    const typed = scoreInputs.map((each) => Number(each.value));
    if (scoreInputs.every((each) => each.value.trim()) && typed.every((n) => Number.isInteger(n) && n >= 3 && n <= 18)) keep('scores', typed.join('.'));
    // Said, not passed over in silence: what is typed is not used until all six make sense.
    else $('score-warning').textContent = 'Each score is a whole number from 3 to 18. What is typed is not used until all six are.';
  });
  input.addEventListener('blur', () => { input.value = chosen.scores.split('.')[i]; });
});
control('raise').addEventListener('change', () => keep('raise', control('raise').value));
// One tick keeps both the scores and what the background raises, or lets both go.
keeper('scores').addEventListener('change', () => {
  const { scores: _s, raise: _r, ...rest } = state.kept;
  state.kept = keepable(keeper('scores').checked ? { ...rest, scores: chosen.scores, raise: chosen.raise } : rest);
  show();
  toLink();
});

// Skills: ticking Keep keeps those on show; ticking a skill keeps exactly what is ticked, besides the background's.
keeper('skills').addEventListener('change', () => keep('skills', keeper('skills').checked ? chosen.skills : undefined));
$('skill-pick').addEventListener('change', () => {
  const ticked = [...$('skill-pick').querySelectorAll('input:checked:not(:disabled)')].map((input) => /** @type {HTMLInputElement} */ (input).value);
  keep('skills', ticked.join('.') || undefined);
});

// The origin feat of a species that gives one.
control('feat').append(...Object.entries(FEAT_CHOICES).map(([id, name]) => new Option(name, id)));
control('feat').addEventListener('change', () => keep('feat', control('feat').value));
keeper('feat').addEventListener('change', () => keep('feat', keeper('feat').checked ? chosen.feat : undefined));

// The ring put away or brought back; and, by hand, every choice let go to begin again.
for (const button of document.querySelectorAll('.to-form')) {
  button.addEventListener('click', () => {
    state.plain = !state.plain;
    show();
    toLink();
    // From the foot of the short sheet to the head of the whole one.
    if (button.id !== 'mode') $('who').scrollIntoView();
  });
}
$('afresh').addEventListener('click', () => change((now) => ({ ...now, kept: {} })));

// A name typed is kept as it is typed; an empty one hands the naming back to the ring.
control('name').addEventListener('input', () => keep('name', control('name').value.trim() || undefined));
control('name').addEventListener('blur', () => { control('name').value = chosen.name; });

drawRing();
show();
