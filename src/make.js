/**
 * A character from a point on a ring of objects. Pure: no DOM, and the same
 * ring, point and seed always give the same character.
 *
 * The ring has its center at (0, 0) and the objects on the circle of radius 1,
 * the first at the top and the rest clockwise. Each object pulls on the point,
 * harder the nearer it is, and not at all beyond REACH (so the far side of the
 * ring has no say). The pulls blend the objects' leanings into one, and every
 * choice is whatever leans most the same way.
 */

import {
  ABILITIES, ABILITY_NAMES, ARRAY, POINT_COST, POINTS, SKILLS, SKILL_ABILITY, SPECIES, CLASSES, BACKGROUNDS, ALIGNMENTS, ARMOR, ARMOR_KINDS, SHIELD, WEAPONS, ORIGIN_FEATS, trained, weaponProperties, gearIn,
  CASTING, INITIATE_LISTS, LINEAGES, TOP_LEVEL, proficiency, STARTING_ITEMS, ANY_GEAR_FROM,
  at, ATTACKS, SWIFT, RAGES, RAGE_DAMAGE, INSPIRATION_DIE, CHANNEL, WILD_SHAPES, SECOND_WINDS, ACTION_SURGES, MARTIAL_ARTS, FAVORED_ENEMY,
  INVOCATIONS, CRITICAL, CAPSTONE, FIGHTING_STYLE_AT, BOONS, GRAPPLER_NEEDS, SUBCLASS_SPELLS, FEATURE_SPELLS, ARCANUM_AT, LANDS, KITS, KITS_B, MULTICLASS, HALF_CASTERS,
} from './srd.js';
import {
  DRAGONS, GIFTS, SIZES, STYLES, STRIKES, FURIES, AFFINITIES, MINDS, PREY, TACTICS, KIT_CHOICES, BLASTS, SPEARS, ITEM_ROLLS, MASTERIES, WEAPON_MASTERY, LANGUAGES, GAMING_SETS, INSTRUMENTS, ARTISANS_TOOLS, ORDERS, METAMAGIC, INVOCATIONS as INVOCATION_LIST,
  EXPERTISE, SCHOLAR, MASTERY_COUNT, METAMAGIC_COUNT, MORE_LANGUAGES, CLASS_LANGUAGES, CLASS_TOOLS, DRAGON_LEAN, GIFT_LEAN, ORDER_LEAN, SPECIES_TONGUE,
} from './choices.js';
import { LEVELS } from './levels.js';
import { SPELLS } from './spells.js';
import { ITEMS } from './items.js';
import { spellLean, LINEAGE_LEAN, BOON_LEAN, LAND_LEAN } from './spell-lean.js';

/** Every spell's leaning, worked out once. */
const SPELL_LEAN = Object.fromEntries(Object.entries(SPELLS).map(([id, spell]) => [id, spellLean(id, spell)]));
import {
  LEANINGS, BAG, SPECIES_LEAN, CLASS_LEAN, BACKGROUND_LEAN, ALIGNMENT_LEAN, ABILITY_LEAN, SKILL_LEAN, WEAPON_LEAN, FEAT_LEAN, ADJECTIVES, ENDINGS, NAMES,
} from './flavor.js';

export const SLOTS = 8;
/** How far the point may go from the center: short of the objects themselves. */
export const LIMIT = 0.82;
const REACH = 1.3;
/** How much a new seed may sway a close call. */
const SWAY = 0.06;

/** @typedef {Record<string, number>} Lean */

/** A skill's name as it goes in a link. @param {string} name */
export const skillId = (name) => name.toLowerCase().replaceAll(' ', '-');
const SKILL_OF = Object.fromEntries(SKILLS.map((name) => [skillId(name), name]));
/** A feat's name as it goes in a link. @param {string} name */
export const featId = (name) => name.toLowerCase().replace(/[()]/g, '').replaceAll(' ', '-');
/** The origin feats there are to choose from, by id: Magic Initiate once for each of its lists. @type {Record<string, string>} */
export const FEAT_CHOICES = Object.fromEntries(
  ORIGIN_FEATS.flatMap((feat) => (feat === 'Magic Initiate' ? INITIATE_LISTS.map((id) => `Magic Initiate (${CLASSES[id].name})`) : [feat]))
    .map((name) => [featId(name), name]),
);

/**
 * The further choices (`choices.js`), by the name each has in a link, with what there is to choose
 * from in each: an id to a thing with a name. A choice kept by hand is ids from its table, joined by dots.
 * @type {Record<string, Record<string, { name: string, gist?: string }>>}
 */
const LOW_SPELLS = Object.fromEntries(Object.entries(SPELLS).filter(([, spell]) => spell.level <= 1 && INITIATE_LISTS.some((list) => spell.classes.includes(list)))
  .sort(([, a], [, b]) => a.level - b.level || a.name.localeCompare(b.name)).map(([id, spell]) => [id, { name: `${spell.name} (${spell.level ? 'level 1' : 'cantrip'})` }]));
const WIZARD_SPELLS = Object.entries(SPELLS).filter(([, spell]) => spell.level >= 1 && spell.classes.includes('wizard')).sort(([, a], [, b]) => a.level - b.level || a.name.localeCompare(b.name));
/** What an armor comes to, as the Armor table says it. @param {Record<string, any>} a */
const armorClassOf = (a) => `AC ${a.base}${a.dex === Infinity ? ' + Dex modifier' : a.dex ? ` + Dex modifier (max ${a.dex})` : ''}`;
/**
 * The feats that may be had in place of an Ability Score Improvement, besides Grappler, by the id each has in a link's `rises`
 * ("or another feat of your choice for which you qualify"): the Origin feats, which need nothing, and the Fighting Style feats,
 * which need the Fighting Style feature. With Grappler and the improvement itself they are every feat of the SRD but the boons.
 * One fills the whole improvement, and gives no point: in `rises` it is its id, and then `feat` where the second point would be.
 * @type {Record<string, { name: string, style?: boolean }>}
 */
export const RISE_FEATS = {
  ...Object.fromEntries(Object.entries(FEAT_CHOICES).map(([id, name]) => [id, { name }])),
  ...Object.fromEntries(Object.entries(STYLES).filter(([, style]) => !('of' in style)).map(([id, style]) => [id, { name: style.name, style: true }])),
};
/** The most letters of a name that are kept: what every reader takes of a name to show (`format.html`). */
export const NAME_MOST = 200;
/** The most weapons carried that are given attacks: a file's rolls have a limit (`format.html`). */
export const MOST_CARRIED = 10;
/** The magic items of a rarity, as a table to choose from: what each is, is the SRD's words (with … where it says more). @param {string} rarity */
const itemsOf = (rarity) => Object.fromEntries(Object.entries(ITEMS).filter(([, item]) => item.rarity === rarity).map(([id, item]) => [id, { name: item.name, gist: `${item.kind}${item.attune ? ` (Requires Attunement${item.attune === true ? '' : ` by a ${item.attune === 'spellcaster' ? 'Spellcaster' : item.attune.join(' or ')}`})` : ''}. ${item.text}${item.more ? ' …' : ''}` }]));
/** The places for a magic item, each one item of its rarity: as many of them are open as the starting level gives. */
export const ITEM_SLOTS = { common: 'common', common2: 'common', uncommon: 'uncommon', uncommon2: 'uncommon', uncommon3: 'uncommon', uncommon4: 'uncommon' };
/** The magic weapons the ring may hand out: the SRD's Uncommon ones that may be a weapon of any kind. */
export const RING_WEAPONS = ['weapon-1', 'weapon-of-warning'];
export const CHOICE_TABLES = {
  size: SIZES,
  ...Object.fromEntries(Object.entries(ITEM_SLOTS).map(([slot, rarity]) => [slot, itemsOf(rarity)])),
  // What is worn and carried: any armor of the Armor table, a Shield or none, and any weapons of the Weapons table.
  armor: Object.fromEntries(Object.entries(ARMOR).map(([id, a]) => [id, 'kind' in a
    // (What each is, is its line of the Armor table, column by column; and of a Shield, the table's line and the rule under "Armor Training".)
    ? { name: `${a.name} (${armorClassOf(a)})`, gist: `${ARMOR_KINDS[a.kind]} Armor. Armor Class (AC): ${armorClassOf(a).slice(3)}. Strength: ${'str' in a ? `Str ${a.str}` : '—'}. Stealth: ${'loud' in a ? 'Disadvantage' : '—'}.` }
    : { name: a.name, gist: '' }])),
  shield: { none: { name: 'No shield', gist: '' }, shield: { name: 'Shield', gist: `Armor Class (AC): +${SHIELD}. You gain the Armor Class benefit of a Shield only if you have training with it.` } },
  carried: Object.fromEntries(Object.entries(WEAPONS).map(([id, weapon]) => [id, { name: `${weapon.name} (${weapon.dmg} ${weapon.type})` }])),
  ancestry: DRAGONS,
  gift: GIFTS,
  order: ORDERS,
  style: STYLES,
  land: LANDS,
  expertise: Object.fromEntries(SKILLS.map((name) => [skillId(name), { name }])),
  mastery: Object.fromEntries(Object.entries(WEAPONS).map(([id, weapon]) => [id, { name: `${weapon.name} (${MASTERIES[WEAPON_MASTERY[/** @type {keyof typeof WEAPON_MASTERY} */ (id)]].name})` }])),
  languages: LANGUAGES,
  gaming: GAMING_SETS,
  instruments: INSTRUMENTS,
  craft: { ...ARTISANS_TOOLS, ...INSTRUMENTS },
  invocations: INVOCATION_LIST,
  metamagic: METAMAGIC,
  strikes: STRIKES,
  prey: PREY,
  tactics: TACTICS,
  kit: KIT_CHOICES,
  castline: MINDS,
  // The Origin feat of a warlock's Lessons of the First Ones, and of the invocation taken again.
  lessons: Object.fromEntries(Object.entries(FEAT_CHOICES).map(([id, name]) => [id, { name }])),
  lessons2: Object.fromEntries(Object.entries(FEAT_CHOICES).map(([id, name]) => [id, { name }])),
  // The spells of a second and a third Magic Initiate (the first's are `initiate`): cantrips and level 1 spells of the feat's list.
  initiate2: LOW_SPELLS,
  initiate3: LOW_SPELLS,
  // A warlock's Book of Shadows (Pact of the Tome): three cantrips and two level 1 spells with the Ritual tag, of any class's list.
  tome: Object.fromEntries(Object.entries(SPELLS).filter(([, spell]) => spell.level === 0 || (spell.level === 1 && /Ritual/.test(spell.time)))
    .sort(([, a], [, b]) => a.level - b.level || a.name.localeCompare(b.name)).map(([id, spell]) => [id, { name: `${spell.name} (${spell.level ? 'ritual' : 'cantrip'})` }])),
  // A wizard's spellbook besides what is prepared; and of the book, the spells of Spell Mastery (levels 1 and 2, cast with an action) and the Signature Spells (level 3).
  book: Object.fromEntries(WIZARD_SPELLS.map(([id, spell]) => [id, { name: `${spell.name} (level ${spell.level})` }])),
  mastered: Object.fromEntries(WIZARD_SPELLS.filter(([, spell]) => spell.level <= 2 && /^Action/.test(spell.time)).map(([id, spell]) => [id, { name: `${spell.name} (level ${spell.level})` }])),
  signature: Object.fromEntries(WIZARD_SPELLS.filter(([, spell]) => spell.level === 3).map(([id, spell]) => [id, { name: spell.name }])),
  castfeat: MINDS,
  // A High Elf's cantrip: any wizard cantrip in place of Prestidigitation.
  cantrip: Object.fromEntries(Object.entries(SPELLS).filter(([, spell]) => spell.level === 0 && spell.classes.includes('wizard')).sort(([, a], [, b]) => a.name.localeCompare(b.name)).map(([id, spell]) => [id, { name: spell.name }])),
  // The two cantrips of a Blessed Warrior (cleric cantrips) or a Druidic Warrior (druid cantrips).
  warrior: Object.fromEntries(Object.entries(SPELLS).filter(([, spell]) => spell.level === 0 && (spell.classes.includes('cleric') || spell.classes.includes('druid'))).sort(([, a], [, b]) => a.name.localeCompare(b.name)).map(([id, spell]) => [id, { name: spell.name }])),
  fury: FURIES,
  affinity: AFFINITIES,
  // A College of Lore bard's Magical Discoveries: any cleric, druid or wizard spell.
  discoveries: Object.fromEntries(Object.entries(SPELLS).filter(([, spell]) => ['cleric', 'druid', 'wizard'].some((list) => spell.classes.includes(list)))
    .sort(([, a], [, b]) => a.level - b.level || a.name.localeCompare(b.name)).map(([id, spell]) => [id, { name: `${spell.name} (${spell.level ? `level ${spell.level}` : 'cantrip'})` }])),
  // A warlock's Mystic Arcanum: the warlock spells of levels 6 to 9.
  arcanum: Object.fromEntries(Object.entries(SPELLS).filter(([, spell]) => spell.level >= 6 && spell.classes.includes('warlock'))
    .sort(([, a], [, b]) => a.level - b.level || a.name.localeCompare(b.name)).map(([id, spell]) => [id, { name: `${spell.name} (level ${spell.level})`, gist: spell.gist }])),
};
/** What each is called on the sheet. */
export const CHOICE_LABELS = {
  size: 'Size', common: 'Common magic item', common2: 'Second Common magic item', uncommon: 'Uncommon magic item', uncommon2: 'Second Uncommon magic item', uncommon3: 'Third Uncommon magic item', uncommon4: 'Fourth Uncommon magic item', armor: 'Armor', shield: 'Shield', carried: 'Weapons carried', ancestry: 'Draconic Ancestry', gift: 'Giant Ancestry', order: 'Order', style: 'Fighting Style', land: 'Circle of the Land', expertise: 'Expertise',
  mastery: 'Weapon Mastery', languages: 'Languages', gaming: 'Gaming set', instruments: 'Musical instruments', craft: 'Tool or instrument', invocations: 'Eldritch Invocations', metamagic: 'Metamagic', arcanum: 'Mystic Arcanum', strikes: 'Blessed Strikes', fury: 'Elemental Fury', affinity: 'Elemental Affinity', discoveries: 'Magical Discoveries', prey: 'Hunter’s Prey', tactics: 'Defensive Tactics', kit: 'Starting equipment', castline: 'Lineage spells cast with', castfeat: 'Feat spells cast with', cantrip: 'High Elf cantrip', warrior: 'Warrior cantrips', lessons: 'Lessons of the First Ones', lessons2: 'Lessons of the First Ones, again', initiate2: 'Second Magic Initiate', initiate3: 'Third Magic Initiate', tome: 'Book of Shadows', book: 'Also in the spellbook', mastered: 'Spell Mastery', signature: 'Signature Spells',
};

/**
 * Of some skills chosen, those there is no place for. Each place is a list it may be filled from;
 * the skills are fitted to the places so that as many as can be are placed.
 * @param {string[]} chosen @param {string[][]} places
 */
function unplaced(chosen, places) {
  const holds = places.map(() => -1);
  const place = (/** @type {number} */ i, /** @type {boolean[]} */ seen) => {
    for (let p = 0; p < places.length; p++) {
      if (seen[p] || !places[p].includes(chosen[i])) continue;
      seen[p] = true;
      if (holds[p] < 0 || place(holds[p], seen)) { holds[p] = i; return true; }
    }
    return false;
  };
  return chosen.filter((_, i) => !place(i, []));
}

/** The angle of a place on the ring. @param {number} slot */
export const slotAngle = (slot) => -Math.PI / 2 + (slot * 2 * Math.PI) / SLOTS;

/** A stream of numbers from 0 up to 1. @param {number} seed */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One number from 0 up to 1 for a seed and a word. @param {number} seed @param {string} word */
function chance(seed, word) {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 16777619) >>> 0;
  return rng(h)();
}

/** @param {Lean} a @param {Lean} b */
const dot = (a, b) => LEANINGS.reduce((sum, l) => sum + (a[l] ?? 0) * (b[l] ?? 0), 0);
/** How alike two leanings are, whatever their strength. @param {Lean} a @param {Lean} b */
const alike = (a, b) => dot(a, b) / (Math.sqrt(dot(a, a) * dot(b, b)) || 1);

/**
 * How hard each place on the ring pulls on a point; they add up to 1.
 * @param {number} x @param {number} y
 */
export function pulls(x, y) {
  const raw = Array.from({ length: SLOTS }, (_, slot) => {
    const d = Math.hypot(x - Math.cos(slotAngle(slot)), y - Math.sin(slotAngle(slot)));
    return d >= REACH ? 0 : ((REACH - d) / (REACH * Math.max(d, 0.02))) ** 2;
  });
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((v) => v / sum);
}

