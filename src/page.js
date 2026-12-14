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
import { ABILITIES, ABILITY_NAMES, POINT_COST, POINTS, SPECIES, CLASSES, BACKGROUNDS, ALIGNMENTS, WEAPONS, TOP_LEVEL } from './srd.js';
import { SPELLS } from './spells.js';
import { toCharacter, fileName } from './format.js';
import { roads } from './roads.js';
import { parse, serialize, recipe, make, step, added } from './state.js';
import { LIMIT, slotAngle, pulls, generate, FEAT_CHOICES, CHOICE_TABLES, ITEM_SLOTS, skillId } from './make.js';
import { artOf } from './art.js';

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
const FIELDS = ['speciesTraits', 'subclass', 'tool', 'alignmentGist', 'hitPoints', 'armorClass', 'speed', 'initiative', 'passive', 'saves', 'skills', 'otherSkills', 'senses', 'resistances', 'weaponDetail', 'armor', 'feats', 'features', 'play', 'kit'];
/** What can be chosen by hand and kept: the name, typed; the rest, from a list. */
const PARTS = /** @type {const} */ (['name', 'species', 'class', 'background', 'alignment', 'weapon']);
const LISTS = { species: SPECIES, class: CLASSES, background: BACKGROUNDS, alignment: ALIGNMENTS, weapon: WEAPONS };
const control = (/** @type {string} */ part) => /** @type {HTMLInputElement | HTMLSelectElement} */ ($(`k-${part}`));
const keeper = (/** @type {string} */ part) => /** @type {HTMLInputElement} */ ($(`keep-${part}`));

const levelChoice = /** @type {HTMLSelectElement} */ ($('level'));
const alsoClass = /** @type {HTMLSelectElement} */ ($('also-class')), alsoLevel = /** @type {HTMLSelectElement} */ ($('also-level'));
const newSeed = () => Math.floor(Math.random() * 2 ** 32);

/** All that decides the character. What changes it is in `state.js`; this file reads what was done and draws what follows. @type {import('./state.js').State} */
let state = parse(location.hash.slice(1));
/** @type {{ state: State, label: string }[]} */
let before = [];
/** @type {Record<string, string>} */
let shown = {};
/** The choices of the character on show, kept or not. @type {Record<string, string>} */
let chosen = {};
let label = '';

function toLink() {
  history.replaceState(null, '', `#${serialize(state)}`);
}

