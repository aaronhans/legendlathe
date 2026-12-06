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
  ABILITIES, ABILITY_NAMES, ARRAY, POINT_COST, POINTS, SKILLS, SPECIES, CLASSES, BACKGROUNDS, ALIGNMENTS, ARMOR, WEAPONS, ORIGIN_FEATS, trained,
  CASTING, INITIATE_LISTS, LINEAGES, TOP_LEVEL, proficiency,
  at, ATTACKS, SWIFT, RAGES, RAGE_DAMAGE, INSPIRATION_DIE, CHANNEL, WILD_SHAPES, SECOND_WINDS, ACTION_SURGES, MARTIAL_ARTS, FAVORED_ENEMY,
  INVOCATIONS, CRITICAL, CAPSTONE, FIGHTING_STYLE_AT, BOONS, SUBCLASS_SPELLS, LANDS, KITS,
} from './srd.js';
import { LEVELS } from './levels.js';
import { SPELLS } from './spells.js';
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

/** @typedef {{ name?: string, species?: string, class?: string, background?: string, alignment?: string, weapon?: string, spells?: string, lineage?: string, initiate?: string, scores?: string, raise?: string, skills?: string, feat?: string, method?: string }} Kept */

/** What has been kept, with anything that is not a real choice dropped. @param {Record<string, unknown>} given @returns {Kept} */
export function keepable(given) {
  /** @type {Kept} */
  const kept = {};
  // Cut to length and trimmed again, so that a space left at the cut is not there to be trimmed next time.
  const name = typeof given.name === 'string' ? given.name.trim().slice(0, 40).trim() : '';
  if (name) kept.name = name;
  for (const [part, known] of /** @type {const} */ ([['species', SPECIES], ['class', CLASSES], ['background', BACKGROUNDS], ['alignment', ALIGNMENTS], ['weapon', WEAPONS]])) {
    const id = given[part];
    if (typeof id === 'string' && Object.hasOwn(known, id)) kept[part] = id;
  }
  // Spells chosen by hand: ids joined by dots, as they go in a link.
  const spells = typeof given.spells === 'string' ? [...new Set(given.spells.split('.'))].filter((id) => Object.hasOwn(SPELLS, id)).slice(0, 40) : [];
  if (spells.length) kept.spells = spells.join('.');
  // A lineage of any species; it holds only while the character is of that species.
  if (typeof given.lineage === 'string' && Object.values(LINEAGES).some((l) => Object.hasOwn(l.choices, /** @type {string} */ (given.lineage)))) kept.lineage = given.lineage;
  // The spells of the Magic Initiate feat chosen by hand: cantrips and spells of level 1.
  const initiate = typeof given.initiate === 'string' ? [...new Set(given.initiate.split('.'))].filter((id) => Object.hasOwn(SPELLS, id) && SPELLS[id].level <= 1).slice(0, 12) : [];
  if (initiate.length) kept.initiate = initiate.join('.');
  // Ability scores set by hand: the six, Strength first, as they are before the background raises any.
  const scores = typeof given.scores === 'string' ? given.scores.split('.').map(Number) : [];
  if (scores.length === ABILITIES.length && scores.every((n) => Number.isInteger(n) && n >= 3 && n <= 18)) kept.scores = scores.join('.');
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

  // Abilities: the class's own two come first, then whatever the leaning favors.
  const want = Object.fromEntries(ABILITIES.map((a) => [a, dot(lean, ABILITY_LEAN[a])]));
  const most = Math.max(...Object.values(want), 1e-6);
  const [first, second] = cls.primary.map((p) => p.split('|').sort((a, b) => want[b] - want[a])[0]);
  const rank = Object.fromEntries(ABILITIES.map((a) => [
    a, want[a] / most + (a === first ? 1.2 : a === second ? 0.5 : 0) + 0.02 * chance(seed, a),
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
  const upTo = (/** @type {Record<number, string[]>} */ byLevel) => Object.entries(byLevel).filter(([at]) => Number(at) <= level).flatMap(([, names]) => names);
  const gained = upTo(gains.features);
  const subclass = level >= 3 ? gains.subclass.name : '';
  // Each Ability Score Improvement: two more to the ability that matters most and is not yet 20.
  for (const feature of gained) {
    if (feature !== 'Ability Score Improvement') continue;
    for (let points = 2; points > 0;) {
      const raise = lead.find((a) => scores[a] < 20);
      if (!raise) break;
      const by = Math.min(points, 20 - scores[raise]);
      scores[raise] += by;
      points -= by;
    }
  }
  // An Epic Boon at level 19: one that suits, and its one more point (which may pass 20).
  const boon = level >= 19 ? BOONS[pick(Object.keys(BOONS).filter((id) => !BOONS[id].casters || CASTING[classId]), BOON_LEAN, lean, seed)] : null;
  if (boon) scores[lead.find((a) => !boon.raise || boon.raise.includes(a)) ?? lead[0]] += 1;
  // And at 20, for those who have it, four more to two abilities.
  if (level >= 20) for (const a of CAPSTONE[classId] ?? []) scores[a] = Math.min(25, scores[a] + 4);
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
  const initiates = feats.filter((feat) => feat.startsWith('Magic Initiate ('));

  // Skills: the background's two, the class's choice, any the species gives, and three for each
  // Skilled feat (its proficiencies are taken here as skills). Each is a place with a list to fill it from.
  const places = [
    ...Array.from({ length: cls.pick }, () => cls.skills),
    ...(species.skill ? [species.skill === 'any' ? SKILLS : species.skill] : []),
    ...feats.filter((feat) => feat === 'Skilled').flatMap(() => [SKILLS, SKILLS, SKILLS]),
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

  // A weapon the class is trained with that suits the stronger arm. A kept one may be anything:
  // it is used without the training, and said to be so.
  const arm = (/** @type {string} */ id) => {
    const w = WEAPONS[id];
    if (w.r) return 'dex';
    return (w.f || classId === 'monk') && mods.dex > mods.str ? 'dex' : 'str';
  };
  const best = Math.max(mods.str, mods.dex);
  const weaponId = kept.weapon ?? pick(
    Object.keys(WEAPONS).filter((id) => trained(cls.weapons, WEAPONS[id]) && !(cls.shield && WEAPONS[id].two)),
    WEAPON_LEAN, lean, seed, (id) => (mods[arm(id)] === best ? 0.25 : 0),
  );
  const weapon = WEAPONS[weaponId], swing = mods[arm(weaponId)];
  const skilled = trained(cls.weapons, weapon);

  // Armor; the shield stays behind when the weapon needs both hands.
  const armor = ARMOR[cls.light && mods.dex > mods.str ? cls.light : cls.armor];
  const shield = !!cls.shield && !weapon.two;
  // Fighting Styles: for a bow, Archery; for a weapon in both hands, Great Weapon Fighting; else Defense.
  // A Champion's second, at level 7, is whichever of Defense and Two-Weapon Fighting is left.
  const styles = [];
  if (level >= (FIGHTING_STYLE_AT[classId] ?? Infinity)) {
    styles.push(weapon.r ? 'Archery' : weapon.two ? 'Great Weapon Fighting' : 'Defense');
    if (classId === 'fighter' && level >= 7) styles.push(styles.includes('Defense') ? 'Two-Weapon Fighting' : 'Defense');
  }
  const bare = armor === ARMOR.none;
  // A Draconic sorcerer's scales: 10 and both Dexterity and Charisma, in no armor.
  const scaled = classId === 'sorcerer' && level >= 3;
  const armorClass = armor.base + Math.min(mods.dex, armor.dex) + (cls.unarmored ? mods[cls.unarmored] : 0) + (shield ? 2 : 0)
    + (scaled ? mods.cha : 0) + (styles.includes('Defense') && !bare ? 1 : 0);
  const toHit = swing + (skilled ? PROFICIENCY : 0) + (styles.includes('Archery') && weapon.r ? 2 : 0);

  // What the class's features come to in numbers at this level.
  const attacks = at(ATTACKS[classId] ?? [], level) ?? 1;
  const play = [];
  if (attacks > 1) play.push(`${attacks} attacks with the Attack action`);
  if (classId === 'barbarian') play.push(`Rage: ${at(RAGES, level)} a day, +${at(RAGE_DAMAGE, level)} damage`);
  if (classId === 'bard') play.push(`Bardic Inspiration: ${at(INSPIRATION_DIE, level)}, ${Math.max(1, mods.cha)} uses`);
  if (CHANNEL[classId] && at(CHANNEL[classId], level)) play.push(`Channel Divinity: ${at(CHANNEL[classId], level)} uses`);
  if (classId === 'druid' && level >= 2) play.push(`Wild Shape: ${at(WILD_SHAPES, level)} uses`);
  if (classId === 'fighter') {
    play.push(`Second Wind: ${at(SECOND_WINDS, level)} uses`);
    if (level >= 2) play.push(`Action Surge: ${at(ACTION_SURGES, level) === 1 ? 'one use' : 'two uses'}`);
    if (level >= 3) play.push(`Critical Hit on a ${at(CRITICAL, level)}`);
  }
  if (classId === 'monk') {
    const fist = Math.max(mods.str, mods.dex);
    play.push(`Unarmed Strike: ${signed(fist + PROFICIENCY)} to hit, ${at(MARTIAL_ARTS, level)}${fist ? signed(fist) : ''} bludgeoning`);
    if (level >= 2) play.push(`Focus Points: ${level}`);
  }
  if (classId === 'paladin') play.push(`Lay On Hands: ${5 * level} Hit Points to give`);
  if (classId === 'ranger') play.push(`Favored Enemy: Hunter’s Mark ${at(FAVORED_ENEMY, level)} times without a slot`);
  if (classId === 'rogue') play.push(`Sneak Attack: ${Math.ceil(level / 2)}d6`);
  if (classId === 'sorcerer' && level >= 2) play.push(`Sorcery Points: ${level}`);
  if (classId === 'warlock') play.push(`Eldritch Invocations: ${at(INVOCATIONS, level)}`);
  if (classId === 'wizard') play.push(`Arcane Recovery: wins back spell slots worth ${Math.ceil(level / 2)} ${level > 2 ? 'levels' : 'level'} in all`);

  // Spells. A caster's own: cantrips, and prepared spells of every level it has slots for, as many
  // as its table gives at this level; or exactly those kept by hand that are on its list, however many.
  const casting = CASTING[classId];
  const bonus = (/** @type {string} */ a) => ({
    ability: ABILITY_NAMES[a], attack: signed(mods[a] + PROFICIENCY), save: String(8 + mods[a] + PROFICIENCY),
    abilityId: a, attackBonus: mods[a] + PROFICIENCY, saveDC: 8 + mods[a] + PROFICIENCY,
  });
  const known = new Set();
  let spells = null;
  // A subclass's own spells, always prepared and not counted among the rest. A Circle of the Land
  // druid's are those of a kind of land.
  // A species' lineage or legacy: its spells are had already, so the class need not choose them.
  let speed = species.speed + (at(SWIFT[classId] ?? [], level) ?? 0);
  const lineage = LINEAGES[speciesId];
  // One kept by hand holds only for the species it is a lineage of.
  const lineageByHand = !!lineage && Object.hasOwn(lineage.choices, kept.lineage ?? '');
  const lineageId = !lineage ? '' : lineageByHand ? /** @type {string} */ (kept.lineage) : pick(Object.keys(lineage.choices), LINEAGE_LEAN, lean, seed);
  const choice = lineage ? lineage.choices[lineageId] : null;
  // The land is one that gives no spell the lineage gives at any level (so the same land at every
  // level, and no spell twice): the lineage is for life, and the land can be changed any morning.
  const born = choice ? [...(lineage.also ?? []), ...choice.spells, choice.at3, choice.at5] : [];
  const lands = Object.keys(LANDS).filter((id) => !Object.values(LANDS[id].spells).flat().some((spell) => born.includes(spell)));
  const land = classId === 'druid' && level >= 3 ? LANDS[pick(lands, LAND_LEAN, lean, seed)] : null;
  const always = level >= 3 ? upTo(land ? land.spells : SUBCLASS_SPELLS[classId] ?? {}).filter((id) => SPELLS[id]) : [];
  for (const id of always) known.add(id);
  const inherited = choice ? [...(lineage.also ?? []), ...choice.spells, ...(level >= 3 && choice.at3 ? [choice.at3] : []), ...(level >= 5 && choice.at5 ? [choice.at5] : [])].filter((id) => SPELLS[id]) : [];
  if (choice) speed += (choice.speed ?? species.speed) - species.speed;
  for (const id of inherited) known.add(id);
  // The Magic Initiate feat (there is never more than one). Its spells kept by hand hold only while
  // every one of them is on the feat's list; they are had already, so the class need not choose them.
  const initiateFeat = feats.find((feat) => feat.startsWith('Magic Initiate (')) ?? '';
  const initiateOf = initiateFeat.slice(16, -1).toLowerCase();
  const asked = (kept.initiate ?? '').split('.').filter(Boolean);
  const featByHand = initiateOf && asked.every((id) => SPELLS[id]?.level <= 1 && SPELLS[id].classes.includes(initiateOf)) ? asked : [];
  const featTwice = featByHand.filter((id) => known.has(id));
  for (const id of featByHand) known.add(id);
  const byLevel = (/** @type {string} */ a, /** @type {string} */ b) => SPELLS[a].level - SPELLS[b].level || SPELLS[a].name.localeCompare(SPELLS[b].name);
  if (casting) {
    const table = gains.casting;
    const slots = table.slots[level - 1];
    const highest = slots.findLastIndex((n) => n > 0) + 1;
    const allowed = { cantrips: table.cantrips[level - 1], prepared: table.prepared[level - 1] };
    /** Every spell on the class's list that can be cast yet, by level; cantrips first. */
    const list = Array.from({ length: highest + 1 }, (_, l) => listed(classId, l));
    // Spells kept by hand hold only while every one of them is on this class's list: kept for a
    // wizard, they mean nothing to a cleric. Those too high to cast yet wait until they can be.
    const wanted = (kept.spells ?? '').split('.').filter(Boolean);
    const byHand = wanted.every((id) => SPELLS[id]?.classes.includes(classId)) ? wanted.filter((id) => list.some((ids) => ids.includes(id))) : [];
    let cantrips, prepared;
    if (byHand.length) {
      cantrips = byHand.filter((id) => SPELLS[id].level === 0);
      prepared = byHand.filter((id) => SPELLS[id].level > 0);
    } else {
      const open = (/** @type {string[]} */ ids) => ids.filter((id) => !known.has(id));
      cantrips = pickSome(open(list[0]), SPELL_LEAN, lean, seed, allowed.cantrips);
      // One of each level there are slots for, the highest first; then whatever suits best.
      prepared = [];
      for (let l = highest; l >= 1 && prepared.length < allowed.prepared; l--) prepared.push(...pickSome(open(list[l]), SPELL_LEAN, lean, seed, 1));
      prepared.push(...pickSome(open(list.slice(1).flat()).filter((id) => !prepared.includes(id)), SPELL_LEAN, lean, seed, allowed.prepared - prepared.length));
    }
    cantrips.sort(byLevel);
    prepared.sort(byLevel);
    for (const id of [...cantrips, ...prepared]) known.add(id);
    // A wizard's book holds more than is prepared: the next best, to fill it.
    const pages = casting.book ? 6 + 2 * (level - 1) : 0;
    const book = pickSome(list.slice(1).flat().filter((id) => !known.has(id)), SPELL_LEAN, lean, seed, Math.max(0, pages - prepared.length)).sort(byLevel);
    for (const id of book) known.add(id);
    const said = slots.flatMap((n, s) => (n ? [`${n} of level ${s + 1}`] : [])).join(', ');
    spells = {
      ...bonus(casting.ability), cantrips, prepared, book, allowed, list, byHand: byHand.length > 0,
      // Kept by hand, and had anyway from the subclass, the species or the feat: said, not taken away.
      twice: byHand.filter((id) => always.includes(id) || inherited.includes(id) || featByHand.includes(id)),
      slots: casting.pact ? `Pact Magic slots: ${said}` : `Spell slots: ${said}`,
    };
  }
  // Spells from elsewhere: a species' lineage, and the Magic Initiate feat. Their casting ability
  // is the best of Intelligence, Wisdom and Charisma.
  const mind = ['int', 'wis', 'cha'].sort((a, b) => scores[b] - scores[a])[0];
  const extras = [];
  if (always.length) {
    extras.push({
      source: land ? `${gains.subclass.name}: ${land.name}` : gains.subclass.name, ...bonus(casting.ability), spells: always,
      note: `Always prepared, and not counted among the others.${land ? ' The kind of land can be changed after a Long Rest.' : ''}`,
    });
  }
  if (choice) extras.push({ source: `${lineage.trait}: ${choice.name}`, ...bonus(mind), spells: inherited });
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
      source: initiateFeat, ...bonus(mind), spells: got, note: 'The level 1 spell can be cast once a day without a slot.',
      list, allowed: { cantrips: 2, prepared: 1 }, byHand: featByHand.length > 0, twice: featTwice,
    });
  }

  // A name, and a line to know them by: a word for the strongest leaning and an ending for the next.
  const names = NAMES[speciesId];
  const name = kept.name ?? names[Math.floor(chance(seed, 'name') * names.length)];
  const [one, two] = [...LEANINGS].sort((a, b) => (lean[b] ?? 0) - (lean[a] ?? 0));
  const kind = `${species.name.toLowerCase()} ${cls.name.toLowerCase()}`;
  const word = ADJECTIVES[one][Math.floor(chance(seed, 'word') * 3)];
  const line = strength < 0.15
    ? `${/^[aeiou]/.test(kind) ? 'An' : 'A'} ${kind} of no particular reputation.`
    : `${/^[aeiou]/.test(word) ? 'An' : 'A'} ${word} ${kind} ${ENDINGS[two][Math.floor(chance(seed, 'ending') * 3)]}.`;

  // The whole die at level 1; after that its average, rounded up, each level, and never less than
  // 1 a level however poor the Constitution (SRD, "Gaining a Level": "minimum of 1").
  const hitPoints = cls.die + mods.con + (level - 1) * Math.max(1, cls.die / 2 + 1 + mods.con) + level * (species.hp ?? 0) + (scaled ? level : 0);
  const traits = [...species.traits, ...(level >= 5 && species.at5 ? [species.at5] : [])];
  const featureNames = [...new Set([...gained, ...(subclass ? upTo(gains.subclass.features) : [])])];
  return {
    /**
     * The same character as plain values, not words for a page: what `format.js` writes down.
     * `weapon.modifier` is added to the damage die. `slots`: spell slots by spell level, where there are any.
     */
    raw: {
      names: { species: species.name, class: cls.name, background: background.name, alignment: ALIGNMENTS[alignmentId].name, lineage: choice?.name ?? '', subclass },
      size: species.size ?? 'Medium', scores, mods, proficiency: PROFICIENCY, hitDie: cls.die, hitPoints, armorClass, speed,
      saves: cls.saves, skills: [...skills].sort(), tool: background.tool, feats, traits,
      features: featureNames.map((name) => (name === 'Epic Boon' && boon ? `Epic Boon: ${boon.name}` : name)), styles,
      weapon: { id: weaponId, name: weapon.name, toHit, die: weapon.dmg, modifier: swing, type: weapon.type, trained: skilled },
      armor: armor === ARMOR.none ? '' : armor.name, shield,
      kit: [KITS[classId], KITS[backgroundId]],
      slots: casting ? gains.casting.slots[level - 1] : null, pact: !!casting?.pact,
    },
    /** The choices, as they would be kept. */
    chosen: { name, species: speciesId, class: classId, background: backgroundId, alignment: alignmentId, weapon: weaponId, spells: spells ? [...spells.cantrips, ...spells.prepared].join('.') : '', lineage: lineageId, initiate,
      scores: ABILITIES.map((a) => base[a]).join('.'), raise: raised.join('.'), skills: ownSkills.map(skillId).join('.'), feat: species.feat ? featId(feats[1]) : '' },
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
    /** The skills chosen besides the background's (`fixed`): how many there are places for, and any there is no place for. */
    skillChoice: { byHand: skillsByHand, fixed: background.skills, own: ownSkills, allowed: places.length, unplaced: unplaced(ownSkills, places) },
    /**
     * The origin feat of a species that gives one. `again`: it is the background's feat over again,
     * and not one that can be taken twice. `second`: a second Magic Initiate, whose spells are not worked out here.
     */
    feat: species.feat ? {
      byHand: originByHand,
      again: feats[1] === feats[0] && feats[0] !== 'Skilled',
      second: initiates.length > 1 && initiates[0] !== initiates[1],
    } : null,
    /** The species' lineages to choose from, where it has them. */
    lineage: lineage ? { trait: lineage.trait, options: Object.entries(lineage.choices).map(([id, c]) => ({ id, name: c.name })), byHand: lineageByHand } : null,
    spells,
    extras,
    level,
    subclass: subclass ? `Subclass: ${subclass}` : '',
    features: featureNames
      .map((name) => {
        const times = gained.filter((g) => g === name).length;
        if (name === 'Epic Boon' && boon) return `Epic Boon: ${boon.name}`;
        if (name === 'Fighting Style' && styles.length) return `Fighting Style: ${styles[0]}`;
        if (name === 'Additional Fighting Style' && styles[1]) return `Additional Fighting Style: ${styles[1]}`;
        return times > 1 ? `${name} (${times} times)` : name;
      }).join(', '),
    play: play.join('. '),
    kit: `${cls.name}: ${KITS[classId]}. ${background.name}: ${KITS[backgroundId]}.`,
    name,
    kind,
    line,
    speciesTraits: traits.join(', '),
    tool: `Tool: ${background.tool}`,
    alignmentGist: ALIGNMENTS[alignmentId].gist,
    abilities: Object.fromEntries(ABILITIES.map((a) => [a, `${scores[a]} (${signed(mods[a])})`])),
    hitPoints: String(hitPoints),
    armorClass: String(armorClass),
    speed: `${speed} feet`,
    saves: cls.saves.map((a) => `${a.toUpperCase()} ${signed(mods[a] + PROFICIENCY)}`).join(', '),
    skills: [...skills].sort().join(', '),
    weaponDetail: `${signed(toHit)} to hit, ${weapon.dmg}${swing ? signed(swing) : ''} ${weapon.type}`
      + (skilled ? '' : `. Not a weapon a ${cls.name.toLowerCase()} is trained with.`),
    armor: armor.name + (cls.unarmored ? ' (Unarmored Defense)' : scaled ? ' (Draconic Resilience)' : '') + (shield ? ' and a shield' : ''),
    feats: feats.join(', '),
  };
}