/** The objects' leanings, blended by their pulls. @param {string[]} ring @param {number[]} weights */
export function blend(ring, weights) {
  /** @type {Lean} */
  const lean = {};
  ring.forEach((id, slot) => {
    for (const [l, v] of Object.entries(BAG[id].lean)) lean[l] = (lean[l] ?? 0) + v * weights[slot];
  });
  return lean;
}

/**
 * A ring of objects from the bag: those kept, and new ones chosen to differ
 * from each other, all in a new order.
 * @param {number} seed @param {string[]} [keep] @param {string[]} [avoid] not to be dealt this time
 */
export function deal(seed, keep = [], avoid = []) {
  const rand = rng(seed);
  const ring = keep.slice(0, SLOTS);
  const pool = Object.keys(BAG).filter((id) => !ring.includes(id) && !avoid.includes(id));
  while (ring.length < SLOTS && pool.length) {
    // Of three taken at random, the one least like what is already on the ring.
    let best = -1, bestLikeness = Infinity;
    for (let tries = 0; tries < 3; tries++) {
      const i = Math.floor(rand() * pool.length);
      const likeness = Math.max(0, ...ring.map((id) => alike(BAG[id].lean, BAG[pool[i]].lean)));
      if (likeness < bestLikeness) { best = i; bestLikeness = likeness; }
    }
    ring.push(...pool.splice(best, 1));
  }
  for (let i = ring.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ring[i], ring[j]] = [ring[j], ring[i]];
  }
  return ring;
}

/**
 * Of some choices, the one that leans most the way asked.
 * @param {string[]} ids @param {Record<string, Lean>} leans @param {Lean} lean @param {number} seed
 * @param {(id: string) => number} [bonus]
 */
function pick(ids, leans, lean, seed, bonus) {
  let best = ids[0], bestScore = -Infinity;
  for (const id of ids) {
    const score = alike(lean, leans[id]) + SWAY * chance(seed, id) + (bonus?.(id) ?? 0);
    if (score > bestScore) { best = id; bestScore = score; }
  }
  return best;
}

/**
 * Of some choices, the several that lean most the way asked, best first.
 * @param {string[]} ids @param {Record<string, Lean>} leans @param {Lean} lean @param {number} seed @param {number} count
 */