/** Do something: go to the state that follows, show it, and put it in the link. @param {import('./state.js').Action} action */
function act(action) {
  state = step(state, action);
  show();
  toLink();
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

/** A thing's picture (`art/`), its lines in the color of the text; where it has none, the room for one. Only to look at: the name is beside it. */
function art(/** @type {'weapons' | 'armor'} */ kind, /** @type {string} */ id, /** @type {HTMLElement} */ el = document.createElement('span')) {
  const src = artOf(kind, id);
  el.className = src ? 'art' : 'art none';
  el.setAttribute('aria-hidden', 'true');
  el.style.maskImage = el.style.webkitMaskImage = src ? `url("${src}")` : '';
  return el;
}
/** One of a list to choose from, with its picture before its name (seen where the browser lets the page draw the open list; elsewhere only the name is). */
function pictured(/** @type {'weapons' | 'armor'} */ kind, /** @type {string} */ name, /** @type {string} */ id) {
  const option = new Option('', id);
  option.append(art(kind, id), name);
  return option;
}
/** The list of what each thing is, beside a list to choose from, is put away where there are only two to choose from: what the one chosen is, is said already. */
function fewToSay(/** @type {HTMLElement} */ list, /** @type {number} */ count) {
  list.closest('dd')?.querySelector(':scope > .what')?.toggleAttribute('hidden', count <= 2);
}
/** The picture of what a list has chosen, beside what is said of it (or before the list, where nothing is said). */
function artBeside(/** @type {HTMLElement} */ list, /** @type {'weapons' | 'armor'} */ kind, /** @type {string} */ id) {
  const says = list.closest('dd')?.querySelector(':scope > .says');
  const was = (says ?? list.parentElement)?.querySelector(':scope > .art');
  if (was instanceof HTMLElement) art(kind, id, was);
  else if (says) says.prepend(art(kind, id));
  else list.before(art(kind, id));
  says?.classList.toggle('pictured', !!artOf(kind, id));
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

/** The scores, the skills and the origin feat of the character on show, and what there is to say of each. */
function showByHand(/** @type {ReturnType<typeof generate>} */ made) {
  const { scoring, skillChoice, feat } = made;
  for (const ability of ABILITIES) say(`s-${ability}`, String(scoring.base[ability]));
  // What the background adds, beside each of the three abilities it may raise.
  const adds = added(made.chosen.raise);
  for (const ability of ABILITIES) {
    const choice = /** @type {HTMLSelectElement} */ ($(`r-${ability}`)), may = scoring.raisable.includes(ability);
    choice.hidden = !may;
    $(`r-none-${ability}`).hidden = may;
    choice.value = String(adds[ability] ?? 0);
  }
  keeper('scores').checked = scoring.byHand || scoring.raiseByHand;
  // The six scores, set in the way chosen: the array or the dice given out among the abilities; or points spent.
  const { method, base, cost } = scoring;
  $('change-scores').dataset.method = method;
  for (const radio of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('input[name="method"]'))) radio.checked = radio.value === method;
  const pool = ABILITIES.map((a) => base[a]).sort((a, b) => b - a);
  const left = cost === null ? null : POINTS - cost;
  for (const ability of ABILITIES) {
    const choice = /** @type {HTMLSelectElement} */ ($(`a-${ability}`));
    if (choice.dataset.pool !== pool.join()) {
      choice.dataset.pool = pool.join();
      choice.replaceChildren(...pool.map((score) => new Option(String(score), String(score))));
    }
    choice.value = String(base[ability]);
    $(`b-${ability}`).textContent = String(base[ability]);
    const [lower, raise] = /** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll(`.by-buy button[data-ability="${ability}"]`));
    const next = POINT_COST[/** @type {keyof typeof POINT_COST} */ (base[ability] + 1)] - POINT_COST[/** @type {keyof typeof POINT_COST} */ (base[ability])];
    lower.disabled = base[ability] <= 8;
    raise.disabled = base[ability] >= 15 || left === null || next > left;
    raise.title = raise.disabled ? '' : `Costs ${next} ${next === 1 ? 'point' : 'points'}`;
    say(`t-${ability}`, made.abilities[ability]);
  }
  $('score-count').textContent = method === 'buy' ? (left === null ? '' : `Points left: ${left} of ${POINTS}.`)
    : method === 'array' ? '' : `Rolled or typed: ${pool.join(', ')}.`;
  $('score-warning').textContent = method === 'array' && !scoring.array ? 'These are not the standard array: 15, 14, 13, 12, 10 and 8, each once.'
    : method === 'buy' && cost === null ? 'A score below 8 or above 15 cannot be bought with points.'
      : method === 'buy' && /** @type {number} */ (left) < 0 ? `Point buy spends ${POINTS} points, and these cost ${cost}.` : '';

  // Ability Score Improvements: a row for each, by the level it came at, with where its two points went.
  const { improvements, boon } = made;
  $('improve-part').hidden = improvements.levels.length === 0;
  // (Made again when the levels change, or the feats that may be had in place of one: a Fighting Style feat is for some classes only.)
  // (With two classes, each is named for the class it came of.)
  const improveAt = improvements.levels.map((level, n) => (made.multiclass ? `${improvements.of[n]} ${level}` : `Level ${level}`));
  const improveKey = `${improveAt.join()}|${improvements.feats.map((feat) => feat.id).join()}`;
  if (shown.improvedAt !== improveKey) {
    shown.improvedAt = improveKey;
    $('improve-list').replaceChildren(...improvements.levels.map((level, n) => {
      const li = document.createElement('li');
      li.append(Object.assign(document.createElement('span'), { className: 'at', textContent: improveAt[n] }), ...[0, 1].flatMap((half) => {
        const choice = Object.assign(document.createElement('select'), { id: `i-${n}-${half}`, className: 'rise' });
        choice.setAttribute('aria-label', `Improvement at ${improveAt[n].toLowerCase().replace(/^level/, 'level')}: the ${half ? 'second' : 'first'} point goes to`);
        choice.setAttribute('aria-describedby', 'improve-help');
        // The first of the two may be a feat in place of the improvement. Grappler has a point of its own, which the second says;
        // any other is the whole of it, and the second then says so and cannot be changed.
        choice.append(...ABILITIES.map((ability) => new Option(ABILITY_NAMES[ability], ability)), ...(half
          ? [Object.assign(new Option('nothing: the feat is all of it', 'feat'), { hidden: true })]
          : [new Option('Grappler (a feat, in its place)', 'grappler'), ...improvements.feats.map((feat) => new Option(`${feat.name} (a ${feat.style ? 'Fighting Style ' : ''}feat, in its place)`, feat.id))]));
        return [half ? ' and ' : ' ', '+1 ', choice];
      }));
      return li;
    }));
  }
  improvements.levels.forEach((_, n) => [0, 1].forEach((half) => {
    const choice = /** @type {HTMLSelectElement} */ ($(`i-${n}-${half}`)), to = improvements.points[n * 2 + half];
    // A point with nowhere to go (every score at 20 already) shows no ability.
    choice.value = to ?? '';
    if (half) choice.disabled = to === 'feat';
  }));
  $('improve-warning').textContent = [improvements.lost ? `${improvements.lost} ${improvements.lost === 1 ? 'point was' : 'points were'} put on a score already at 20, and lost.` : '', ...improvements.amiss].join(' ').trim();
  // Hit points rolled, level by level.
  say('hp-rolls', made.hp.rolls.join(' '));
  $('hp-warning').textContent = !made.hp.wrong.length ? '' : new Set(made.hp.dice).size > 1 ? `More than that level’s die can show: ${made.hp.wrong.join(' and ')}. (The first class’s levels come first, then the second’s.)` : `A d${made.hp.die} cannot show ${made.hp.wrong.join(' or ')}.`;

  // The Epic Boon, at level 19: which, and where its one point goes (only where the boon allows).
  $('boon-part').hidden = !boon;
  if (boon) {
    const which = boon.options.map((option) => option.id).join();
    if (shown.boons !== which) {
      shown.boons = which;
      control('boon').replaceChildren(...boon.options.map((option) => new Option(option.name, option.id)));
    }
    control('boon').value = boon.id;
    const may = boon.options.find((option) => option.id === boon.id)?.raise ?? ABILITIES;
    if (shown.boonMay !== may.join()) {
      shown.boonMay = may.join();
      control('boon-to').replaceChildren(...may.map((ability) => new Option(ABILITY_NAMES[/** @type {keyof typeof ABILITY_NAMES} */ (ability)], ability)));
    }
    control('boon-to').value = boon.to;
    // An Ability Score Improvement taken in its place has a second point.
    $('boon-second').hidden = !boon.to2;
    if (!control('boon-to2').options.length) control('boon-to2').replaceChildren(...ABILITIES.map((ability) => new Option(ABILITY_NAMES[ability], ability)));
    if (boon.to2) control('boon-to2').value = boon.to2;
    $('boon-warning').textContent = boon.options.find((option) => option.id === boon.id)?.two || boon.id !== 'grappler' ? '' : improvements.amiss.join(' ');
    say('d-boon', about('boon', boon.id));
  }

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

/**
 * The further choices (`choices.js`): a row of the sheet for each that this character has, with what
 * there is to choose from and what is chosen. The rows themselves, and the words for what each thing
 * is, are in the page already (`scripts/make-choices.mjs`).
 */
function showPicks(/** @type {ReturnType<typeof generate>} */ made) {
  for (const id of Object.keys(CHOICE_TABLES)) {
    const pick = made.picks.find((each) => each.id === id);
    $(`pick-name-${id}`).hidden = $(`pick-${id}`).hidden = !pick;
    if (!pick) continue;
    const place = $(`p-${id}`);
    // What is chosen and not open to this character is listed too, so that it can be let go.
    const listed = [...pick.options, ...pick.chosen.filter((each) => !pick.options.some((option) => option.id === each)).map((each) => ({ id: each, name: pick.names[pick.chosen.indexOf(each)] }))];
    // (The names too: a weapon's is given with this character's numbers, which change.)
    const key = listed.map((option) => `${option.id} ${option.name}`).join();
    const amiss = [
      pick.chosen.length !== pick.count ? `This character has ${pick.count}, not ${pick.chosen.length}.` : '',
      pick.wrong.length ? `Not open to this character as they stand: ${pick.wrong.map((each) => pick.names[pick.chosen.indexOf(each)]).join(', ')}.` : '',
    ].join(' ').trim();
    if (place instanceof HTMLSelectElement) {
      if (shown[`p-${id}`] !== key) {
        shown[`p-${id}`] = key;
        place.replaceChildren(...listed.map((option) => (id === 'armor' || id === 'shield' ? pictured('armor', option.name, option.id) : new Option(option.name, option.id))));
      }
      place.value = pick.chosen[0] ?? '';
      fewToSay(place, listed.length);
      if (id === 'armor' || id === 'shield') artBeside(place, 'armor', pick.chosen[0] ?? '');
      // (What a magic item is, is in one list for all the places for one.)
      say(`d-${id}`, about(id in ITEM_SLOTS ? 'items' : id, pick.chosen[0] ?? ''));
    } else {
      if (shown[`p-${id}`] !== key) {
        shown[`p-${id}`] = key;
        place.replaceChildren(...listed.map((option) => {
          const label = Object.assign(document.createElement('label'), { className: 'check' });
          label.append(Object.assign(document.createElement('input'), { type: 'checkbox', value: option.id }), ...(id === 'carried' ? [art('weapons', option.id)] : []), ` ${option.name}`);
          const li = document.createElement('li');
          li.append(label);
          return li;
        }));
      }
      for (const input of place.querySelectorAll('input')) input.checked = pick.chosen.includes(input.value);
      // Every language known is said, not only those chosen; and every weapon with its numbers.
      say(`f-pick-${id}`, id === 'languages' ? made.languages : id === 'carried' ? made.weapons : pick.names.join(', '));
      $(`c-${id}`).textContent = `Chosen: ${pick.chosen.length} of ${pick.count}.`;
    }
    $(`w-${id}`).textContent = amiss;
    /** @type {HTMLInputElement} */ ($(`keep-${id}`)).checked = pick.byHand;
  }
  say('f-tools', made.tools);
}

/** Work the character out from the state and show it. */
function show() {
  // Done (pass 3, and not being changed by hand): the whole sheet, to read and not to change.
  const done = state.pass === 3 && !state.plain;
  // The finished sheet is on paper as soon as it is on the screen.
  if (done) road?.draw();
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

  const made = make(state);
  levelChoice.value = String(state.level);
  chosen = made.chosen;
  // A second class: which, and how many of the levels are in it. Asked for where there cannot be one, it is said why.
  const [alsoAsked] = (state.kept.also ?? '').split('.');
  alsoClass.value = made.multiclass?.id ?? '';
  for (const option of alsoClass.options) option.disabled = option.value === made.chosen.class;
  for (const option of alsoLevel.options) option.hidden = option.disabled = Number(option.value) >= made.level;
  alsoLevel.value = String(made.multiclass?.level ?? 1);
  alsoLevel.disabled = !made.multiclass;
  $('also-warning').textContent = made.multiclass ? [`${CLASSES[made.chosen.class].name} ${made.multiclass.first}, ${made.multiclass.name} ${made.multiclass.level}.`, ...made.multiclass.wrong].join(' ')
    : !alsoAsked ? '' : alsoAsked === made.chosen.class ? 'The second class is the first one over again: it is left out.' : 'A second class needs a level of 2 or more.';
  label = `${made.name}, ${made.kind}`;
  say('line', made.line);
  say('f-summary', `${SPECIES[made.chosen.species].name} ${made.raw.classes.map((/** @type {{ name: string }} */ each) => each.name.toLowerCase()).join(' and ')}, ${BACKGROUNDS[made.chosen.background].name.toLowerCase()}, level ${made.level}.`);
  for (const part of PARTS) {
    say(`k-${part}`, made.chosen[part]);
    keeper(part).checked = part in state.kept;
  }
  for (const field of FIELDS) say(`f-${field}`, made[field]);
  // A species, a class and a background are said as the SRD says them, with their tables: a copy of what the page holds for the one chosen.
  for (const part of ['species', 'class', 'background']) {
    if (shown[`d-${part}`] === made.chosen[part]) continue;
    shown[`d-${part}`] = made.chosen[part];
    const whole = document.querySelector(`#about-${part} [data-id="${made.chosen[part]}"]`)?.nextElementSibling?.cloneNode(true);
    $(`d-${part}`).replaceChildren(...(whole ? whole.childNodes : []));
  }
  showByHand(made);
  showPicks(made);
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
    fewToSay(control('lineage'), lineage.options.length);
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
  artBeside(control('weapon'), 'weapons', made.chosen.weapon);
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
  const { extras } = made;
  $('spells-part').hidden = !made.spells && extras.length === 0;
  // A class's own, and a second class's in the same way below it (every id there ends in 2). With two, each is named.
  for (const [spells, n] of /** @type {const} */ ([[made.spells, ''], [made.spells2, '2']])) {
    const of = spells ? made.raw.classes.find((/** @type {{ id: string }} */ each) => each.id === spells.classId) : null;
    $(`own-spells${n}`).hidden = !spells;
    say(`f-casting${n}`, spells ? `${made.spells2 ? `${of.name}: ` : ''}${spells.ability}. Spell attack ${spells.attack}, save DC ${spells.save}. ${spells.slots}.` : '');
    $(`f-casting${n}`).hidden = !spells;
    if (!spells) continue;
    listSpells(`s-cantrips${n}`, spells.cantrips);
    listByLevel(`s-prepared${n}`, spells.prepared);
    listByLevel(`s-book${n}`, spells.book, ', not prepared');
    $(`cantrips-name${n}`).hidden = $(`s-cantrips${n}`).hidden = spells.cantrips.length === 0;
    $(`book-name${n}`).hidden = $(`s-book${n}`).hidden = spells.book.length === 0;
    keeper(`spells${n}`).checked = spells.byHand;

    // The list to change them from: every spell on the class's list that can be cast yet.
    pickFrom(`pick${n}`, spells.list, [...spells.cantrips, ...spells.prepared]);
    const counts = [
      ...(spells.allowed.cantrips ? [`${spells.cantrips.length} of ${spells.allowed.cantrips} cantrips`] : []),
      `${spells.prepared.length} of ${spells.allowed.prepared} prepared spells`,
    ];
    $(`pick-count${n}`).textContent = `Chosen: ${counts.join(', ')}.`;
    const kind = `level ${of.level} ${of.name.toLowerCase()}`;
    $(`spell-warning${n}`).textContent = [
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
  state = step(state, { type: 'move', at: [x, y] });
  show();
}

/** Keep a part as given, or with nothing given let the ring choose it again. */
const keep = (/** @type {string} */ part, /** @type {string | undefined} */ value) => act({ type: 'keep', part, value });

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
  state = step(state, { type: 'hold', id });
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
  state = { ...state, held: [] };
  // The press is at the foot of the sheet; the ring it changes is at the head of the page.
  $('ring-name').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
  turn((now) => step(now, { type: 'refine', seed: newSeed() }), { ring: true, sheet: 1 });
});
// Done: the whole sheet as it stands, to read. Back from it to refining; or on from it to the form.
const toTop = () => document.querySelector('.top')?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
$('done').addEventListener('click', () => { toTop(); turn((now) => step(now, { type: 'done' }), { sheet: 1 }); });
$('undone').addEventListener('click', () => { toTop(); turn((now) => step(now, { type: 'undone' }), { sheet: -1 }); });
$('tweak').addEventListener('click', () => {
  act({ type: 'tweak' });
  toTop();
});
// The sheet on paper (`sheet.js`, drawn from the character as a file, and `print.css`); and the character as a file in our format.
$('print').addEventListener('click', () => window.print());
$('save').addEventListener('click', async () => {
  // What each spell does, whole: a quarter of a megabyte, so fetched only now that a file is asked for.
  const { SPELL_TEXT } = await import('./spell-text.js');
  const character = toCharacter(make(state), recipe(state), `${location.origin}${location.pathname}#${serialize(state)}`, SPELL_TEXT);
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
$('unrefine').addEventListener('click', () => turn((now) => step(now, { type: 'rough', was: rough }), { ring: !!rough, sheet: -1 }));

$('shuffle').addEventListener('click', () => turn((now) => step(now, { type: 'shuffle', seed: newSeed() }), { ring: true }));

// Choosing a part by hand keeps it; so does ticking Keep, which keeps whatever is on show.
for (const [part, list] of Object.entries(LISTS)) {
  // By name, but for the alignments, which have an order of their own.
  const entries = Object.entries(list);
  if (part !== 'alignment') entries.sort(([, a], [, b]) => a.name.localeCompare(b.name));
  control(part).append(...entries.map(([id, thing]) => (part === 'weapon' ? pictured('weapons', thing.name, id) : new Option(thing.name, id))));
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
// A second class: none, or one of the others; and how many of the levels are in it (one to begin with).
alsoClass.append(new Option('None', ''), ...Object.entries(CLASSES).map(([id, cls]) => new Option(cls.name, id)));
alsoLevel.append(...Array.from({ length: TOP_LEVEL - 1 }, (_, i) => new Option(String(i + 1), String(i + 1))));
alsoClass.addEventListener('change', () => keep('also', alsoClass.value ? `${alsoClass.value}.${alsoLevel.value || 1}` : undefined));
alsoLevel.addEventListener('change', () => keep('also', alsoClass.value ? `${alsoClass.value}.${alsoLevel.value}` : undefined));
levelChoice.addEventListener('change', () => {
  act({ type: 'level', level: Number(levelChoice.value) });
});

// Spells: ticking Keep keeps those on show; ticking a spell in the list keeps exactly what is ticked.
// (And the same for a second class that casts: `spells2`.)
for (const part of ['spells', 'spells2']) {
  keeper(part).addEventListener('change', () => keep(part, keeper(part).checked ? chosen[part] : undefined));
  $(`change-${part}`).addEventListener('change', (e) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    const ticked = [...$(`change-${part}`).querySelectorAll('input:checked')].map((input) => /** @type {HTMLInputElement} */ (input).value);
    keep(part, ticked.join('.') || undefined);
  });
}

// The lineage and the feat's spells: the same again.
control('lineage').addEventListener('change', () => keep('lineage', control('lineage').value));
keeper('lineage').addEventListener('change', () => keep('lineage', keeper('lineage').checked ? chosen.lineage : undefined));
keeper('initiate').addEventListener('change', () => keep('initiate', keeper('initiate').checked ? chosen.initiate : undefined));
$('change-feat').addEventListener('change', (e) => {
  if (!(e.target instanceof HTMLInputElement)) return;
  const ticked = [...$('change-feat').querySelectorAll('input:checked')].map((input) => /** @type {HTMLInputElement} */ (input).value);
  keep('initiate', ticked.join('.') || undefined);
});

// Ability scores, three ways (what each does to the scores is in `state.js`).
for (const radio of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('input[name="method"]'))) {
  radio.addEventListener('change', () => {
    $('dice').replaceChildren();
    act({ type: 'method', method: radio.value });
  });
}
// A score chosen for an ability changes places with the ability that had it.
$('change-scores').addEventListener('change', (e) => {
  const choice = e.target;
  if (choice instanceof HTMLSelectElement && choice.classList.contains('by-pool')) act({ type: 'score', ability: /** @type {string} */ (choice.dataset.ability), value: Number(choice.value) });
});
// Point buy: a step down or up.
$('change-scores').addEventListener('click', (e) => {
  const button = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('.by-buy button'));
  if (button) act({ type: 'buy', ability: /** @type {string} */ (button.dataset.ability), by: Number(button.dataset.step) });
});
// Rolling: four dice for each score, the lowest left out. The dice are shown and not kept; only the six scores are.
$('roll').addEventListener('click', () => {
  const rolls = Array.from({ length: 6 }, () => Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => b - a));
  $('dice').replaceChildren(...rolls.map((dice) => {
    const li = document.createElement('li');
    const out = Object.assign(document.createElement('s'), { textContent: String(dice[3]) });
    li.append(`${dice.slice(0, 3).join(', ')}, `, out, Object.assign(document.createElement('span'), { className: 'unseen', textContent: ' (left out)' }),
      ' = ', Object.assign(document.createElement('strong'), { textContent: String(dice[0] + dice[1] + dice[2]) }));
    return li;
  }));
  act({ type: 'rolled', values: rolls.map((dice) => dice[0] + dice[1] + dice[2]) });
});

// Scores typed (dice rolled at the table): six that make sense are kept as they are typed; the background's raises, as chosen.
const scoreInputs = ABILITIES.map((ability) => /** @type {HTMLInputElement} */ ($(`s-${ability}`)));
scoreInputs.forEach((input, i) => {
  input.addEventListener('input', () => {
    const typed = scoreInputs.map((each) => Number(each.value));
    if (scoreInputs.every((each) => each.value.trim()) && typed.every((n) => Number.isInteger(n) && n >= 3 && n <= 18)) act({ type: 'typed', values: typed });
    // Said, not passed over in silence: what is typed is not used until all six make sense.
    else $('score-warning').textContent = 'Each score is a whole number from 3 to 18. What is typed is not used until all six are.';
  });
  input.addEventListener('blur', () => { input.value = chosen.scores.split('.')[i]; });
});
for (const ability of ABILITIES) {
  $(`r-${ability}`).addEventListener('change', (e) => {
    e.stopPropagation();
    act({ type: 'raise', ability, to: Number(/** @type {HTMLSelectElement} */ ($(`r-${ability}`)).value) });
  });
}
// Ability Score Improvements: every point as it now stands in the rows, in order. And the boon with where its point goes.
$('improve-list').addEventListener('change', (e) => {
  e.stopPropagation();
  const points = /** @type {HTMLSelectElement[]} */ ([...$('improve-list').querySelectorAll('select')]).map((choice) => choice.value).filter(Boolean);
  keep('rises', points.join('.') || undefined);
});
for (const part of ['boon', 'boon-to', 'boon-to2']) {
  control(part).addEventListener('change', (e) => {
    e.stopPropagation();
    keep('boon', [control('boon').value, control('boon-to').value, ...($('boon-second').hidden ? [] : [control('boon-to2').value])].join('.'));
  });
}
// Hit points rolled: the numbers typed, whatever is between them.
$('hp-rolls').addEventListener('change', (e) => {
  e.stopPropagation();
  keep('hp', (/** @type {HTMLInputElement} */ (e.target).value.match(/\d+/g) ?? []).join('.') || undefined);
});
// One tick keeps the scores and all that raises them, or lets them go.
keeper('scores').addEventListener('change', () => {
  act({ type: 'keepScores', on: keeper('scores').checked });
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
    act({ type: 'form' });
    // From the foot of the short sheet to the head of the whole one.
    if (button.id !== 'mode') $('who').scrollIntoView();
  });
}
$('afresh').addEventListener('click', () => change((now) => step(now, { type: 'afresh' })));