function pickSome(ids, leans, lean, seed, count) {
  return ids
    .map((id) => ({ id, score: alike(lean, leans[id]) + SWAY * chance(seed, id) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((p) => p.id);
}

/** The spells of a level on a class's list, by name. @param {string} classId @param {number} level */
const listed = (classId, level) => Object.keys(SPELLS)
  .filter((id) => SPELLS[id].level === level && SPELLS[id].classes.includes(classId))
  .sort((a, b) => SPELLS[a].name.localeCompare(SPELLS[b].name));

const modifier = (/** @type {number} */ score) => Math.floor((score - 10) / 2);
const signed = (/** @type {number} */ n) => (n < 0 ? `−${-n}` : `+${n}`);

/** @typedef {{ name?: string, species?: string, class?: string, background?: string, alignment?: string, weapon?: string, spells?: string, lineage?: string, initiate?: string, scores?: string, raise?: string, skills?: string, feat?: string, method?: string, rises?: string, boon?: string } & Record<string, string | undefined>} Kept */

/** What has been kept, with anything that is not a real choice dropped. @param {Record<string, unknown>} given @returns {Kept} */
export function keepable(given) {
  /** @type {Kept} */
  const kept = {};
  // Cut to length and trimmed again, so that a space left at the cut is not there to be trimmed next time.
  // (A long name is somebody's own choice, and is kept: the owner, 2026-12-13. The page shows what of it there is room for.)
  const name = typeof given.name === 'string' ? given.name.trim().slice(0, NAME_MOST).trim() : '';
  if (name) kept.name = name;
  for (const [part, known] of /** @type {const} */ ([['species', SPECIES], ['class', CLASSES], ['background', BACKGROUNDS], ['alignment', ALIGNMENTS], ['weapon', WEAPONS]])) {
    const id = given[part];
    if (typeof id === 'string' && Object.hasOwn(known, id)) kept[part] = id;
  }
  // Spells chosen by hand: ids joined by dots, as they go in a link.
  const spells = typeof given.spells === 'string' ? [...new Set(given.spells.split('.'))].filter((id) => Object.hasOwn(SPELLS, id)).slice(0, 40) : [];
  if (spells.length) kept.spells = spells.join('.');
  // And those of a second class that casts (`also`), in the same way.
  const spells2 = typeof given.spells2 === 'string' ? [...new Set(given.spells2.split('.'))].filter((id) => Object.hasOwn(SPELLS, id)).slice(0, 40) : [];
  if (spells2.length) kept.spells2 = spells2.join('.');
  // A lineage of any species; it holds only while the character is of that species.
  if (typeof given.lineage === 'string' && Object.values(LINEAGES).some((l) => Object.hasOwn(l.choices, /** @type {string} */ (given.lineage)))) kept.lineage = given.lineage;
  // The spells of the Magic Initiate feat chosen by hand: cantrips and spells of level 1.
  const initiate = typeof given.initiate === 'string' ? [...new Set(given.initiate.split('.'))].filter((id) => Object.hasOwn(SPELLS, id) && SPELLS[id].level <= 1).slice(0, 12) : [];
  if (initiate.length) kept.initiate = initiate.join('.');
  // Ability scores set by hand: the six, Strength first, as they are before the background raises any.
  const scores = typeof given.scores === 'string' ? given.scores.split('.').map(Number) : [];
  if (scores.length === ABILITIES.length && scores.every((n) => Number.isInteger(n) && n >= 3 && n <= 18)) kept.scores = scores.join('.');
  // Ability Score Improvements: the abilities raised, one point each, two to an improvement, in the order they came.
  // (Or `grappler` and the ability its point goes to; or another feat's id and `feat`: `RISE_FEATS`.)
  const rises = typeof given.rises === 'string' ? given.rises.split('.').filter((a) => a === 'grappler' || a === 'feat' || Object.hasOwn(RISE_FEATS, a) || ABILITIES.includes(/** @type {any} */ (a))).slice(0, 14) : [];
  if (rises.length) kept.rises = rises.join('.');
  // An Epic Boon, and after a dot the ability its one point goes to.
  if (typeof given.boon === 'string') {
    const [id, ...to] = given.boon.split('.');
    const points = to.slice(0, 2).filter((a) => ABILITIES.includes(/** @type {any} */ (a)));
    if (Object.hasOwn(BOONS, id)) kept.boon = [id, ...points].join('.');
  }
  // The further choices: ids from each one's own table, none twice.
  for (const [choice, table] of Object.entries(CHOICE_TABLES)) {
    const ids = typeof given[choice] === 'string' ? [...new Set(/** @type {string} */ (given[choice]).split('.'))].filter((id) => Object.hasOwn(table, id)).slice(0, 60) : [];
    if (ids.length) kept[choice] = ids.join('.');
  }
  // A second class, and after a dot the level had in it (`level` is the two together). Only ever by hand.
  if (typeof given.also === 'string') {
    const [id, n] = given.also.split('.');
    if (Object.hasOwn(CLASSES, id) && Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) < TOP_LEVEL) kept.also = `${id}.${Number(n)}`;
  }
  // Hit points rolled for the levels after the first, in order: what the die showed each time.
  const hp = typeof given.hp === 'string' ? given.hp.split('.').map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 12).slice(0, TOP_LEVEL - 1) : [];
  if (hp.length) kept.hp = hp.join('.');
  // How the scores were come by: the standard array, point buy, or rolled.
  if (typeof given.method === 'string' && ['array', 'buy', 'roll'].includes(given.method)) kept.method = given.method;
  // What the background raises: two abilities (two more to the first, one to the second) or three (one each).
  const raise = typeof given.raise === 'string' ? given.raise.split('.') : [];
  if ((raise.length === 2 || raise.length === 3) && new Set(raise).size === raise.length && raise.every((a) => ABILITIES.includes(/** @type {any} */ (a)))) kept.raise = raise.join('.');
  // Skills chosen by hand, besides the background's own.
  const skills = typeof given.skills === 'string' ? [...new Set(given.skills.split('.'))].filter((id) => Object.hasOwn(SKILL_OF, id)) : [];
  if (skills.length) kept.skills = skills.join('.');
  // The origin feat of a species that gives one.
  if (typeof given.feat === 'string' && Object.hasOwn(FEAT_CHOICES, given.feat)) kept.feat = given.feat;
  return kept;
}

/**
 * A character.
 * @param {Lean} lean what the point on the ring leans toward
 * @param {number} strength 0 at the center of the ring, 1 at its edge
 * @param {number} seed
 * @param {Kept} [kept] parts already decided, which the ring no longer chooses
 * @param {number} [level] 1 to 20
 */
export function generate(lean, strength, seed, kept = {}, level = 1) {
  level = Math.min(TOP_LEVEL, Math.max(1, Math.round(level) || 1));
  const PROFICIENCY = proficiency(level);
  const speciesId = kept.species ?? pick(Object.keys(SPECIES), SPECIES_LEAN, lean, seed);
  const classId = kept.class ?? pick(Object.keys(CLASSES), CLASS_LEAN, lean, seed);
  const backgroundId = kept.background ?? pick(Object.keys(BACKGROUNDS), BACKGROUND_LEAN, lean, seed);
  const species = SPECIES[speciesId], cls = CLASSES[classId], background = BACKGROUNDS[backgroundId];
  // An alignment: it follows the leaning as the rest do, and decides nothing else.
  const alignmentId = kept.alignment ?? pick(Object.keys(ALIGNMENTS), ALIGNMENT_LEAN, lean, seed);
  // The classes, each with the level had in it. What a class gives comes by the level had
  // in that class (`levelIn`); the Proficiency Bonus, and what a species or the level itself gives, by the character's own (`level`).
  // `classId` and `cls` are the first of them: the class begun in, whose saving throws and starting equipment they have.
  /** @type {{ id: string, level: number }[]} */
  // A second class is only ever kept by hand (`also`: its id and the level had in it). It holds while it is another class than the
  // first and the first is left a level; the first class's levels are the rest of `level`.
  const [alsoId, alsoAsked] = (kept.also ?? '').split('.');
  const alsoLevel = alsoId && alsoId !== classId && Object.hasOwn(CLASSES, alsoId) ? Math.min(Number(alsoAsked) || 1, level - 1) : 0;
  const classes = [{ id: classId, level: level - alsoLevel }, ...(alsoLevel > 0 ? [{ id: alsoId, level: alsoLevel }] : [])];
  /** The second class, and what its first level gives of its proficiencies (the SRD's "As a Multiclass Character"). */
  const second = classes[1] ?? null, lesser = second ? MULTICLASS[second.id] : null;
  /** The classes that cast, in their order. Spells kept by hand are the first one's (`spells`) and the second's (`spells2`). */
  const casters = classes.filter((each) => CASTING[each.id]);
  const wantedFor = (/** @type {string} */ id) => { const i = casters.findIndex((each) => each.id === id); return ((i === 0 ? kept.spells : i === 1 ? kept.spells2 : '') ?? '').split('.').filter(Boolean); };
  /** The level had in a class: 0 in one they have none of. */
  const levelIn = (/** @type {string} */ id) => classes.find((each) => each.id === id)?.level ?? 0;

  /**
   * The further choices (`choices.js`), as each is made below at the place where what it rests on is known.
   * @type {{ id: string, label: string, count: number, options: { id: string, name: string }[], chosen: string[], names: string[], byHand: boolean, wrong: string[] }[]}
   */
  const picks = [];
  /**
   * Make one of them: what was kept by hand, however many and whether or not it is open to this
   * character (what is not is said in `wrong`, not refused); or else as many as there are to have,
   * chosen by `suits`. `only`: what is not open is not taken at all, and the choice is made as if nothing were kept.
   * @param {string} id @param {number} count @param {string[]} options
   * @param {(options: string[], count: number) => string[]} suits
   * `any`: there is no number to have: as many as are chosen. `label`: what an option is called in the list to choose from, where that is more than its name.
   * @param {{ only?: boolean, any?: boolean, amiss?: (chosen: string[]) => string[], label?: (id: string) => string }} [how]
   */
  const choose = (id, count, options, suits, how = {}) => {
    const table = CHOICE_TABLES[id];
    let asked = [...new Set((kept[id] ?? '').split('.').filter((each) => Object.hasOwn(table, each)))];
    if (how.only) asked = asked.every((each) => options.includes(each)) ? asked : [];
    const byHand = asked.length > 0;
    const chosen = byHand ? asked : suits(options, count).slice(0, count);
    const wrong = byHand ? [...new Set([...chosen.filter((each) => !options.includes(each)), ...(how.amiss?.(chosen) ?? [])])] : [];
    picks.push({ id, label: CHOICE_LABELS[/** @type {keyof typeof CHOICE_LABELS} */ (id)], count: how.any ? chosen.length : count, options: options.map((each) => ({ id: each, name: how.label?.(each) ?? table[each].name })), chosen, names: chosen.map((each) => table[each].name), byHand, wrong });
    return chosen;
  };
  /** Chosen by the leaning, where the things have one; and by the seed, where they have none. */
  const byLean = (/** @type {Record<string, Lean>} */ leans) => (/** @type {string[]} */ options, /** @type {number} */ count) => pickSome(options, leans, lean, seed, count);
  const bySeed = (/** @type {string} */ id) => (/** @type {string[]} */ options, /** @type {number} */ count) => [...options].sort((a, b) => chance(seed, `${id}:${b}`) - chance(seed, `${id}:${a}`)).slice(0, count);

  // Of the species: a human or a tiefling is Medium or Small; a dragonborn's dragon; a goliath's giant.
  const size = speciesId === 'human' || speciesId === 'tiefling' ? SIZES[/** @type {keyof typeof SIZES} */ (choose('size', 1, Object.keys(SIZES), () => ['medium'])[0])].name : species.size ?? 'Medium';
  const dragonKind = speciesId === 'dragonborn' ? DRAGONS[/** @type {keyof typeof DRAGONS} */ (choose('ancestry', 1, Object.keys(DRAGONS), byLean(DRAGON_LEAN))[0])] : null;
  const giant = speciesId === 'goliath' ? GIFTS[/** @type {keyof typeof GIFTS} */ (choose('gift', 1, Object.keys(GIFTS), byLean(GIFT_LEAN))[0])] : null;
  // A cleric's Divine Order and a druid's Primal Order: one more cantrip, or training with Martial weapons.
  const orders = Object.keys(ORDERS).filter((id) => levelIn(ORDERS[/** @type {keyof typeof ORDERS} */ (id)].of) > 0);
  const orderOf = (/** @type {string} */ id) => ORDERS[/** @type {keyof typeof ORDERS} */ (id)].of;
  const ordered = [...new Set(orders.map(orderOf))];
  const orderIds = orders.length ? choose('order', ordered.length, orders, (options) => ordered.flatMap((of) => byLean(ORDER_LEAN)(options.filter((id) => orderOf(id) === of), 1)),
    { only: true, amiss: (chosen) => (ordered.length > 1 ? chosen.filter((id, i) => chosen.findIndex((other) => orderOf(other) === orderOf(id)) !== i) : []) }) : [];
  /** The order of a class that has one: the first chosen that is that class's. */
  const sacredOf = (/** @type {string} */ id) => { const order = orderIds.find((each) => orderOf(each) === id); return order ? ORDERS[/** @type {keyof typeof ORDERS} */ (order)] : null; };
  const sacreds = ordered.map(sacredOf).filter((order) => !!order);
  // At level 7 a cleric's Blessed Strikes and a druid's Elemental Fury are each one of two: left to the ring, the
  // weapon's for one whose order trained them for battle, and the cantrips' for the other.
  const fights = (/** @type {string} */ id) => { const order = sacredOf(id); return !!order && 'martial' in order; };
  const strike = levelIn('cleric') >= 7 ? choose('strikes', 1, Object.keys(STRIKES), () => [fights('cleric') ? 'divine' : 'potent'])[0] : '';
  const fury = levelIn('druid') >= 7 ? choose('fury', 1, Object.keys(FURIES), () => [fights('druid') ? 'primal' : 'potent'])[0] : '';
  // A Draconic sorcerer's Elemental Affinity, at level 6: a kind of damage.
  const affinity = levelIn('sorcerer') >= 6 ? AFFINITIES[/** @type {keyof typeof AFFINITIES} */ (choose('affinity', 1, Object.keys(AFFINITIES), bySeed('affinity'))[0])] : null;
  // A Hunter's Prey, at ranger level 3, and Defensive Tactics, at 7.
  const prey = levelIn('ranger') >= 3 ? PREY[/** @type {keyof typeof PREY} */ (choose('prey', 1, Object.keys(PREY), bySeed('prey'))[0])] : null;
  const tactic = levelIn('ranger') >= 7 ? TACTICS[/** @type {keyof typeof TACTICS} */ (choose('tactics', 1, Object.keys(TACTICS), bySeed('tactics'))[0])] : null;
  /** Which weapons the class is trained with: its own, or all of them by its order. */
  // (A second class gives Martial weapons or nothing: whoever has those has them all.)
  const training = sacreds.some((order) => 'martial' in order) || lesser?.weapons === 'martial' ? 'martial' : cls.weapons;
  /** The armor the class is trained with (and Shields, where it is): its own, and what its order adds. */
  const trains = [...cls.trains, ...(lesser?.trains ?? []), ...sacreds.flatMap((order) => ('armor' in order ? [order.armor] : []))];
  // Magic items, for one who starts above level 1: as many Common and Uncommon as the level gives, each any of its
  // rarity. Left to the ring, one this character can attune to, by the seed (they have no leaning). One that asks
  // for attunement by somebody else may be had, and is said to.
  // The first Uncommon one (from level 5), left to the ring, is a magic weapon (the owner, 2026-12-13): by the seed,
  // one of those that may be any weapon, and so the one in hand. The SRD has no Common magic weapon to give sooner.
  const itemsDue = at(STARTING_ITEMS, level) ?? { common: 0, uncommon: 0 };
  const mayAttune = (/** @type {string} */ id) => { const by = ITEMS[id].attune; return !by || by === true || classes.some((each) => (by === 'spellcaster' ? !!CASTING[each.id] : by.includes(each.id))); };
  const magic = Object.entries(ITEM_SLOTS)
    .filter(([slot, rarity]) => (Number(slot.at(-1)) || 1) <= itemsDue[/** @type {'common' | 'uncommon'} */ (rarity)])
    .flatMap(([slot]) => choose(slot, 1, Object.keys(CHOICE_TABLES[slot]), (options) => bySeed(slot)((slot === 'uncommon' ? RING_WEAPONS : options).filter(mayAttune), 1), { amiss: (chosen) => chosen.filter((id) => !mayAttune(id)) }));
  const has = (/** @type {string} */ id) => magic.includes(id);

  // Abilities: the class's own two come first, then whatever the leaning favors.
  const want = Object.fromEntries(ABILITIES.map((a) => [a, dot(lean, ABILITY_LEAN[a])]));
  const most = Math.max(...Object.values(want), 1e-6);
  const [leading, backing] = cls.primary.map((p) => p.split('|').sort((a, b) => want[b] - want[a])[0]);
  const rank = Object.fromEntries(ABILITIES.map((a) => [
    a, want[a] / most + (a === leading ? 1.2 : a === backing ? 0.5 : 0) + 0.02 * chance(seed, a),
  ]));
  const order = [...ABILITIES].sort((a, b) => rank[b] - rank[a]);
  // The six scores before anything raises them: set by hand, or the standard array in that order.
  const typed = (kept.scores ?? '').split('.').map(Number);
  const scoresByHand = typed.length === ABILITIES.length;
  /** @type {Record<string, number>} */
  const base = scoresByHand ? Object.fromEntries(ABILITIES.map((a, i) => [a, typed[i]])) : Object.fromEntries(order.map((a, i) => [a, ARRAY[i]]));
  const scores = { ...base };
  // Which ability later rises go to: the highest of the six as they began, and of two the same, one the class
  // lives by. For the standard array given out as above that is the order above; for scores set by hand it
  // is theirs. Either way it is settled by the scores, so it does not shift as the marker moves.
  const lives = cls.primary.flatMap((p) => p.split('|'));
  const place = (/** @type {string} */ a) => (lives.includes(a) ? lives.indexOf(a) : lives.length);
  const lead = [...ABILITIES].sort((a, b) => base[b] - base[a] || place(a) - place(b));
  // What the background raises: two more to one and one to another, or one to each of its three.
  // Chosen by hand it holds only while every ability named is one this background may raise.
  const askedRaise = (kept.raise ?? '').split('.').filter(Boolean);
  const raiseByHand = askedRaise.length > 0 && askedRaise.every((a) => background.abilities.includes(a));
  const raised = !raiseByHand ? [...background.abilities].sort((a, b) => rank[b] - rank[a]).slice(0, 2)
    : askedRaise.length === 3 ? [...background.abilities] : askedRaise;
  if (raised.length === 3) for (const a of raised) scores[a] += 1;
  else { scores[raised[0]] += 2; scores[raised[1]] += 1; }
  const costs = ABILITIES.map((a) => POINT_COST[/** @type {keyof typeof POINT_COST} */ (base[a])]);
  /** What the six cost in point buy, or null where one of them cannot be bought. */
  const cost = costs.every((c) => c !== undefined) ? costs.reduce((sum, c) => sum + c, 0) : null;
  const isArray = ABILITIES.map((a) => base[a]).sort((a, b) => b - a).join() === ARRAY.join();
  // What the class gives by this level, and its subclass from level 3.
  const gains = LEVELS[classId];
  const upTo = (/** @type {Record<number, string[]>} */ byLevel, to = level) => Object.entries(byLevel).filter(([at]) => Number(at) <= to).flatMap(([, names]) => names);
  const gainedBy = classes.map((each) => upTo(LEVELS[each.id].features, each.level));
  const gained = gainedBy.flat();
  /** Each class's subclass, from its own level 3. */
  const subclasses = classes.map((each) => (each.level >= 3 ? /** @type {string} */ (LEVELS[each.id].subclass.name) : ''));
  const [subclass] = subclasses;
  // Each Ability Score Improvement is two points, to one ability or to two, and none past 20. Chosen by
  // hand, a point goes where it was put (one put on a 20 is lost, and said to be); the rest go to the
  // ability that leads and is not yet 20.
  const improved = classes.flatMap((each) => Object.entries(LEVELS[each.id].features).filter(([at, names]) => Number(at) <= each.level && names.includes('Ability Score Improvement')).map(([at]) => ({ at: Number(at), of: CLASSES[each.id].name })));
  const improvedAt = improved.map((each) => each.at);
  const askedRises = (kept.rises ?? '').split('.').filter(Boolean);
  /** Where each point went, two to an improvement. @type {string[]} */
  const rises = [];
  let lostRises = 0;
  // In place of an improvement, the Grappler feat (`grappler`, then the ability its one point goes to: Strength or
  // Dexterity). It is taken once, and needs Strength or Dexterity 13: said where it is not so, not refused.
  let grappler = false;
  /** @type {string[]} */
  const featAmiss = [];
  const grapple = (/** @type {string | undefined} */ to) => {
    if (grappler) featAmiss.push('Grappler can be taken only once.');
    else if (Math.max(scores.str, scores.dex) < GRAPPLER_NEEDS) featAmiss.push(`Grappler needs Strength or Dexterity ${GRAPPLER_NEEDS}.`);
    grappler = true;
    return to === 'str' || to === 'dex' ? to : scores.dex > scores.str ? 'dex' : 'str';
  };
  // Or another feat (`RISE_FEATS`), which is the whole of the improvement and gives no point. Only by hand: the ring takes the points.
  // A Fighting Style feat needs the Fighting Style feature; a feat is had once, but Skilled; and one Magic Initiate only is
  // had this way (the form has room for its spells once). What breaks one of these is said, and the first two are had all the same.
  const mayStyle = classes.some((each) => each.level >= (FIGHTING_STYLE_AT[each.id] ?? Infinity));
  /** @type {string[]} */
  const riseFeats = [];
  for (let point = 0; point < improvedAt.length * 2; point++) {
    const asked = askedRises[point];
    if (point % 2 === 0 && Object.hasOwn(RISE_FEATS, asked ?? '')) {
      const feat = RISE_FEATS[asked];
      if (feat.style && !mayStyle) featAmiss.push(`${feat.name} needs the Fighting Style feature.`);
      if (feat.name.startsWith('Magic Initiate') && riseFeats.some((id) => RISE_FEATS[id].name.startsWith('Magic Initiate'))) featAmiss.push('Only one Magic Initiate can be taken in place of an improvement here: the second gives nothing.');
      else riseFeats.push(asked);
      rises.push(asked, 'feat');
      point += 1;
      continue;
    }
    if (asked === 'grappler' && point % 2 === 0) {
      const to = grapple(askedRises[point + 1]);
      if (scores[to] < 20) scores[to] += 1;
      else lostRises += 1;
      rises.push('grappler', to);
      point += 1;
      continue;
    }
    const to = (ABILITIES.includes(/** @type {any} */ (asked)) ? asked : undefined) ?? lead.find((a) => scores[a] < 20);
    if (!to) break;
    if (scores[to] < 20) scores[to] += 1;
    else lostRises += 1;
    rises.push(to);
  }
  // An Epic Boon at level 19: the one chosen by hand if this character may have it, else one that suits;
  // and its one more point (which may pass 20), to the ability chosen if the boon allows it, else to the one that leads.
  const boons = Object.keys(BOONS).filter((id) => !BOONS[id].casters || classes.some((each) => CASTING[each.id] && !CASTING[each.id].pact));
  // (Epic Boon is every class's feature at its own level 19.)
  const epic = classes.some((each) => each.level >= 19);
  // In its place may be taken a General feat (an Ability Score Improvement of two points, or Grappler): only by hand.
  const [askedBoon, askedTo, askedTo2] = (kept.boon ?? '').split('.');
  const boonByHand = epic && boons.includes(askedBoon);
  const boonId = epic ? (boonByHand ? askedBoon : pick(boons.filter((id) => !BOONS[id].instead), BOON_LEAN, lean, seed)) : '';
  const boon = boonId ? BOONS[boonId] : null;
  const mayRaise = (/** @type {string} */ a) => !boon?.raise || boon.raise.includes(a);
  const boonTo = !boon ? '' : boon.feat === 'Grappler' ? grapple(boonByHand ? askedTo : undefined) : boonByHand && askedTo && mayRaise(askedTo) ? askedTo : lead.find(mayRaise) ?? lead[0];
  const boonTo2 = boon?.two ? (boonByHand && askedTo2 ? askedTo2 : boonTo) : '';
  for (const to of [boonTo, boonTo2].filter(Boolean)) scores[to] = Math.max(scores[to], Math.min(boon?.cap ?? 30, scores[to] + 1));
  // And at 20, for those who have it, four more to two abilities.
  for (const each of classes) if (each.level >= 20) for (const a of CAPSTONE[each.id] ?? []) scores[a] = Math.min(25, scores[a] + 4);
  // Gauntlets of Ogre Power and a Headband of Intellect: the score is 19 while they are worn, where it was less.
  if (has('gauntlets-of-ogre-power')) scores.str = Math.max(scores.str, 19);
  if (has('headband-of-intellect')) scores.int = Math.max(scores.int, 19);
  const mods = Object.fromEntries(ABILITIES.map((a) => [a, modifier(scores[a])]));

  // Feats: the background's, and for a species that gives one, an origin feat: the one chosen by
  // hand, or one that suits and is not the background's over again.
  const feats = [background.feat];
  const originByHand = !!species.feat && Object.hasOwn(FEAT_CHOICES, kept.feat ?? '');
  if (originByHand) {
    feats.push(FEAT_CHOICES[/** @type {string} */ (kept.feat)]);
  } else if (species.feat) {
    const feat = pick(ORIGIN_FEATS.filter((f) => !background.feat.startsWith(f)), FEAT_LEAN, lean, seed);
    feats.push(feat === 'Magic Initiate' ? `Magic Initiate (${CLASSES[pick(INITIATE_LISTS, CLASS_LEAN, lean, seed)].name})` : feat);
  }
  // A warlock's Eldritch Invocations: those the level allows, each needing whatever it needs. Left to the seed
  // they are taken one at a time from those whose needs are met already. One that needs a cantrip that deals
  // damage is open unless the spells are kept by hand with no such cantrip among them; where the ring chooses
  // the spells, it then takes Eldritch Blast.
  const needs = (/** @type {string} */ id) => /** @type {{ needs?: string, level?: number, cantrip?: boolean }} */ (INVOCATION_LIST[/** @type {keyof typeof INVOCATION_LIST} */ (id)]);
  const fit = (/** @type {string} */ id) => (id.startsWith('eldritch-spear') ? SPEARS : BLASTS);
  /** @type {string[]} */
  let invoked = [];
  if (levelIn('warlock') > 0) {
    const wantedSpells = wantedFor('warlock');
    const pactLevel = LEVELS.warlock.casting.slots[levelIn('warlock') - 1].findLastIndex((/** @type {number} */ n) => n > 0) + 1;
    const handSpells = wantedSpells.every((id) => SPELLS[id]?.classes.includes('warlock')) ? wantedSpells.filter((id) => SPELLS[id].level <= pactLevel) : [];
    // Each taking of such an invocation is for a different cantrip it may be used with ("choose a different eligible
    // cantrip"): so a second taking needs two of them known. Eldritch Spear's must have a range of 10 feet or more.
    // Left to the ring, one is taken a second time only where spells kept by hand have two that fit. What a hand
    // chose is judged once the cantrips are settled (`cantripsFit`, below), whoever chose those.
    const blasts = (/** @type {string} */ id) => (handSpells.length ? handSpells.filter((spell) => fit(id).includes(spell)).length : 1) >= (needs(id).needs ? 2 : 1);
    invoked = choose('invocations', at(INVOCATIONS, levelIn('warlock')) ?? 0, Object.keys(INVOCATION_LIST).filter((id) => (needs(id).level ?? 1) <= levelIn('warlock')), (options, count) => {
      /** @type {string[]} */
      const got = [];
      while (got.length < count) {
        const [next] = bySeed('invocations')(options.filter((id) => !got.includes(id) && (!needs(id).needs || got.includes(/** @type {string} */ (needs(id).needs))) && (!needs(id).cantrip || blasts(id))), 1);
        if (!next) break;
        got.push(next);
      }
      return got;
    }, { amiss: (chosen) => chosen.filter((id) => (needs(id).needs && !chosen.includes(/** @type {string} */ (needs(id).needs))) ) });
  }
  // The cantrips the ring must then take: Eldritch Blast, and Poison Spray too for one taken a second time (both fit every such invocation).
  const wantsBlast = invoked.some((id) => needs(id).cantrip) ? ['eldritch-blast', ...(invoked.some((id) => needs(id).cantrip && needs(id).needs) ? ['poison-spray'] : [])] : [];
  // Lessons of the First Ones: an Origin feat, and another if the invocation is taken again; not one had already, but for Skilled.
  for (const [invocation, id] of [['lessons-of-the-first-ones', 'lessons'], ['lessons-of-the-first-ones-2', 'lessons2']]) {
    if (!invoked.includes(invocation)) continue;
    const had = (/** @type {string} */ feat) => feats.includes(FEAT_CHOICES[feat]) && FEAT_CHOICES[feat] !== 'Skilled';
    const [lesson] = choose(id, 1, Object.keys(FEAT_CHOICES), (options) => bySeed(id)(options.filter((feat) => !had(feat)), 1), { amiss: (chosen) => chosen.filter(had) });
    if (lesson) feats.push(FEAT_CHOICES[lesson]);
  }
  if (grappler) feats.push('Grappler');
  // The Origin feats had in place of an improvement (the Fighting Style feats go with the styles, below).
  for (const id of riseFeats.filter((each) => !RISE_FEATS[each].style)) {
    const { name } = RISE_FEATS[id];
    if (feats.includes(name) && name !== 'Skilled') featAmiss.push(`${name} can be taken only once.`);
    else feats.push(name);
  }
  const initiates = [...new Set(feats.filter((feat) => feat.startsWith('Magic Initiate (')))];

  // Skills: the background's two, the class's choice, any the species gives, and three for each
  // Skilled feat (its proficiencies are taken here as skills). Each is a place with a list to fill it from.
  const places = [
    ...Array.from({ length: cls.pick }, () => cls.skills),
    ...(species.skill ? [species.skill === 'any' ? SKILLS : species.skill] : []),
    ...feats.filter((feat) => feat === 'Skilled').flatMap(() => [SKILLS, SKILLS, SKILLS]),
    // At level 3: a barbarian's one more of their own (Primal Knowledge); a College of Lore bard's three of any (Bonus Proficiencies).
    ...(levelIn('barbarian') >= 3 ? [CLASSES.barbarian.skills] : []),
    ...(levelIn('bard') >= 3 ? [SKILLS, SKILLS, SKILLS] : []),
    // A second class's one skill, where it gives one: a bard's of any, a ranger's or a rogue's of their own.
    ...(second && lesser?.skill ? [lesser.skill === 'any' ? SKILLS : CLASSES[second.id].skills] : []),
  ];
  const skills = [...background.skills];
  // Chosen by hand: exactly those, however many, with the background's own.
  const askedSkills = [...new Set((kept.skills ?? '').split('.').map((id) => SKILL_OF[id]).filter(Boolean))].filter((s) => !skills.includes(s));
  const skillsByHand = askedSkills.length > 0;
  if (skillsByHand) {
    skills.push(...askedSkills);
  } else {
    for (const from of places) {
      const open = from.filter((s) => !skills.includes(s));
      if (open.length) skills.push(pick(open, SKILL_LEAN, lean, seed));
    }
  }
  const ownSkills = skills.slice(background.skills.length);
  // Expertise: in skills they have. A wizard's one (Scholar) is from six fields of study.
  const expertOf = (/** @type {{ id: string, level: number }} */ each) => at(EXPERTISE[/** @type {keyof typeof EXPERTISE} */ (each.id)] ?? [], each.level) ?? 0;
  const expertCount = classes.reduce((sum, each) => sum + expertOf(each), 0);
  // (With another class's Expertise beside a wizard's, the one list is of every skill had: which of them is the Scholar's is not checked.)
  const scholarOnly = classes.every((each) => each.id === 'wizard' || !expertOf(each));
  const expert = expertCount ? choose('expertise', expertCount, skills.filter((s) => !scholarOnly || SCHOLAR.includes(s)).map(skillId),
    (options, count) => pickSome(options, Object.fromEntries(options.map((id) => [id, SKILL_LEAN[SKILL_OF[id]]])), lean, seed, count)).map((id) => SKILL_OF[id]) : [];
  // What is added to a check with each skill: the ability's modifier; the Proficiency Bonus for a skill they have,
  // twice over with Expertise; half of it (rounded down) for a bard from level 2 in one they have not (Jack of All
  // Trades); and a Thaumaturge's or a Magician's Wisdom modifier, at least 1, in their two or three fields.
  const lore = sacreds.flatMap((order) => ('lore' in order ? order.lore : []));
  const skillBonus = (/** @type {string} */ skill) => mods[SKILL_ABILITY[/** @type {keyof typeof SKILL_ABILITY} */ (skill)]]
    + (expert.includes(skill) ? 2 * PROFICIENCY : skills.includes(skill) ? PROFICIENCY : levelIn('bard') >= 2 ? Math.floor(PROFICIENCY / 2) : 0)
    // (A Thaumaturge who is a Magician too has each order's bonus to Arcana: two features, and nothing says they do not add.)
    + lore.filter((each) => each === skill).length * Math.max(1, mods.wis);
  const skillBonuses = Object.fromEntries(SKILLS.map((skill) => [skill, skillBonus(skill)]));
  // Initiative is a Dexterity check, to which the Alert feat adds the Proficiency Bonus.
  const initiative = mods.dex + (feats.includes('Alert') ? PROFICIENCY : 0);
  const passive = 10 + skillBonuses.Perception;
  // Languages: Common, two of the standard ones, any the class adds (which may be rare ones), and the class's own.
  const moreTongues = classes.reduce((sum, each) => sum + (at(MORE_LANGUAGES[/** @type {keyof typeof MORE_LANGUAGES} */ (each.id)] ?? [], each.level) ?? 0), 0);
  const isRare = (/** @type {string} */ id) => 'rare' in LANGUAGES[/** @type {keyof typeof LANGUAGES} */ (id)];
  const tongues = choose('languages', 2 + moreTongues, Object.keys(LANGUAGES), (options, count) => {
    const common = options.filter((id) => !isRare(id)), own = SPECIES_TONGUE[/** @type {keyof typeof SPECIES_TONGUE} */ (speciesId)];
    return [...(own ? [own] : []), ...bySeed('languages')(common.filter((id) => id !== own), count)];
  }, { amiss: (chosen) => chosen.filter(isRare).slice(moreTongues) });
  const languages = ['Common', ...tongues.map((id) => LANGUAGES[/** @type {keyof typeof LANGUAGES} */ (id)].name), ...classes.flatMap((each) => CLASS_LANGUAGES[/** @type {keyof typeof CLASS_LANGUAGES} */ (each.id)] ?? [])];
  // Tools: the background's (a soldier chooses the kind of gaming set), the class's own, a bard's three instruments, a monk's one tool or instrument.
  const tools = [
    ...(backgroundId === 'soldier' ? choose('gaming', 1, Object.keys(GAMING_SETS), bySeed('gaming')).map((id) => `Gaming Set (${GAMING_SETS[/** @type {keyof typeof GAMING_SETS} */ (id)].name})`) : [background.tool]),
    ...(CLASS_TOOLS[/** @type {keyof typeof CLASS_TOOLS} */ (classId)] ?? []), ...(lesser?.tools ?? []),
    // (A bard begun as one has three instruments; one come to later, one.)
    ...(levelIn('bard') > 0 ? choose('instruments', classId === 'bard' ? 3 : 1, Object.keys(INSTRUMENTS), bySeed('instruments')).map((id) => INSTRUMENTS[/** @type {keyof typeof INSTRUMENTS} */ (id)].name) : []),
    ...(classId === 'monk' ? choose('craft', 1, Object.keys(CHOICE_TABLES.craft), (options, count) => bySeed('craft')(options.filter((id) => CHOICE_TABLES.craft[id].name !== background.tool), count)).map((id) => CHOICE_TABLES.craft[id].name) : []),
  ].filter((tool, i, all) => all.indexOf(tool) === i);

  // Starting equipment: the class's and the background's own (the book's choice A; its gold in their place is not offered).
  // A fighter alone has a second set (B), the lighter one: left to the ring, it is theirs where Dexterity is the stronger.
  const kitChoice = classId in KITS_B ? choose('kit', 1, ['a', 'b'], () => [mods.dex > mods.str ? 'b' : 'a'])[0] : 'a';
  const classGear = kitChoice === 'b' && classId in KITS_B ? KITS_B[/** @type {keyof typeof KITS_B} */ (classId)] : KITS[classId];
  const backgroundGear = KITS[backgroundId];
  /** The armor and weapons in the starting equipment. */
  const owned = gearIn(classGear);
  const ownedWeapons = [...new Set([...owned.weapons, ...gearIn(backgroundGear).weapons])];

  // Armor: any may be worn, and what it does to one not trained with it is said. Left to the ring it is the
  // armor in the starting equipment.
  const armorId = choose('armor', 1, Object.keys(ARMOR), () => [owned.armor],
    { amiss: (chosen) => chosen.filter((id) => 'kind' in ARMOR[id] && !trains.includes(ARMOR[id].kind)) })[0];
  const armor = ARMOR[armorId], bare = armor === ARMOR.none;
  const armorTrained = bare || trains.includes(armor.kind);
  /** A Shield asked for by hand, before the weapon is known: a monk's own way of fighting needs none. */
  const shieldAsked = (kept.shield ?? '').split('.').find((id) => Object.hasOwn(CHOICE_TABLES.shield, id)) === 'shield';
  // A monk's Martial Arts, Unarmored Defense and Unarmored Movement hold in no armor and with no Shield.
  const monkish = levelIn('monk') > 0 && bare && !shieldAsked;

  // The weapon in hand. Left to the ring, it is one from the starting equipment that suits the stronger arm (and
  // not one for two hands where a Shield is carried). A kept one may be anything: it is used without the training, and said to be so.
  // A monk's own weapons (Simple Melee weapons, and Martial Melee weapons that are Light) may use Dexterity,
  // and the Martial Arts die where it is more than the weapon's own.
  const monkWeapon = (/** @type {{ m?: boolean, l?: boolean, r?: boolean }} */ w) => monkish && !w.r && (!w.m || !!w.l);
  // Finesse: the better of Strength and Dexterity. Otherwise Dexterity for a Ranged weapon and Strength for a Melee one, thrown or not.
  const arm = (/** @type {string} */ id) => {
    const w = WEAPONS[id];
    if (w.f || monkWeapon(w)) return mods.dex > mods.str ? 'dex' : 'str';
    return w.r ? 'dex' : 'str';
  };
  const best = Math.max(mods.str, mods.dex);
  const handedOut = Object.keys(WEAPONS).filter((id) => Object.hasOwn(WEAPON_LEAN, id));
  const oneHanded = (/** @type {string[]} */ ids, /** @type {boolean} */ shielded) => { const fit = ids.filter((id) => !(shielded && WEAPONS[id].two)); return fit.length ? fit : ids; };
  const inKit = ownedWeapons.filter((id) => handedOut.includes(id));
  const weaponId = kept.weapon ?? pick(
    // (Every class's equipment holds a weapon; were one to hold none, any the class is trained with.)
    oneHanded(inKit.length ? inKit : handedOut.filter((id) => trained(training, WEAPONS[id])), owned.shield),
    WEAPON_LEAN, lean, seed, (id) => (mods[arm(id)] === best ? 0.25 : 0),
  );
  const weapon = WEAPONS[weaponId];
  // Weapon Mastery: kinds of weapon whose mastery property they can use. A barbarian's are Melee weapons,
  // a fighter's any, the others' those they are trained with. The weapon in hand first, then the rest carried, then what suits.
  // (Weapon Mastery from two classes: the greater number of the two, of any kind either may master. The SRD does not say they add.)
  const masterOf = (/** @type {{ id: string, level: number }} */ each) => at(MASTERY_COUNT[/** @type {keyof typeof MASTERY_COUNT} */ (each.id)] ?? [], each.level) ?? 0;
  const masterCount = Math.max(...classes.map(masterOf));
  const masterable = Object.keys(WEAPONS).filter((id) => classes.some((each) => masterOf(each) && (each.id === 'barbarian' ? !WEAPONS[id].r : each.id === 'fighter' || trained(training, WEAPONS[id]))));
  const mastered = masterCount ? choose('mastery', masterCount, masterable,
    (options, count) => {
      // The weapon in hand, then the others in the starting equipment, then what suits: a mastery of a weapon not carried is no use.
      const first = [...(options.includes(weaponId) ? [weaponId] : []), ...pickSome(options.filter((id) => id !== weaponId && inKit.includes(id)), WEAPON_LEAN, lean, seed, count)];
      return [...first, ...pickSome(options.filter((id) => !first.includes(id) && handedOut.includes(id)), WEAPON_LEAN, lean, seed, count)];
    }) : [];
  const mastery = (/** @type {string} */ id) => MASTERIES[WEAPON_MASTERY[/** @type {keyof typeof WEAPON_MASTERY} */ (id)]].name;

  // A Shield: left to the ring, the one in the starting equipment,
  // and it stays behind when the weapon in hand needs both hands. Its 2 count only for one trained with Shields.
  const shield = choose('shield', 1, Object.keys(CHOICE_TABLES.shield), () => [owned.shield && !weapon.two ? 'shield' : 'none'],
    { amiss: (chosen) => chosen.filter((id) => id === 'shield' && (!trains.includes('shield') || !!weapon.two)) })[0] === 'shield';
  const shieldCounts = shield && trains.includes('shield');
  // Fighting Styles: for a bow, Archery; for a weapon in both hands, Great Weapon Fighting; else Defense.
  // A Champion's second, at level 7, is whichever of Defense and Two-Weapon Fighting is left.
  // Chosen by hand, they are whatever was chosen.
  const styleCount = classes.filter((each) => each.level >= (FIGHTING_STYLE_AT[each.id] ?? Infinity)).length + (levelIn('fighter') >= 7 ? 1 : 0);
  const styles = styleCount ? choose('style', styleCount, Object.keys(STYLES).filter((id) => !('of' in STYLES[/** @type {keyof typeof STYLES} */ (id)]) || levelIn(/** @type {{ of: string }} */ (STYLES[/** @type {keyof typeof STYLES} */ (id)]).of) > 0), () => {
    const first = weapon.r ? 'archery' : weapon.two ? 'great-weapon' : 'defense';
    return [first, first === 'defense' ? 'two-weapon' : 'defense'];
  }).map((id) => STYLES[/** @type {keyof typeof STYLES} */ (id)].name) : [];
  // And any had as a feat in place of an improvement, after the class's own.
  for (const id of riseFeats.filter((each) => RISE_FEATS[each].style)) {
    const { name } = RISE_FEATS[id];
    if (styles.includes(name)) featAmiss.push(`${name} can be taken only once.`);
    else styles.push(name);
  }
  // Armor Class, one way at a time: the armor's own number, with as much of the Dexterity modifier as it lets
  // count (none of it in Heavy armor, a poor one neither); or in no armor 10 and Dexterity, and with them a
  // barbarian's Constitution (a Shield or not), a monk's Wisdom (with no Shield), or the Charisma of a Draconic sorcerer's scales.
  const scaled = levelIn('sorcerer') >= 3;
  // ("If you have multiple ways to calculate your Armor Class, you can benefit from only one at a time": the best of them.)
  const ways = !bare ? [] : [
    ...classes.filter((each) => CLASSES[each.id].unarmored && !(each.id === 'monk' && shield)).map((each) => ({ ability: /** @type {string} */ (CLASSES[each.id].unarmored), name: 'Unarmored Defense' })),
    ...(scaled ? [{ ability: 'cha', name: 'Draconic Resilience' }] : []),
  ].sort((a, b) => mods[b.ability] - mods[a.ability]);
  const way = ways[0] ?? null;
  const armorClass = armor.base + (armor.dex ? Math.min(mods.dex, armor.dex) : 0) + (way ? mods[way.ability] : 0)
    + (shieldCounts ? SHIELD + (has('shield-1') ? 1 : 0) : 0) + (styles.includes('Defense') && !bare ? 1 : 0) + (has('cloak-of-protection') ? 1 : 0);

  // An attack with a weapon: the arm's modifier, the Proficiency Bonus where they are trained with it, and 2 more
  // with a Ranged weapon for Archery. The damage is the weapon's die (a blowgun's is 1) and the same modifier.
  const mean = (/** @type {string} */ dice) => { const [n, sides] = dice.split('d').map(Number); return sides ? (n * (sides + 1)) / 2 : n; };
  const fistDie = /** @type {string} */ (at(MARTIAL_ARTS, levelIn('monk')));
  const dieOf = (/** @type {Record<string, any>} */ w, /** @type {string} */ own) => (monkWeapon(w) && mean(fistDie) > mean(own) ? fistDie : own);
  const attackWith = (/** @type {string} */ id) => {
    // Bracers of Archery: proficiency with the Longbow and Shortbow, and 2 more damage with them. A +1 weapon is the one in hand: 1 more to hit and for damage.
    const braced = has('bracers-of-archery') && (id === 'longbow' || id === 'shortbow'), plus = has('weapon-1') && id === weaponId ? 1 : 0;
    // A Weapon of Warning is the one in hand too, and is so named (it adds to no number).
    const warning = has('weapon-of-warning') && id === weaponId;
    // Pact of the Blade: the weapon in hand, where it is a Melee one, is the pact weapon. "You have proficiency with the weapon", and
    // "you can use your Charisma modifier for the attack and damage rolls instead of using Strength or Dexterity": used where it is the better.
    const w = WEAPONS[id], pact = invoked.includes('pact-of-the-blade') && id === weaponId && !w.r;
    const a = pact && mods.cha > mods[arm(id)] ? 'cha' : arm(id), skilled = trained(training, w) || braced || pact;
    // Heavy: Disadvantage on attack rolls with a Melee weapon under Strength 13, or a Ranged one under Dexterity 13.
    const unwieldy = !!w.heavy && scores[w.r ? 'dex' : 'str'] < 13;
    return {
      id, name: `${w.name}${warning ? ' of Warning' : ''}${plus ? ', +1' : ''}`, toHit: mods[a] + (skilled ? PROFICIENCY : 0) + (styles.includes('Archery') && w.r ? 2 : 0) + plus, die: dieOf(w, w.dmg), modifier: mods[a] + plus + (braced ? 2 : 0), type: w.type, trained: skilled,
      ...(plus ? { magicBonus: plus } : {}),
      ability: a, properties: weaponProperties(w), ...(w.v ? { versatile: dieOf(w, w.v) } : {}), ...(w.range || w.thrown ? { range: (w.range ?? w.thrown).slice(0, 2) } : {}),
      ...(mastered.includes(id) ? { mastery: mastery(id) } : {}), unwieldy,
    };
  };
  /** An attack in a few words: what is rolled to hit and for damage, and what else the weapon does. */
  const brief = (/** @type {ReturnType<typeof attackWith>} */ a) => [
    `${signed(a.toHit)} to hit`, `${a.die}${a.modifier ? signed(a.modifier) : ''} ${a.type}${a.versatile ? ` (${a.versatile}${a.modifier ? signed(a.modifier) : ''} in two hands)` : ''}`,
    ...a.properties, ...(a.mastery ? [`mastery ${a.mastery}`] : []), ...(a.trained ? [] : ['not trained']), ...(a.unwieldy ? ['Disadvantage to hit (Heavy)'] : []),
  ].join(', ');
  // The weapons carried, the one in hand first: left to the ring, those of the starting equipment. By hand, any
  // of the Weapons table and any number, each listed with this character's own numbers; past a few they are named and given no attack.
  const carried = choose('carried', Infinity, Object.keys(WEAPONS), () => [...new Set([weaponId, ...ownedWeapons])],
    { any: true, amiss: (chosen) => chosen.filter((id) => id !== weaponId).slice(MOST_CARRIED - 1), label: (id) => `${WEAPONS[id].name}: ${brief(attackWith(id))}` });
  const armed = [...new Set([weaponId, ...carried])].slice(0, MOST_CARRIED).map(attackWith);
  const [inHand] = armed;
  // A monk's Unarmed Strike, after the weapons: Martial Arts is built on it ("You can roll 1d6 in place of the normal damage of your
  // Unarmed Strike", and Dexterity in place of Strength). In armor or with a Shield it is anybody's: Strength, and 1 and the modifier.
  const fist = monkish && mods.dex > mods.str ? 'dex' : 'str';
  const unarmed = { id: 'unarmed-strike', name: 'Unarmed Strike', toHit: mods[fist] + PROFICIENCY, die: monkish ? fistDie : '1', modifier: mods[fist], type: 'bludgeoning', trained: true, ability: fist, properties: [], unwieldy: false };
  const attacks = [...armed, ...(levelIn('monk') > 0 ? [unarmed] : [])];
  // What is worn or carried and is not in the starting equipment.
  const besides = [
    ...(bare || armorId === owned.armor ? [] : [armor.name]), ...(shield && !owned.shield ? ['Shield'] : []),
    ...armed.filter((a) => !ownedWeapons.includes(a.id)).map((a) => a.name),
  ];
  // Feet more of Speed, by each class that gives them. A barbarian's Fast Movement and a ranger's Roving are lost in Heavy armor;
  // a monk's Unarmored Movement in any armor or with a Shield.
  const swiftOf = (/** @type {{ id: string, level: number }} */ each) => at(SWIFT[each.id] ?? [], each.level) ?? 0;
  const swiftHolds = (/** @type {string} */ id) => (id === 'monk' ? bare && !shield : armor.kind !== 'heavy');
  const swift = classes.reduce((sum, each) => sum + (swiftHolds(each.id) ? swiftOf(each) : 0), 0);
  // Mithral Armor (Medium or Heavy, and not Hide) has no Strength to ask for and no Disadvantage on Stealth.
  const mithral = has('mithral-armor') && (armor.kind === 'medium' || armor.kind === 'heavy') && armorId !== 'hide';
  const slowed = 'str' in armor && scores.str < armor.str && !mithral;
  /** What the armor and the Shield do to this wearer besides the Armor Class, each as a sentence. */
  const armorNotes = [
    ...(armorTrained ? [] : [`No training with ${ARMOR_KINDS[armor.kind]} armor: Disadvantage on any D20 Test that involves Strength or Dexterity, and no spells can be cast.`]),
    ...(shield && !shieldCounts ? ['No training with Shields: it adds nothing to Armor Class.'] : []),
    ...(shield && weapon.two ? [`The ${weapon.name} needs both hands: the Shield is not held while it is used.`] : []),
    ...(slowed ? [`Strength under ${armor.str}: Speed is 10 feet less.`] : []),
    ...('loud' in armor && !mithral ? ['Disadvantage on Dexterity (Stealth) checks.'] : []),
    ...(levelIn('monk') > 0 && !(bare && !shield) ? [`Martial Arts, Unarmored Defense${levelIn('monk') >= 2 ? ' and Unarmored Movement' : ''} need no armor and no Shield.`] : []),
    ...classes.filter((each) => each.id !== 'monk' && swiftOf(each) && !swiftHolds(each.id)).map((each) => `${each.id === 'barbarian' ? 'Fast Movement' : 'Roving'} gives no more Speed in Heavy armor.`),
  ];

  // Saving throws: the class's two; all six for a monk from level 14 (Disciplined Survivor); Wisdom and Charisma
  // too for a rogue from 15 (Slippery Mind). A paladin's Aura of Protection, from 6, adds to every one of them.
  const saves = levelIn('monk') >= 14 ? [...ABILITIES] : levelIn('rogue') >= 15 ? [...new Set([...cls.saves, 'wis', 'cha'])] : cls.saves;
  const aura = levelIn('paladin') >= 6 ? Math.max(1, mods.cha) : 0;
  // A Cloak of Protection: 1 more to Armor Class and to every saving throw.
  const cloaked = has('cloak-of-protection') ? 1 : 0;
  // What the class's features come to in numbers at this level.
  const attackCount = Math.max(...classes.map((each) => at(ATTACKS[each.id] ?? [], each.level) ?? 1));
  const channels = Math.max(...classes.map((each) => (CHANNEL[each.id] && at(CHANNEL[each.id], each.level)) || 0));
  const play = [];
  if (attackCount > 1) play.push(`${attackCount} attacks with the Attack action`);
  if (levelIn('barbarian') > 0) play.push(`Rage: ${at(RAGES, levelIn('barbarian'))} a day, +${at(RAGE_DAMAGE, levelIn('barbarian'))} damage`);
  if (levelIn('bard') > 0) play.push(`Bardic Inspiration: ${at(INSPIRATION_DIE, levelIn('bard'))}, ${Math.max(1, mods.cha)} uses`);
  if (channels) play.push(`Channel Divinity: ${channels} uses`);
  if (levelIn('druid') >= 2) play.push(`Wild Shape: ${at(WILD_SHAPES, levelIn('druid'))} uses`);
  if (levelIn('fighter') > 0) {
    const fighter = levelIn('fighter');
    play.push(`Second Wind: ${at(SECOND_WINDS, fighter)} uses`);
    if (fighter >= 2) play.push(`Action Surge: ${at(ACTION_SURGES, fighter) === 1 ? 'one use' : 'two uses'}`);
    if (fighter >= 3) play.push(`Critical Hit on a ${at(CRITICAL, fighter)}`);
  }
  // (A monk's Unarmed Strike is among the attacks.)
  if (levelIn('monk') >= 2) play.push(`Focus Points: ${levelIn('monk')}`);
  if (levelIn('paladin') > 0) play.push(`Lay On Hands: ${5 * levelIn('paladin')} Hit Points to give`);
  if (aura) play.push(`Aura of Protection: +${aura} to every saving throw, their own and their allies’ within ${levelIn('paladin') >= 18 ? 30 : 10} feet`);
  // What other traits and features come to in numbers for this character (each read from its own text in the SRD, 2026-12-06).
  const wise = Math.max(1, mods.wis);
  if (speciesId === 'orc') play.push(`Adrenaline Rush: ${PROFICIENCY} uses, ${PROFICIENCY} Temporary Hit Points each`);
  if (speciesId === 'dwarf') play.push(`Stonecunning: Tremorsense 60 feet for 10 minutes, ${PROFICIENCY} uses`);
  if (levelIn('barbarian') >= 3) play.push(`Frenzy: ${at(RAGE_DAMAGE, levelIn('barbarian'))}d6 more damage`);
  if (levelIn('cleric') >= 3) play.push(`Preserve Life: ${5 * levelIn('cleric')} Hit Points to restore`);
  if (levelIn('cleric') >= 5) play.push(`Sear Undead: ${wise}d8 Radiant`);
  if (levelIn('druid') >= 6) play.push(`Natural Recovery: wins back spell slots worth ${Math.ceil(levelIn('druid') / 2)} levels in all`);
  if (levelIn('fighter') >= 9) play.push(`Indomitable: ${levelIn('fighter') >= 17 ? 3 : levelIn('fighter') >= 13 ? 2 : 1} ${levelIn('fighter') >= 13 ? 'uses' : 'use'}, +${levelIn('fighter')} to the roll made again`);
  if (levelIn('fighter') >= 18) play.push(`Heroic Rally: ${5 + mods.con} Hit Points a turn while Bloodied`);
  if (levelIn('monk') >= 3) play.push(`Deflect Attacks: takes 1d10${signed(mods.dex + levelIn('monk'))} off the damage`);
  if (levelIn('monk') >= 6) play.push(`Wholeness of Body: ${wise} ${wise === 1 ? 'use' : 'uses'}`);
  if (levelIn('ranger') >= 10) play.push(`Tireless: 1d8${mods.wis ? signed(mods.wis) : ''} Temporary Hit Points, ${wise} ${wise === 1 ? 'use' : 'uses'}`);
  if (levelIn('ranger') >= 14) play.push(`Nature’s Veil: ${wise} ${wise === 1 ? 'use' : 'uses'}`);
  if (levelIn('sorcerer') > 0) play.push('Innate Sorcery: 2 uses');
  if (levelIn('warlock') >= 3) play.push(`Dark One’s Blessing: ${Math.max(1, mods.cha + levelIn('warlock'))} Temporary Hit Points`);
  if (prey) play.push(`${prey.name}${prey === PREY.colossus ? ': 1d8 more damage, once a turn, to a creature missing Hit Points' : ''}`);
  if (tactic) play.push(tactic.name);
  if (strike === 'divine') play.push(`Divine Strike: ${levelIn('cleric') >= 14 ? 2 : 1}d8 more Necrotic or Radiant damage on a weapon hit, once a turn`);
  if (strike === 'potent') play.push(`Potent Spellcasting: ${signed(mods.wis)} damage with cleric cantrips`);
  if (fury === 'primal') play.push(`Primal Strike: ${levelIn('druid') >= 15 ? 2 : 1}d8 more Cold, Fire, Lightning or Thunder damage on a weapon hit, once a turn`);
  if (fury === 'potent') play.push(`Potent Spellcasting: ${signed(mods.wis)} damage with druid cantrips`);
  // A dragonborn's breath: a Dexterity save against 8, the Constitution modifier and the Proficiency Bonus; as many times a day as that bonus.
  if (dragonKind) play.push(`Breath Weapon: ${1 + [5, 11, 17].filter((from) => level >= from).length}d10 ${dragonKind.damage}, Dexterity save DC ${8 + mods.con + PROFICIENCY}, ${PROFICIENCY} uses`);
  if (giant) play.push(`${giant.name}: ${PROFICIENCY} uses`);
  if (levelIn('ranger') > 0) play.push(`Favored Enemy: Hunter’s Mark ${at(FAVORED_ENEMY, levelIn('ranger'))} times without a slot`);
  if (levelIn('rogue') > 0) play.push(`Sneak Attack: ${Math.ceil(levelIn('rogue') / 2)}d6`);
  if (levelIn('sorcerer') >= 2) play.push(`Sorcery Points: ${levelIn('sorcerer')}`);
  if (levelIn('warlock') > 0) play.push(`Eldritch Invocations: ${at(INVOCATIONS, levelIn('warlock'))}`);
  if (levelIn('wizard') > 0) play.push(`Arcane Recovery: wins back spell slots worth ${Math.ceil(levelIn('wizard') / 2)} ${levelIn('wizard') > 2 ? 'levels' : 'level'} in all`);

  // What of that runs down in play and comes back, each as a counter for a file (`counters`): an id that holds from level to
  // level, a name, how many at most, and the rest that brings them all back (`rest`: a Short Rest, or only a Long one), with
  // how many a Short Rest brings back where only a Long one brings all (`shortRest`). Each from its own words in the SRD (2026-12-13).
  /** @type {{ id: string, name: string, max: number, rest: 'short' | 'long', shortRest?: number }[]} */
  const uses = [];
  const use = (/** @type {string} */ id, /** @type {string} */ name, /** @type {number} */ max, /** @type {'short' | 'long'} */ rest = 'long', shortRest = 0) => { uses.push({ id, name, max, rest, ...(shortRest ? { shortRest } : {}) }); };
  // And the dice of a feature or a trait, each as a roll for a file (`rolls`): damage, or `other` (Hit Points won back, damage
  // taken off). One that is of a thing with a counter has that counter's id.
  /** @type {{ id: string, name: string, kind: 'damage' | 'other', dice: string, modifier: number }[]} */
  const featureRolls = [];
  const rolled = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ dice, modifier = 0, /** @type {'damage' | 'other'} */ kind = 'other') => { featureRolls.push({ id, name, kind, dice, modifier }); };
  if (levelIn('barbarian') > 0) {
    // "You regain one expended use when you finish a Short Rest, and you regain all expended uses when you finish a Long Rest."
    use('rage', 'Rage', at(RAGES, levelIn('barbarian')), 'long', 1);
    if (levelIn('barbarian') >= 3) rolled('frenzy', 'Frenzy', `${at(RAGE_DAMAGE, levelIn('barbarian'))}d6`, 0, 'damage');
  }
  if (levelIn('bard') > 0) {
    // All on a Long Rest; on a Short one too from level 5 (Font of Inspiration).
    use('bardic-inspiration', 'Bardic Inspiration', Math.max(1, mods.cha), levelIn('bard') >= 5 ? 'short' : 'long');
    rolled('bardic-inspiration', 'Bardic Inspiration', `1${at(INSPIRATION_DIE, levelIn('bard'))}`);
  }
  if (channels) use('channel-divinity', 'Channel Divinity', channels, 'long', 1);
  if (levelIn('cleric') >= 5) rolled('sear-undead', 'Sear Undead', `${wise}d8`, 0, 'damage');
  if (strike === 'divine') rolled('divine-strike', 'Divine Strike', `${levelIn('cleric') >= 14 ? 2 : 1}d8`, 0, 'damage');
  if (levelIn('druid') >= 2) use('wild-shape', 'Wild Shape', at(WILD_SHAPES, levelIn('druid')), 'long', 1);
  if (fury === 'primal') rolled('primal-strike', 'Primal Strike', `${levelIn('druid') >= 15 ? 2 : 1}d8`, 0, 'damage');
  if (levelIn('fighter') > 0) {
    const fighter = levelIn('fighter');
    use('second-wind', 'Second Wind', at(SECOND_WINDS, fighter), 'long', 1);
    // "Regain Hit Points equal to 1d10 plus your Fighter level."
    rolled('second-wind', 'Second Wind', '1d10', fighter);
    // Tactical Mind, from level 2: "you roll 1d10 and add the number rolled to the ability check" (it spends a use of Second Wind).
    if (fighter >= 2) rolled('tactical-mind', 'Tactical Mind', '1d10');
    if (fighter >= 2) use('action-surge', 'Action Surge', at(ACTION_SURGES, fighter), 'short');
    if (fighter >= 9) use('indomitable', 'Indomitable', fighter >= 17 ? 3 : fighter >= 13 ? 2 : 1);
  }
  if (levelIn('monk') > 0) {
    const monk = levelIn('monk');
    if (monk >= 2) use('focus-points', 'Focus Points', monk, 'short');
    if (monk >= 3) rolled('deflect-attacks', 'Deflect Attacks', '1d10', mods.dex + monk);
    if (monk >= 6) {
      use('wholeness-of-body', 'Wholeness of Body', wise);
      // "Roll your Martial Arts die. You regain a number of Hit Points equal to the number rolled plus your Wisdom modifier."
      rolled('wholeness-of-body', 'Wholeness of Body', fistDie, mods.wis);
    }
  }
  if (levelIn('paladin') > 0) use('lay-on-hands', 'Lay On Hands (Hit Points)', 5 * levelIn('paladin'));
  if (levelIn('ranger') > 0) {
    use('favored-enemy', 'Favored Enemy (Hunter’s Mark)', at(FAVORED_ENEMY, levelIn('ranger')));
    if (prey === PREY.colossus) rolled('colossus-slayer', 'Colossus Slayer', '1d8', 0, 'damage');
    if (levelIn('ranger') >= 10) { use('tireless', 'Tireless', wise); rolled('tireless', 'Tireless', '1d8', mods.wis); }
  }
  if (levelIn('rogue') > 0) rolled('sneak-attack', 'Sneak Attack', `${Math.ceil(levelIn('rogue') / 2)}d6`, 0, 'damage');
  if (levelIn('sorcerer') > 0) {
    use('innate-sorcery', 'Innate Sorcery', 2);
    if (levelIn('sorcerer') >= 2) use('sorcery-points', 'Sorcery Points', levelIn('sorcerer'));
  }
  if (dragonKind) {
    use('breath-weapon', 'Breath Weapon', PROFICIENCY);
    rolled('breath-weapon', `Breath Weapon (${dragonKind.damage})`, `${1 + [5, 11, 17].filter((from) => level >= from).length}d10`, 0, 'damage');
  }
  if (speciesId === 'dwarf') use('stonecunning', 'Stonecunning', PROFICIENCY);
  if (speciesId === 'orc') use('adrenaline-rush', 'Adrenaline Rush', PROFICIENCY, 'short');
  if (giant) use('giant-ancestry', giant.name, PROFICIENCY);
  // The second round (2026-12-13): what is had once between Long Rests, and more dice. Each from its own words in the SRD.
  // A giant's gift that is rolled for: Fire's Burn 1d10, Frost's Chill 1d6, Storm's Thunder 1d8, and Stone's Endurance, which takes 1d12 and the Constitution modifier off.
  if (giant === GIFTS.fire) rolled('giant-ancestry', giant.name, '1d10', 0, 'damage');
  if (giant === GIFTS.frost) rolled('giant-ancestry', giant.name, '1d6', 0, 'damage');
  if (giant === GIFTS.storm) rolled('giant-ancestry', giant.name, '1d8', 0, 'damage');
  if (giant === GIFTS.stone) rolled('giant-ancestry', giant.name, '1d12', mods.con);
  if (speciesId === 'orc') use('relentless-endurance', 'Relentless Endurance', 1);
  if (speciesId === 'dragonborn' && level >= 5) use('draconic-flight', 'Draconic Flight', 1);
  if (speciesId === 'goliath' && level >= 5) use('large-form', 'Large Form', 1);
  if (levelIn('barbarian') >= 9) rolled('brutal-strike', 'Brutal Strike', `${levelIn('barbarian') >= 17 ? 2 : 1}d10`, 0, 'damage');
  // Divine Spark: "Roll 1d8 and add your Wisdom modifier", to heal or to harm; a d8 more at levels 7, 13 and 18.
  if (levelIn('cleric') >= 2) rolled('divine-spark', 'Divine Spark', `${1 + [7, 13, 18].filter((from) => levelIn('cleric') >= from).length}d8`, mods.wis);
  if (levelIn('cleric') >= 10) use('divine-intervention', 'Divine Intervention', 1);
  if (levelIn('druid') > 0) {
    // Land's Aid: 2d6 to harm and to heal, 3d6 from level 10 and 4d6 from 14 (it spends a use of Wild Shape).
    const druid = levelIn('druid');
    if (druid >= 3) rolled('lands-aid', 'Land’s Aid', `${druid >= 14 ? 4 : druid >= 10 ? 3 : 2}d6`);
    if (druid >= 5) use('wild-resurgence', 'Wild Resurgence (a level 1 spell slot)', 1);
    if (druid >= 6) { use('natural-recovery', 'Natural Recovery (spell slots)', 1); use('natural-recovery-spell', 'Natural Recovery (a Circle spell)', 1); }
  }
  if (levelIn('monk') >= 2) {
    // "Roll your Martial Arts die, and regain a number of Hit Points equal to your Monk level plus the number rolled."
    use('uncanny-metabolism', 'Uncanny Metabolism', 1);
    rolled('uncanny-metabolism', 'Uncanny Metabolism', fistDie, levelIn('monk'));
  }
  if (levelIn('paladin') > 0) {
    if (levelIn('paladin') >= 2) use('divine-smite', 'Divine Smite (without a slot)', 1);
    if (levelIn('paladin') >= 5) use('find-steed', 'Find Steed (without a slot)', 1);
  }
  if (levelIn('ranger') >= 14) use('natures-veil', 'Nature’s Veil', wise);
  if (levelIn('sorcerer') >= 5) use('sorcerous-restoration', 'Sorcerous Restoration', 1);
  if (levelIn('warlock') > 0) {
    const warlock = levelIn('warlock');
    const pactSlot = LEVELS.warlock.casting.slots[warlock - 1].findLastIndex((/** @type {number} */ n) => n > 0) + 1;
    if (warlock >= 2) use('magical-cunning', 'Magical Cunning', 1);
    if (warlock >= 6) { use('dark-ones-own-luck', 'Dark One’s Own Luck', Math.max(1, mods.cha)); rolled('dark-ones-own-luck', 'Dark One’s Own Luck', '1d10'); }
    if (warlock >= 9) use('contact-patron', 'Contact Patron (Contact Other Plane)', 1);
    // Eldritch Smite: "an extra 1d8 Force damage, plus another 1d8 per level of the spell slot": a warlock's slots are all of one level.
    if (invoked.includes('eldritch-smite')) rolled('eldritch-smite', 'Eldritch Smite', `${pactSlot + 1}d8`, 0, 'damage');
    if (invoked.includes('lifedrinker')) rolled('lifedrinker', 'Lifedrinker', '1d6', 0, 'damage');
    if (invoked.includes('gift-of-the-depths')) use('gift-of-the-depths', 'Water Breathing (Gift of the Depths)', 1);
  }
  if (levelIn('wizard') > 0) use('arcane-recovery', 'Arcane Recovery', 1);

  // What a feature or a trait comes to that is neither counted nor rolled, for a file (`numbers`): a name and a value in a
  // few words, to show. One that is of a thing with a counter or a roll has its id.
  /** @type {{ id: string, name: string, value: string }[]} */
  const numbers = [];
  const number = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ value) => { numbers.push({ id, name, value }); };
  const half = (/** @type {string} */ id) => Math.ceil(levelIn(id) / 2);
  if (attackCount > 1) number('attacks', 'Attacks with the Attack action', String(attackCount));
  if (levelIn('barbarian') > 0) number('rage', 'Rage Damage', `+${at(RAGE_DAMAGE, levelIn('barbarian'))}`);
  if (levelIn('fighter') >= 3) number('critical-hit', 'Critical Hit', `on a ${at(CRITICAL, levelIn('fighter'))}`);
  if (levelIn('fighter') >= 9) number('indomitable', 'Indomitable', `+${levelIn('fighter')} to the roll made again`);
  // "The save DC equals 8 plus your Wisdom modifier and Proficiency Bonus"; a rogue's, "8 plus your Dexterity modifier and Proficiency Bonus".
  // Slow Fall, from monk level 4: "reduce any damage you take from the fall by an amount equal to five times your Monk level".
  if (levelIn('monk') >= 4) number('slow-fall', 'Slow Fall', `${5 * levelIn('monk')} less damage from a fall`);
  if (levelIn('monk') >= 2) number('focus-points', 'Focus save DC', String(8 + mods.wis + PROFICIENCY));
  if (levelIn('rogue') >= 5) number('cunning-strike', 'Cunning Strike save DC', String(8 + mods.dex + PROFICIENCY));
  if (dragonKind) number('breath-weapon', 'Breath Weapon save', `Dexterity, DC ${8 + mods.con + PROFICIENCY}`);
  if (speciesId === 'orc') number('adrenaline-rush', 'Adrenaline Rush', `${PROFICIENCY} Temporary Hit Points`);
  if (levelIn('cleric') >= 3) number('preserve-life', 'Preserve Life', `${5 * levelIn('cleric')} Hit Points to restore`);
  if (aura) number('aura-of-protection', 'Aura of Protection', `+${aura} to saving throws, theirs and their allies’ within ${levelIn('paladin') >= 18 ? 30 : 10} feet`);
  if (levelIn('warlock') >= 3) number('dark-ones-blessing', 'Dark One’s Blessing', `${Math.max(1, mods.cha + levelIn('warlock'))} Temporary Hit Points`);
  if (levelIn('warlock') >= 2) number('magical-cunning', 'Magical Cunning', `${Math.ceil(LEVELS.warlock.casting.slots[levelIn('warlock') - 1].reduce((/** @type {number} */ sum, /** @type {number} */ n) => sum + n, 0) / 2)} Pact Magic ${Math.ceil(LEVELS.warlock.casting.slots[levelIn('warlock') - 1].reduce((/** @type {number} */ sum, /** @type {number} */ n) => sum + n, 0) / 2) === 1 ? 'slot' : 'slots'} won back`);
  if (levelIn('wizard') > 0) number('arcane-recovery', 'Arcane Recovery', `spell slots worth ${half('wizard')} ${half('wizard') === 1 ? 'level' : 'levels'} in all, none of level 6 or more`);
  if (levelIn('druid') >= 6) number('natural-recovery', 'Natural Recovery', `spell slots worth ${half('druid')} levels in all, none of level 6 or more`);
  if (levelIn('sorcerer') >= 5) number('sorcerous-restoration', 'Sorcerous Restoration', `${Math.floor(levelIn('sorcerer') / 2)} Sorcery Points won back`);
  if (strike === 'potent') number('potent-spellcasting', 'Potent Spellcasting', `${signed(mods.wis)} damage with cleric cantrips`);
  if (fury === 'potent') number(strike === 'potent' ? 'potent-spellcasting-druid' : 'potent-spellcasting', 'Potent Spellcasting', `${signed(mods.wis)} damage with druid cantrips`);

  // Spells. A caster's own: cantrips, and prepared spells of every level it has slots for, as many
  // as its table gives at this level; or exactly those kept by hand that are on its list, however many.
  // Spell slots. One class with Spellcasting has its own table's. Two have one table between them (SRD, "Multiclassing"), by
  // every level of bard, cleric, druid, sorcerer and wizard and half the levels, rounded up, of paladin and ranger: its rows
  // are a wizard's. Pact Magic's slots are a warlock's own, beside them.
  const slotCasters = casters.filter((each) => !CASTING[each.id].pact);
  const together = slotCasters.reduce((sum, each) => sum + (HALF_CASTERS.includes(each.id) ? Math.ceil(each.level / 2) : each.level), 0);
  /** @type {number[] | null} */
  const spellSlots = slotCasters.length > 1 ? LEVELS.wizard.casting.slots[together - 1] : slotCasters.length ? LEVELS[slotCasters[0].id].casting.slots[slotCasters[0].level - 1] : null;
  /** @type {number[] | null} */
  const pactSlots = levelIn('warlock') > 0 ? LEVELS.warlock.casting.slots[levelIn('warlock') - 1] : null;
  // A Wand of the War Mage, +1: 1 more to spell attack rolls.
  const warMage = has('wand-of-the-war-mage-1') ? 1 : 0;
  const bonus = (/** @type {string} */ a) => ({
    ability: ABILITY_NAMES[a], attack: signed(mods[a] + PROFICIENCY + warMage), save: String(8 + mods[a] + PROFICIENCY),
    abilityId: a, attackBonus: mods[a] + PROFICIENCY + warMage, saveDC: 8 + mods[a] + PROFICIENCY,
  });
  const known = new Set();
  // A subclass's own spells, always prepared and not counted among the rest. A Circle of the Land
  // druid's are those of a kind of land.
  // A species' lineage or legacy: its spells are had already, so the class need not choose them.
  // Armor that asks for more Strength than its wearer has slows them by 10 feet.
  let speed = species.speed + swift - (slowed ? 10 : 0);
  // A ranger climbs and swims as fast as they walk from level 6 (Roving).
  const roving = levelIn('ranger') >= 6;
  // A Thief climbs as fast as they walk from rogue level 3 (Second-Story Work: "You gain a Climb Speed equal to your Speed").
  const climber = levelIn('rogue') >= 3;
  const lineage = LINEAGES[speciesId];
  // One kept by hand holds only for the species it is a lineage of.
  const lineageByHand = !!lineage && Object.hasOwn(lineage.choices, kept.lineage ?? '');
  const lineageId = !lineage ? '' : lineageByHand ? /** @type {string} */ (kept.lineage) : pick(Object.keys(lineage.choices), LINEAGE_LEAN, lean, seed);
  const choice = lineage ? lineage.choices[lineageId] : null;
  // The land is one that gives no spell the lineage gives at any level (so the same land at every
  // level, and no spell twice): the lineage is for life, and the land can be changed any morning.
  // A High Elf's cantrip is Prestidigitation, or any other wizard cantrip in its place.
  const swapped = lineageId === 'high' ? choose('cantrip', 1, Object.keys(CHOICE_TABLES.cantrip), () => ['prestidigitation'])[0] : '';
  const lineSpells = choice ? choice.spells.map((/** @type {string} */ id) => (swapped && id === 'prestidigitation' ? swapped : id)) : [];
  const born = choice ? [...(lineage.also ?? []), ...lineSpells, choice.at3, choice.at5] : [];
  const lands = Object.keys(LANDS).filter((id) => !Object.values(LANDS[id].spells).flat().some((spell) => born.includes(spell)));
  const land = levelIn('druid') >= 3 ? LANDS[choose('land', 1, lands, (options) => [pick(options, LAND_LEAN, lean, seed)], { only: true })[0]] : null;
  // (Class by class. One that both classes' subclasses give is had from each, and said to be: "Each spell you prepare is associated
  // with one of your classes, and you use the spellcasting ability of that class": found by the read of two-class sheets, 2026-12-14.)
  /** @type {string[][]} */
  const alwaysBy = [];
  classes.forEach((each, i) => alwaysBy.push(subclasses[i] ? upTo(each.id === 'druid' && land ? land.spells : SUBCLASS_SPELLS[each.id] ?? {}, each.level).filter((id) => SPELLS[id]) : []));
  const always = [...new Set(alwaysBy.flat())];
  for (const id of always) known.add(id);
  const inherited = choice ? [...(lineage.also ?? []), ...lineSpells, ...(level >= 3 && choice.at3 ? [choice.at3] : []), ...(level >= 5 && choice.at5 ? [choice.at5] : [])].filter((id) => SPELLS[id]) : [];
  if (choice) speed += (choice.speed ?? species.speed) - species.speed;
  for (const id of inherited) known.add(id);
  // Spells a class feature always has prepared; one had already from the species is not given again.
  const featured = classes.flatMap((each) => (FEATURE_SPELLS[each.id] ?? []).filter(([from]) => each.level >= from)
    .map(([, source, ids, note]) => ({ source, note, of: each.id, spells: ids.filter((id) => SPELLS[id] && !known.has(id)) }))).filter((feature) => feature.spells.length);
  for (const id of featured.flatMap((feature) => feature.spells)) known.add(id);
  // A Blessed Warrior's two cleric cantrips, or a Druidic Warrior's two druid cantrips.
  const warriorStyle = Object.values(STYLES).find((style) => 'list' in style && styles.includes(style.name));
  /** @type {string[]} */
  let warriorSpells = [], warriorTwice = [];
  if (warriorStyle && 'list' in warriorStyle) {
    warriorSpells = choose('warrior', 2, listed(warriorStyle.list, 0), (options, count) => pickSome(options.filter((id) => !known.has(id)), SPELL_LEAN, lean, seed, count));
    warriorTwice = warriorSpells.filter((id) => known.has(id));
    for (const id of warriorSpells) known.add(id);
  }
  // A College of Lore bard's Magical Discoveries, at level 6: two cleric, druid or wizard spells, cantrips or of a
  // level there are slots for, always prepared. One had already is said to be.
  /** @type {string[]} */
  let discovered = [], discoveredTwice = [];
  if (levelIn('bard') >= 6) {
    const top = LEVELS.bard.casting.slots[levelIn('bard') - 1].findLastIndex((n) => n > 0) + 1;
    discovered = choose('discoveries', 2, Object.keys(CHOICE_TABLES.discoveries).filter((id) => SPELLS[id].level <= top),
      (options, count) => pickSome(options.filter((id) => !known.has(id) && !SPELLS[id].classes.includes('bard')), SPELL_LEAN, lean, seed, count));
    discoveredTwice = discovered.filter((id) => known.has(id));
    for (const id of discovered) known.add(id);
  }
  // The Magic Initiate feat (there is never more than one). Its spells kept by hand hold only while
  // every one of them is on the feat's list; they are had already, so the class need not choose them.
  const initiateFeat = feats.find((feat) => feat.startsWith('Magic Initiate (')) ?? '';
  const initiateOf = initiateFeat.slice(16, -1).toLowerCase();
  const asked = (kept.initiate ?? '').split('.').filter(Boolean);
  const featByHand = initiateOf && asked.every((id) => SPELLS[id]?.level <= 1 && SPELLS[id].classes.includes(initiateOf)) ? asked : [];
  const featTwice = featByHand.filter((id) => known.has(id));
  for (const id of featByHand) known.add(id);
  const byLevel = (/** @type {string} */ a, /** @type {string} */ b) => SPELLS[a].level - SPELLS[b].level || SPELLS[a].name.localeCompare(SPELLS[b].name);
  /**
   * The spells of one class that casts, at the level had in it: "You determine what spells you can prepare for each class
   * individually, as if you were a single-classed member of that class." `wanted`: those kept by hand for it.
   * @param {string} classId @param {number} level @param {string[]} wanted
   */
  const castAs = (classId, level, wanted) => {
    const casting = CASTING[classId], table = LEVELS[classId].casting;
    // (Its own table's slots: what it may prepare is by these, whatever slots there are to cast with.)
    const slots = table.slots[level - 1];
    const highest = slots.findLastIndex((n) => n > 0) + 1;
    // One more cantrip for a Thaumaturge or a Magician.
    const allowed = { cantrips: table.cantrips[level - 1] + (sacredOf(classId) && 'cantrip' in /** @type {object} */ (sacredOf(classId)) ? 1 : 0), prepared: table.prepared[level - 1] };
    /** Every spell on the class's list that can be cast yet, by level; cantrips first. */
    const list = Array.from({ length: highest + 1 }, (_, l) => listed(classId, l));
    // A bard from level 10 may prepare cleric, druid and wizard spells too (Magical Secrets). Left to the ring
    // they keep to their own list; by hand, any of the four.
    const secrets = levelIn('bard') >= 10 ? ['cleric', 'druid', 'wizard'] : [];
    const wide = list.map((ids, l) => (l === 0 ? ids : [...new Set([...ids, ...secrets.flatMap((other) => listed(other, l))])].sort((a, b) => SPELLS[a].name.localeCompare(SPELLS[b].name))));
    const onList = (/** @type {string} */ id) => !!SPELLS[id] && (SPELLS[id].classes.includes(classId) || (SPELLS[id].level > 0 && secrets.some((other) => SPELLS[id].classes.includes(other))));
    // Spells kept by hand hold only while every one of them is on this class's list: kept for a
    // wizard, they mean nothing to a cleric. Those too high to cast yet wait until they can be.
    // A wizard's book is filled level by level: "It starts with six level 1 Wizard spells", and "whenever you gain a Wizard level after 1, add two
    // Wizard spells ... of a level for which you have spell slots"; an Evoker adds two Evocation spells of level 2 or lower at level 3 and one more
    // with each new level of slots. So of spells of a level or higher it holds at most those gained since there were slots of that level
    // (which come at wizard level 2 x the level - 1). Found by the read of two-class sheets, 2026-12-14: the ring had filled it from any level.
    const mostOf = (/** @type {number} */ l) => (l <= 1 ? Infinity : level < 2 * l - 1 ? 0 : 2 * (level - 2 * l + 2) + (level >= 3 ? (l <= 2 ? 2 : 0) + Math.max(0, highest - Math.max(3, l) + 1) : 0));
    /** Spells taken in the order given while the book could hold them beside those it has; `less`: places of a level or higher kept for others. */
    const within = (/** @type {string[]} */ ranked, /** @type {string[]} */ have, /** @type {number} */ count, less = (/** @type {number} */ l) => 0 * l) => {
      const levels = have.map((id) => SPELLS[id].level), got = [];
      for (const id of ranked) {
        if (got.length >= count) break;
        const of = SPELLS[id].level;
        if (Array.from({ length: of }, (_, i) => i + 1).every((l) => levels.filter((each) => each >= l).length < mostOf(l) - less(l))) { got.push(id); levels.push(of); }
      }
      return got;
    };
    const byHand = wanted.every(onList) ? wanted.filter((id) => wide.some((ids) => ids.includes(id))) : [];
    let cantrips, prepared;
    if (byHand.length) {
      cantrips = byHand.filter((id) => SPELLS[id].level === 0);
      prepared = byHand.filter((id) => SPELLS[id].level > 0);
    } else {
      const open = (/** @type {string[]} */ ids) => ids.filter((id) => !known.has(id));
      // A warlock with an invocation that needs a damaging cantrip takes Eldritch Blast first, and Poison Spray for a second taking.
      // (One already known another way, as Poison Spray may be by a feat, is not taken twice.)
      const blast = (classId === 'warlock' ? wantsBlast : []).filter((id) => list[0].includes(id) && !known.has(id)).slice(0, allowed.cantrips);
      cantrips = [...blast, ...pickSome(open(list[0]).filter((id) => !blast.includes(id)), SPELL_LEAN, lean, seed, allowed.cantrips - blast.length)];
      // One of each level there are slots for, the highest first; then whatever suits best.
      // A wizard prepares from the book, and the book was filled level by level (`mostOf`): the ring takes no more of the higher levels
      // than it could hold, less those an Evoker's Evocation Savant is to add.
      const kept2 = (/** @type {number} */ l) => (casting.book && level >= 3 ? Math.max(0, highest - Math.max(3, l) + 1) + (l <= 2 ? 2 : 0) : 0);
      const fits = (/** @type {string[]} */ ranked, /** @type {string[]} */ have, /** @type {number} */ count) => within(ranked, have, count, kept2);
      prepared = [];
      for (let l = highest; l >= 1 && prepared.length < allowed.prepared; l--) prepared.push(...pickSome(open(list[l]), SPELL_LEAN, lean, seed, 1));
      const rest = open(list.slice(1).flat()).filter((id) => !prepared.includes(id));
      prepared.push(...(casting.book ? fits(pickSome(rest, SPELL_LEAN, lean, seed, rest.length), prepared, allowed.prepared - prepared.length) : pickSome(rest, SPELL_LEAN, lean, seed, allowed.prepared - prepared.length)));
    }
    cantrips.sort(byLevel);
    // A warlock's invocations chosen by hand that need a damaging cantrip, against the cantrips there now are.
    const invocations = picks.find((pick) => pick.id === 'invocations');
    if (invocations?.byHand && classId === 'warlock') invocations.wrong = [...new Set([...invocations.wrong, ...invocations.chosen.filter((id) => needs(id)?.cantrip && cantrips.filter((spell) => fit(id).includes(spell)).length < (needs(id).needs ? 2 : 1))])];
    prepared.sort(byLevel);
    for (const id of [...cantrips, ...prepared]) known.add(id);
    // A wizard's book holds more than is prepared: six spells at level 1 and two more a level; and an Evoker's
    // Evocation Savant adds two Evocation spells of level 1 or 2 at level 3, and one more with each new level of
    // slots after. Chosen by hand, or else filled with Evocation spells for the Savant and then the next best.
    const savant = casting.book && level >= 3 ? highest : 0;
    const pages = casting.book ? 6 + 2 * (level - 1) + savant : 0;
    // What may be in it: any wizard spell of a level there are slots for. One had already (prepared, or from elsewhere) is said, and left out.
    const shelf = list.slice(1).flat().filter((id) => !prepared.includes(id));
    const had = new Set(known);
    const bookCount = Math.max(0, pages - prepared.length);
    const book = !casting.book || !bookCount ? [] : choose('book', bookCount, shelf, (all, count) => {
      const options = all.filter((id) => !had.has(id));
      const evocations = options.filter((id) => SPELLS[id].school === 'Evocation');
      const first = savant ? [...pickSome(evocations.filter((id) => SPELLS[id].level <= 2), SPELL_LEAN, lean, seed, 2), ...Array.from({ length: highest - 2 }, (_, i) => pickSome(evocations.filter((id) => SPELLS[id].level === 3 + i), SPELL_LEAN, lean, seed, 1)).flat()].slice(0, count) : [];
      const rest = options.filter((id) => !first.includes(id));
      return [...first, ...within(pickSome(rest, SPELL_LEAN, lean, seed, rest.length), [...prepared, ...first], count - first.length)];
    }, { amiss: (chosen) => chosen.filter((id) => had.has(id)) }).filter((id) => shelf.includes(id) && !had.has(id)).sort(byLevel);
    for (const id of book) known.add(id);
    // Of the book: Spell Mastery at level 18 (a level 1 and a level 2 spell cast with an action, then cast at will),
    // and the two Signature Spells of level 3 at level 20 (each once a rest without a slot). All four are always prepared.
    if (casting.book && level >= 18) {
      const inBook = [...prepared, ...book], of = (/** @type {string} */ id) => SPELLS[id].level;
      const two = (/** @type {string} */ id, /** @type {string[]} */ options, /** @type {number[]} */ levels) => choose(id, 2, options,
        (open) => (levels[0] === levels[1] ? pickSome(open.filter((spell) => of(spell) === levels[0]), SPELL_LEAN, lean, seed, 2) : levels.flatMap((l) => pickSome(open.filter((spell) => of(spell) === l), SPELL_LEAN, lean, seed, 1))),
        { amiss: (chosen) => (levels[0] === levels[1] ? [] : chosen.filter((spell, i) => chosen.findIndex((other) => of(other) === of(spell)) !== i)) });
      const mastered = two('mastered', inBook.filter((id) => Object.hasOwn(CHOICE_TABLES.mastered, id)), [1, 2]);
      play.push(`Spell Mastery: ${mastered.map((id) => SPELLS[id].name).join(' and ')}, always prepared and cast at will`);
      if (level >= 20) {
        const signature = two('signature', inBook.filter((id) => of(id) === 3), [3, 3]);
        play.push(`Signature Spells: ${signature.map((id) => SPELLS[id].name).join(' and ')}, always prepared, each cast once without a slot between rests`);
      }
    }
    const said = (casting.pact ? pactSlots ?? [] : spellSlots ?? []).flatMap((n, s) => (n ? [`${n} of level ${s + 1}`] : [])).join(', ');
    return {
      classId, pact: !!casting.pact, ...bonus(casting.ability), cantrips, prepared, book, allowed, list: wide, byHand: byHand.length > 0,
      // Kept by hand, and had anyway from the subclass, the species or the feat: said, not taken away.
      twice: byHand.filter((id) => always.includes(id) || inherited.includes(id) || featByHand.includes(id) || featured.some((feature) => feature.spells.includes(id)) || discovered.includes(id)).sort(byLevel),
      slots: casting.pact ? `Pact Magic slots: ${said}` : `Spell slots: ${said}`,
    };
  };
  const [spells = null, spells2 = null] = casters.map((each) => castAs(each.id, each.level, wantedFor(each.id)));
  // Spells from elsewhere: a species' lineage, and the Magic Initiate feat. Their casting ability
  // is the best of Intelligence, Wisdom and Charisma.
  const mind = ['int', 'wis', 'cha'].sort((a, b) => scores[b] - scores[a])[0];
  // Each is chosen when the spells are gained: by hand, or else the best of the three.
  const lineMind = choice ? choose('castline', 1, Object.keys(MINDS), () => [mind])[0] : mind;
  const featMind = initiates.length ? choose('castfeat', 1, Object.keys(MINDS), () => [mind])[0] : mind;
  const extras = [];
  // (Cast as the spells of the class whose style it is; chosen by one of another class, as that one's.)
  const warriorCasting = warriorStyle && 'of' in warriorStyle ? CASTING[levelIn(warriorStyle.of) > 0 ? warriorStyle.of : classId] : null;
  if (warriorStyle && warriorCasting) extras.push({ source: warriorStyle.name, ...bonus(warriorCasting.ability), spells: [...warriorSpells].sort(byLevel), note: 'Cantrips, cast as the class’s own spells.', twice: warriorTwice });
  classes.forEach((each, i) => {
    if (!alwaysBy[i].length) return;
    const ofLand = each.id === 'druid' ? land : null;
    extras.push({
      source: ofLand ? `${subclasses[i]}: ${ofLand.name}` : subclasses[i], ...bonus(CASTING[each.id].ability), spells: alwaysBy[i],
      ...(alwaysBy.slice(0, i).flat().some((id) => alwaysBy[i].includes(id)) ? { twice: alwaysBy[i].filter((id) => alwaysBy.slice(0, i).flat().includes(id)) } : {}),
      note: `Always prepared, and not counted among the others.${ofLand ? ' The kind of land can be changed after a Long Rest.' : ''}`,
    });
  });
  for (const feature of featured) extras.push({ source: feature.source, ...bonus(CASTING[feature.of].ability), spells: feature.spells, note: `Always prepared, and not counted among the others. ${feature.note}`.trim() });
  if (discovered.length) extras.push({ source: 'Magical Discoveries', ...bonus(CASTING.bard.ability), spells: [...discovered].sort(byLevel), note: 'Always prepared, and not counted among the others.', twice: discoveredTwice });
  if (choice) extras.push({ source: `${lineage.trait}: ${choice.name}`, ...bonus(lineMind), spells: inherited });
  let initiate = '';
  if (initiateOf) {
    /** The feat's list: its cantrips, and its spells of level 1. */
    const list = [listed(initiateOf, 0), listed(initiateOf, 1)];
    const fresh = (/** @type {number} */ l) => list[l].filter((id) => !known.has(id));
    // In the same order however they were come by: by level, then by name.
    const got = (featByHand.length ? [...featByHand] : [...pickSome(fresh(0), SPELL_LEAN, lean, seed, 2), ...pickSome(fresh(1), SPELL_LEAN, lean, seed, 1)]).sort(byLevel);
    for (const id of got) known.add(id);
    initiate = got.join('.');
    extras.push({
      source: initiateFeat, ...bonus(featMind), spells: got, note: 'The level 1 spell can be cast once a day without a slot.',
      list, allowed: { cantrips: 2, prepared: 1 }, byHand: featByHand.length > 0, twice: featTwice,
    });
  }

  // A second Magic Initiate, and a third, each of another list: two cantrips and a level 1 spell of it.
  initiates.slice(1, 3).forEach((feat, i) => {
    const of = feat.slice(16, -1).toLowerCase(), id = `initiate${i + 2}`;
    const open = [...listed(of, 0), ...listed(of, 1)];
    const got = choose(id, 3, open, (options) => { const fresh = options.filter((spell) => !known.has(spell)); return [...pickSome(fresh.filter((spell) => !SPELLS[spell].level), SPELL_LEAN, lean, seed, 2), ...pickSome(fresh.filter((spell) => SPELLS[spell].level), SPELL_LEAN, lean, seed, 1)]; },
      { amiss: (chosen) => [...chosen.filter((spell) => !SPELLS[spell].level).slice(2), ...chosen.filter((spell) => SPELLS[spell].level).slice(1)] });
    const twice = got.filter((spell) => known.has(spell));
    for (const spell of got) known.add(spell);
    extras.push({ source: feat, ...bonus(featMind), spells: [...got].sort(byLevel), note: 'The level 1 spell can be cast once a day without a slot.', twice });
  });
  // The spells cast once without a slot between Long Rests, each a counter: a lineage's or a legacy's at levels 3 and 5
  // ("You can cast it once without a spell slot"), a Forest Gnome's Speak with Animals as often as the Proficiency Bonus,
  // and the level 1 spell of each Magic Initiate.
  if (choice) {
    if (choice.at3 && level >= 3 && SPELLS[choice.at3]) use('lineage-spell-3', `${SPELLS[choice.at3].name} (${choice.name})`, 1);
    if (choice.at5 && level >= 5 && SPELLS[choice.at5]) use('lineage-spell-5', `${SPELLS[choice.at5].name} (${choice.name})`, 1);
    if (choice === LINEAGES.gnome.choices.forest) use('speak-with-animals', `Speak with Animals (${choice.name})`, PROFICIENCY);
  }
  for (const extra of extras.filter((each) => each.source.startsWith('Magic Initiate ('))) {
    const spell = extra.spells.find((/** @type {string} */ id) => SPELLS[id]?.level === 1);
    if (spell) use(`magic-initiate-${extra.source.slice(16, -1).toLowerCase()}`, `${SPELLS[spell].name} (Magic Initiate)`, 1);
  }
  // What two invocations give in spells. Pact of the Chain: Find Familiar. Pact of the Tome: a Book of Shadows of three
  // cantrips and two level 1 rituals from any list, none of them prepared already.
  if (invoked.includes('pact-of-the-chain') && !known.has('find-familiar')) {
    known.add('find-familiar');
    extras.push({ source: 'Pact of the Chain', ...bonus(CASTING.warlock.ability), spells: ['find-familiar'], note: 'Can be cast as a Magic action without a slot.' });
  }
  if (invoked.includes('pact-of-the-tome')) {
    const had = new Set(known);
    const tome = choose('tome', 5, Object.keys(CHOICE_TABLES.tome), (all) => { const options = all.filter((id) => !had.has(id)); return [...pickSome(options.filter((id) => !SPELLS[id].level), SPELL_LEAN, lean, seed, 3), ...pickSome(options.filter((id) => SPELLS[id].level), SPELL_LEAN, lean, seed, 2)]; },
      { amiss: (chosen) => [...chosen.filter((id) => had.has(id)), ...chosen.filter((id) => !SPELLS[id].level).slice(3), ...chosen.filter((id) => SPELLS[id].level).slice(2)] }).filter((id) => !had.has(id));
    for (const id of tome) known.add(id);
    extras.push({ source: 'Pact of the Tome: Book of Shadows', ...bonus(CASTING.warlock.ability), spells: [...tome].sort(byLevel), note: 'Prepared while the book is on your person; they count as warlock spells.' });
  }
  // A warlock's Mystic Arcanum: one spell of level 6 from level 11, and of 7, 8 and 9 from 13, 15 and 17.
  const arcana = levelIn('warlock') > 0 ? ARCANUM_AT.filter((from) => levelIn('warlock') >= from).length : 0;
  if (arcana) {
    const of = (/** @type {string} */ id) => SPELLS[id].level;
    const arcanum = choose('arcanum', arcana, Object.keys(CHOICE_TABLES.arcanum).filter((id) => of(id) <= 5 + arcana),
      (options) => Array.from({ length: arcana }, (_, i) => pickSome(options.filter((id) => of(id) === 6 + i), SPELL_LEAN, lean, seed, 1)).flat(),
      // One of each level: a second of a level is one too many.
      { amiss: (chosen) => chosen.filter((id, i) => chosen.findIndex((other) => of(other) === of(id)) !== i) });
    extras.push({ source: 'Mystic Arcanum', ...bonus(CASTING.warlock.ability), spells: [...arcanum].sort(byLevel), note: 'One of each level. Each can be cast once without a slot, and again after a Long Rest.' });
  }
  // A sorcerer's Metamagic options.
  const metamagics = levelIn('sorcerer') > 0 ? at(METAMAGIC_COUNT, levelIn('sorcerer')) ?? 0 : 0;
  if (metamagics) choose('metamagic', metamagics, Object.keys(METAMAGIC), bySeed('metamagic'));

  // A name, and a line to know them by: a word for the strongest leaning and an ending for the next.
  const names = NAMES[speciesId];
  const name = kept.name ?? names[Math.floor(chance(seed, 'name') * names.length)];
  const [one, two] = [...LEANINGS].sort((a, b) => (lean[b] ?? 0) - (lean[a] ?? 0));
  const kind = `${species.name.toLowerCase()} ${classes.map((each) => CLASSES[each.id].name.toLowerCase()).join(' and ')}`;
  const word = ADJECTIVES[one][Math.floor(chance(seed, 'word') * 3)];
  const line = strength < 0.15
    ? `${/^[aeiou]/.test(kind) ? 'An' : 'A'} ${kind} of no particular reputation.`
    : `${/^[aeiou]/.test(word) ? 'An' : 'A'} ${word} ${kind} ${ENDINGS[two][Math.floor(chance(seed, 'ending') * 3)]}.`;

  // The whole die at level 1; after that its average, rounded up, each level, and never less than
  // 1 a level however poor the Constitution (SRD, "Gaining a Level": "minimum of 1").
  // Or, for any level after the first, what the die showed when it was rolled.
  const rolls = (kept.hp ?? '').split('.').filter(Boolean).map(Number).slice(0, level - 1);
  // ("You gain the level 1 Hit Points for a class only when your total character level is 1": the first class's levels, then the second's.)
  const laterDice = classes.flatMap((each, i) => Array.from({ length: each.level - (i ? 0 : 1) }, () => CLASSES[each.id].die));
  const afterFirst = laterDice.map((die, i) => Math.max(1, (rolls[i] ?? die / 2 + 1) + mods.con)).reduce((sum, n) => sum + n, 0);
  const hitPoints = cls.die + mods.con + afterFirst + level * (species.hp ?? 0) + (scaled ? levelIn('sorcerer') : 0);
  // Senses, in feet: a species' Darkvision (a drow's is longer), a ranger's Blindsight from level 18 (Feral Senses), the Boon of Truesight.
  const senses = {
    ...(species.dark ? { darkvision: Math.max(species.dark, choice?.dark ?? 0) } : {}),
    ...(levelIn('ranger') >= 18 ? { blindsight: 30 } : {}),
    ...(boonId === 'truesight' ? { truesight: 60 } : {}),
  };
  // Damage resisted: a dwarf's, a dragonborn's dragon's, a tiefling's legacy's, a Land druid's land's from level 10 (Nature's Ward), a Draconic sorcerer's affinity.
  const resistances = [...new Set([
    ...(species.resist ?? []), ...(dragonKind ? [dragonKind.damage] : []), ...(choice?.resist ? [choice.resist] : []),
    ...(land && levelIn('druid') >= 10 ? [land.resist] : []), ...(affinity ? [affinity.name] : []),
    // Boots of the Winterlands and a Ring of Warmth: Cold. A Brooch of Shielding: Force.
    ...(has('boots-of-the-winterlands') || has('ring-of-warmth') ? ['Cold'] : []), ...(has('brooch-of-shielding') ? ['Force'] : []),
  ])];
  // The starting kit, with the kinds chosen named in it: a bard's instrument (the first of the three), a monk's tool, a soldier's gaming set.
  const named = (/** @type {string} */ id) => picks.find((made) => made.id === id)?.names[0];
  const classKit = classGear
    .replace('a Musical Instrument', named('instruments') ?? 'a Musical Instrument').replace("Artisan's Tools or a Musical Instrument", named('craft') ?? "Artisan's Tools or a Musical Instrument");
  const backgroundKit = backgroundGear.replace('Gaming Set', named('gaming') ? `Gaming Set (${named('gaming')})` : 'Gaming Set');
  // From level 5 nothing is said of it: one who has come that far has the gold for any of it (the owner, 2026-12-11).
  const moreKit = besides.length && level < ANY_GEAR_FROM ? `Besides, and not in the starting equipment: ${besides.join(', ')}` : '';
  const magicKit = magic.length ? `Magic items: ${magic.map((id) => ITEMS[id].name).join('; ')}` : '';
  const traits = [...species.traits, ...(level >= 5 && species.at5 ? [species.at5] : [])];
  const featureNames = [...new Set([...gained, ...classes.flatMap((each, i) => (subclasses[i] ? upTo(LEVELS[each.id].subclass.features, each.level) : []))])];
  return {
    /**
     * The same character as plain values, not words for a page: what `format.js` writes down.
     * `attacks`: one for each weapon carried, the one in hand first (`weapon` is that one). `modifier` is added to the damage
     * die; `versatile` is the die in two hands. `slots`: spell slots by spell level, where there are any.
     */
    raw: {
      names: { species: species.name, class: cls.name, background: background.name, alignment: ALIGNMENTS[alignmentId].name, lineage: choice?.name ?? '', subclass },
      // Each class with its level, its die and its subclass, the one begun in first.
      classes: classes.map((each, i) => ({ id: each.id, name: CLASSES[each.id].name, level: each.level, die: CLASSES[each.id].die, subclass: subclasses[i] })),
      size, scores, mods, proficiency: PROFICIENCY, hitDie: cls.die, hitPoints, armorClass, speed, roving, climber,
      saves, saveBonus: aura + cloaked, initiative, passivePerception: passive, skillBonuses, skills: [...skills].sort(), expertise: [...expert].sort(), tools, languages, feats, traits, senses, resistances,
      masteries: mastered.map((id) => ({ weapon: WEAPONS[id].name, property: mastery(id) })),
      features: featureNames.map((name) => (name === 'Epic Boon' && boon ? `Epic Boon: ${boon.name}` : name)), styles,
      weapon: inHand, attacks,
      armor: bare ? '' : armor.name, armorId, armorKind: bare ? '' : armor.kind, armorTrained, shield, armorNotes,
      kit: [classKit, backgroundKit, ...(moreKit ? [moreKit] : []), ...(magicKit ? [magicKit] : [])],
      // A magic weapon that may be any weapon is the one in hand, and says which: in its name, and by `weapon`, the attack's own id.
      magicItems: magic.map((id) => ({
        id, name: id === 'weapon-1' ? `${weapon.name}, +1` : id === 'weapon-of-warning' ? `${weapon.name} of Warning` : ITEMS[id].name,
        ...(RING_WEAPONS.includes(id) ? { weapon: weaponId } : {}),
        kind: ITEMS[id].kind, rarity: ITEMS[id].rarity, attunement: !!ITEMS[id].attune, description: `${ITEMS[id].text}${ITEMS[id].more ? ' …' : ''}`,
      })),
      // What an item's use is rolled with, once for each kind of item had (`ITEM_ROLLS`).
      uses, featureRolls, numbers,
      itemRolls: [...new Set(magic)].filter((id) => Object.hasOwn(ITEM_ROLLS, id)).map((id) => ({ id, name: ITEMS[id].name, dice: ITEM_ROLLS[id].dice, modifier: ITEM_ROLLS[id].plus ? mods[ITEM_ROLLS[id].plus] : 0 })),
      // `slots`: the spell slots, or Pact Magic's for one who has only those (`pact`). `pactSlots`: Pact Magic's, for one who has both.
      slots: spellSlots ?? pactSlots, pact: !spellSlots && !!pactSlots, pactSlots: spellSlots ? pactSlots : null,
    },
    /** The choices, as they would be kept. */
    chosen: { name, species: speciesId, class: classId, background: backgroundId, alignment: alignmentId, weapon: weaponId, spells: spells ? [...spells.cantrips, ...spells.prepared].join('.') : '', spells2: spells2 ? [...spells2.cantrips, ...spells2.prepared].join('.') : '', also: second ? `${second.id}.${second.level}` : '', lineage: lineageId, initiate,
      scores: ABILITIES.map((a) => base[a]).join('.'), raise: raised.join('.'), skills: ownSkills.map(skillId).join('.'), feat: species.feat ? featId(feats[1]) : '',
      rises: rises.join('.'), boon: boonId ? [boonId, boonTo, boonTo2].filter(Boolean).join('.') : '', hp: rolls.join('.'),
      // The further choices, each as it would be kept; nothing where this character has no such choice.
      ...Object.fromEntries(Object.keys(CHOICE_TABLES).map((id) => [id, picks.find((made) => made.id === id)?.chosen.join('.') ?? ''])) },
    /**
     * The scores before anything raises them, and what the background raises. `cost`: what they come
     * to in point buy, or null where one of them cannot be bought. `array`: they are the standard array.
     */
    scoring: {
      base, byHand: scoresByHand, raiseByHand, raisable: background.abilities,
      // How they were come by: as said, or as they look (the array; else bought, if 27 points buy them; else rolled).
      method: kept.method ?? (isArray ? 'array' : cost !== null && cost <= POINTS ? 'buy' : 'roll'),
      cost, array: isArray,
    },
    /** Ability Score Improvements: the level each came at, where its two points went, and how many were put on a 20 and lost. */
    // `feats`: what may be had in place of one, besides Grappler: a Fighting Style feat only by one with that feature.
    // `of`: the class each came of, at that level in it.
    improvements: { levels: improvedAt, of: improved.map((each) => each.of), points: rises, byHand: askedRises.length > 0, lost: lostRises, amiss: featAmiss, feats: Object.entries(RISE_FEATS).filter(([, feat]) => !feat.style || mayStyle).map(([id, feat]) => ({ id, name: feat.name, style: !!feat.style })) },
    /** Hit points: what was rolled for the levels after the first (the rest are the fixed value), and any roll the die cannot show. */
    // `dice`: the die of each level after the first, in order.
    hp: { rolls, byHand: rolls.length > 0, wrong: rolls.filter((roll, i) => roll > laterDice[i]), fixed: cls.die / 2 + 1, die: cls.die, dice: laterDice },
    /** The Epic Boon, at level 19: which, where its point went, those this character may have, and the abilities each may raise (none listed: any). */
    boon: boon ? { id: boonId, to: boonTo, to2: boonTo2, byHand: boonByHand, options: boons.map((id) => ({ id, name: BOONS[id].name, raise: BOONS[id].raise ?? null, two: !!BOONS[id].two })) } : null,
    /** The skills chosen besides the background's (`fixed`): how many there are places for, and any there is no place for. */
    skillChoice: { byHand: skillsByHand, fixed: background.skills, own: ownSkills, allowed: places.length, unplaced: unplaced(ownSkills, places) },
    /**
     * The origin feat of a species that gives one. `again`: it is the background's feat over again,
     * and not one that can be taken twice. `second`: a second Magic Initiate, whose spells are not worked out here.
     */
    feat: species.feat ? {
      byHand: originByHand,
      again: feats[1] === feats[0] && feats[0] !== 'Skilled',
      // (A second Magic Initiate was once not worked out; it now is, and this is kept false for the page.)
      second: false,
    } : null,
    /** The species' lineages to choose from, where it has them. */
    lineage: lineage ? { trait: lineage.trait, options: Object.entries(lineage.choices).map(([id, c]) => ({ id, name: c.name })), byHand: lineageByHand } : null,
    /**
     * The second class, where there is one: `wrong` is what the SRD asks for that is not so ("a score of at least 13 in the
     * primary ability of the new class and your current classes"), said and not refused.
     */
    multiclass: second ? {
      id: second.id, name: CLASSES[second.id].name, level: second.level, first: classes[0].level,
      wrong: classes.flatMap((each) => MULTICLASS[each.id].needs.filter((need) => !need.split('|').some((a) => scores[a] >= 13))
        .map((need) => `Multiclassing with ${CLASSES[each.id].name} needs ${need.split('|').map((a) => ABILITY_NAMES[a]).join(' or ')} 13 of one with two classes.`)),
    } : null,
    spells,
    /** The spells of a second class that casts, in the same shape. */
    spells2,
    extras,
    level,
    subclass: subclasses.some(Boolean) ? `Subclass: ${subclasses.filter(Boolean).join(', ')}` : '',
    features: featureNames
      .map((name) => {
        // (A feature two classes give, as Extra Attack, is had once; an improvement as often as it came.)
        const times = name === 'Ability Score Improvement' ? gained.filter((g) => g === name).length : Math.max(...gainedBy.map((list) => list.filter((g) => g === name).length));
        if (name === 'Epic Boon' && boon) return `Epic Boon: ${boon.name}`;
        if (name === 'Fighting Style' && styles.length) return `Fighting Style: ${styles[0]}`;
        if (name === 'Additional Fighting Style' && styles[1]) return `Additional Fighting Style: ${styles[1]}`;
        return times > 1 ? `${name} (${times} times)` : name;
      }).join(', '),
    play: play.join('. '),
    kit: `${cls.name}: ${classKit}. ${background.name}: ${backgroundKit}.${moreKit ? ` ${moreKit}.` : ''}${magicKit ? ` ${magicKit}.` : ''}`,
    name,
    kind,
    line,
    speciesTraits: traits.join(', '),
    tool: `Tool: ${background.tool}`,
    tools: tools.join(', '),
    languages: languages.join(', '),
    senses: Object.entries(senses).map(([sense, feet]) => `${sense[0].toUpperCase()}${sense.slice(1)} ${feet} feet`).join(', ') || 'Nothing beyond the ordinary',
    resistances: resistances.join(', ') || 'None',
    /** The further choices this character has, each with what there is to choose from and what was chosen. */
    picks,
    alignmentGist: ALIGNMENTS[alignmentId].gist,
    abilities: Object.fromEntries(ABILITIES.map((a) => [a, `${scores[a]} (${signed(mods[a])})`])),
    hitPoints: String(hitPoints),
    armorClass: String(armorClass),
    speed: `${speed} feet${roving ? ', and as many to climb and to swim' : climber ? ', and as many to climb' : ''}`,
    saves: saves.map((a) => `${a.toUpperCase()} ${signed(mods[a] + PROFICIENCY + aura + cloaked)}`).join(', '),
    skills: [...skills].sort().map((skill) => `${skill} ${signed(skillBonuses[skill])}${expert.includes(skill) ? ' (Expertise)' : ''}`).join(', '),
    otherSkills: SKILLS.filter((skill) => !skills.includes(skill)).map((skill) => `${skill} ${signed(skillBonuses[skill])}`).join(', '),
    initiative: signed(initiative),
    passive: String(passive),
    weaponDetail: `${signed(inHand.toHit)} to hit, ${inHand.die}${inHand.modifier ? signed(inHand.modifier) : ''} ${inHand.type}`
      + (inHand.versatile ? ` (${inHand.versatile}${inHand.modifier ? signed(inHand.modifier) : ''} in two hands)` : '')
      + (inHand.properties.length ? `. ${inHand.properties.join(', ')}` : '')
      + (inHand.mastery ? `. Mastery: ${inHand.mastery}` : '')
      + (inHand.trained ? '' : `. Not a weapon a ${cls.name.toLowerCase()} is trained with.`)
      + (inHand.unwieldy ? `. Heavy: Disadvantage on attack rolls under ${weapon.r ? 'Dexterity' : 'Strength'} 13.` : ''),
    /** Every weapon carried, each with its numbers. */
    weapons: attacks.map((a) => `${a.name}: ${brief(a)}.`).join(' '),
    armor: [armor.name + (way ? ` (${way.name})` : '') + (shield ? ' and a Shield' : '') + '.', ...armorNotes].join(' '),
    feats: feats.join(', '),
  };
}