// The roads in and out that are not the ring: a file opened, a character kept, the way back to a table (`roads.js`).
const pageUrl = () => `${location.origin}${location.pathname}#${serialize(state)}`;
/** @type {ReturnType<typeof roads> | undefined} */
var road = roads({
  state: () => state,
  file: (texts) => toCharacter(make(state), recipe(state), pageUrl(), texts),
  open: (other) => { act({ type: 'open', state: other }); toTop(); },
  // From a table, to change one thing: the form, at that thing.
  at: (place) => {
    act({ type: 'tweak' });
    const where = place === 'level' ? levelChoice : $('spells-part');
    where.scrollIntoView();
    if (place === 'level') levelChoice.focus();
  },
});
if (state.pass === 3 && !state.plain) road.draw();

// The further choices: one chosen from a list; or several ticked, which keeps exactly what is ticked; or Keep, which keeps what is on show.
sheet.addEventListener('change', (e) => {
  const el = e.target;
  if (el instanceof HTMLSelectElement && el.dataset.pick) keep(el.dataset.pick, el.value);
  else if (el instanceof HTMLInputElement && el.dataset.keepPick) act({ type: 'keepShown', part: el.dataset.keepPick, on: el.checked });
  else if (el instanceof HTMLInputElement) {
    const list = /** @type {HTMLElement | null} */ (el.closest('ul[data-pick]'));
    if (list) keep(/** @type {string} */ (list.dataset.pick), [...list.querySelectorAll('input:checked')].map((input) => /** @type {HTMLInputElement} */ (input).value).join('.') || undefined);
  }
});

// A name typed is kept as it is typed; an empty one hands the naming back to the ring.
control('name').addEventListener('input', () => keep('name', control('name').value.trim() || undefined));
control('name').addEventListener('blur', () => { control('name').value = chosen.name; });

drawRing();
show();
