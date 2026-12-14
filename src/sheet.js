/**
 * A character's sheet, drawn from a character file (the format, `format.html`) and from nothing else: so
 * it shows a character made here, one opened from a file, and one made in another tool, all alike. Pure:
 * a file in, markup out, with no DOM. `sheet.css` lays it out, on the screen and on paper.
 *
 * The sheet is a page on its side, folded in three: who they are; in a fight; what they know and carry.
 * One rule runs through it (the owner's choice from rendered comparisons, 2026-12-09): what the character
 * is, is struck in solid plates with the figures left open; what happens to them at the table is left
 * open to write in. Spells have a page of their own.
 */
import { ABILITIES, ABILITY_NAMES, SKILL_ABILITY } from './srd.js';
import { SPELLS } from './spells.js';
import { pulls } from './make.js';

const esc = (/** @type {unknown} */ text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const signed = (/** @type {number} */ n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '+0');
// (A pool too large to mark off one by one, as a paladin's Lay On Hands is, is its number.)
const pips = (/** @type {number} */ n) => (n > 20 ? `<span class="pips"><b>${Math.min(n, 9999)}</b></span>` : `<span class="pips">${'<i></i>'.repeat(Math.max(0, n))}</span>`);
const mark = (/** @type {number} */ n) => `<b class="mark m${n}"></b>`;
const ordinal = (/** @type {number} */ n) => `${n}${['th', 'st', 'nd', 'rd'][n % 10 < 4 && (n % 100 < 11 || n % 100 > 13) ? n % 10 : 0]}`;
const words = (/** @type {string} */ title, /** @type {string[]} */ list) => (list.length ? `<section class="words"><h3>${esc(title)}</h3><p>${list.map((item, i) => `<span class="item">${esc(item)}${i < list.length - 1 ? ' <i>·</i>' : ''}</span>`).join(' ')}</p></section>` : '');
const lines = '<div class="lines">' + '<i></i>'.repeat(30) + '</div>';

/** The opening of a description: whole sentences, about three hundred letters of them; and whether there is more. @param {string} text */
export function opening(text) {
  const flat = text.replace(/\s+/g, ' ').trim();
  let said = '';
  for (const sentence of flat.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [flat.slice(0, 320)]) {
    if (said && (said + sentence).length > 320) break;
    said += sentence;
  }
  said = said.trim().slice(0, 600);
  return { said, more: said.length < flat.length };
}

/** The mark of the turning: eight places on a ring, the marker where it was left, and a line to each as strong as its pull. */
function sigil(/** @type {Record<string, string>} */ recipe) {
  const [x, y] = String(recipe.at ?? '').split(',').map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return '';
  const weights = pulls(x, y), most = Math.max(...weights) || 1;
  const place = (/** @type {number} */ i) => [50 + 36 * Math.cos((i / 8) * 2 * Math.PI - Math.PI / 2), 50 + 36 * Math.sin((i / 8) * 2 * Math.PI - Math.PI / 2)];
  const [mx, my] = [50 + 36 * Math.max(-1, Math.min(1, x)), 50 + 36 * Math.max(-1, Math.min(1, y))];
  return `<svg class="sigil" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" class="line" stroke-width="1.6"/><circle cx="50" cy="50" r="36" class="line" stroke-width="0.8"/>${
    weights.map((w, i) => { const [px, py] = place(i); return `<line x1="${mx}" y1="${my}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" class="line" stroke-width="${(0.5 + 5 * (w / most)).toFixed(2)}"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(2 + 3 * (w / most)).toFixed(2)}" class="open"/>`; }).join('')
  }<rect x="${mx - 4.5}" y="${my - 4.5}" width="9" height="9" class="solid" stroke-width="2" transform="rotate(45 ${mx} ${my})"/></svg>`;
}

/** A d20, where one is rolled: struck, with a figure on its face; or small and open, to fill in. */
function d20(/** @type {string} */ figure, open = false) {
  const at = (/** @type {number} */ deg, /** @type {number} */ r) => `${(r * Math.cos((deg * Math.PI) / 180)).toFixed(1)},${(-r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
  const R = 47, r = 35, hex = [90, 150, 210, 270, 330, 30], tri = [90, 210, 330];
  const facets = [[90, 90], [90, 150], [90, 30], [210, 150], [210, 210], [210, 270], [330, 30], [330, 330], [330, 270]].map(([from, to]) => `M${at(from, r)} L${at(to, R)}`).join(' ');
  return `<svg class="${open ? 'die open' : 'die'}" viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="${hex.map((deg) => at(deg, R)).join(' ')}" class="body"/><path d="${facets} M${tri.map((deg) => at(deg, r)).join(' L')} Z" class="facets"/>${figure ? `<text y="11" font-size="30">${esc(figure)}</text>` : ''}</svg>`;
}

/**
 * The sheet, as markup.
 * @param {any} c a character in the format, as the writer or the reader gives it
 * @returns {string}
 */
export function sheet(c) {
  const cls = c.classes[0] ?? { name: '', level: c.level };
  const rolls = c.rolls ?? [], counters = c.counters ?? [], casting = c.spellcasting ?? [];
  const added = (/** @type {string} */ id) => { const roll = rolls.find((/** @type {any} */ each) => each.id === id); return roll ? Number(/[+-]\d+$/.exec(roll.dice)?.[0] ?? 0) : null; };
  const proficient = c.proficiencies ?? { savingThrows: [], skills: [], expertise: [], tools: [] };
  const abilities = ABILITIES.map((a) => {
    const { score = 10, modifier = 0 } = c.abilities[a] ?? {};
    return {
      a, name: ABILITY_NAMES[a], score, modifier,
      save: added(`save-${a}`) ?? modifier + (proficient.savingThrows.includes(a) ? c.proficiencyBonus : 0) + (c.savingThrowBonus ?? 0),
      saveMark: proficient.savingThrows.includes(a) ? 1 : 0,
      skills: Object.keys(SKILL_ABILITY).filter((skill) => SKILL_ABILITY[/** @type {keyof typeof SKILL_ABILITY} */ (skill)] === a).map((skill) => ({
        skill, add: c.skillModifiers?.[skill] ?? modifier + (proficient.skills.includes(skill) ? c.proficiencyBonus : 0) * (proficient.expertise.includes(skill) ? 2 : 1),
        mark: proficient.expertise.includes(skill) ? 2 : proficient.skills.includes(skill) ? 1 : 0,
      })),
    };
  });
  // (Two classes: each with its own level, and both subclasses.)
  const line = `Level ${c.level} ${c.species.lineage?.name ?? c.species.name} ${c.classes.length > 1 ? c.classes.map((/** @type {any} */ each) => `${each.name} ${each.level}`).join(' / ') : cls.name}`;
  const under = [c.classes.length > 1 ? c.classes.map((/** @type {any} */ each) => each.subclass).filter(Boolean).join(', ') : cls.subclass, c.background.name, c.alignment.name, c.size].filter(Boolean).join(' · ');
  const recipe = c.madeWith?.recipe;
  const vital = (/** @type {string} */ label, /** @type {string | number} */ value, more = '') => `<div class="vital"><strong>${value}</strong><span>${label}</span>${more}</div>`;
  const also = Object.keys(c.speed).filter((k) => k !== 'unit' && k !== 'walk').join(', ');
  const slots = counters.filter((/** @type {any} */ k) => /slots/.test(k.id)), dice = counters.filter((/** @type {any} */ k) => /^hit-dice/.test(k.id));
  const others = counters.filter((/** @type {any} */ k) => !slots.includes(k) && !dice.includes(k));
  const mastery = (/** @type {string} */ weapon) => (c.weaponMasteries ?? []).find((/** @type {any} */ m) => m.weapon === weapon)?.property;
  const senses = [...Object.entries(c.senses ?? {}).map(([k, v]) => `${k[0].toUpperCase()}${k.slice(1)} ${v} ft`), ...(c.resistances ?? []).map((/** @type {string} */ r) => `Resists ${r}`)];

  const front = `<div class="front">
<section class="panel"><div class="plate name">${recipe ? sigil(recipe) : ''}<div><h1>${esc(c.name)}</h1><p><b>${esc(line)}</b></p><p>${esc(under)}</p></div></div>
  <div class="abilities">${abilities.map((x) => `<div class="row"><div class="box"><h3>${x.a}</h3><strong>${signed(x.modifier)}</strong><span>${x.score}</span></div><ul><li class="head">${x.name}</li><li class="save">${mark(x.saveMark)}<span>Saving throw</span><em>${signed(x.save)}</em></li>${
    x.skills.map((s) => `<li>${mark(s.mark)}<span>${esc(s.skill)}</span><em>${signed(s.add)}</em></li>`).join('')}</ul></div>`).join('')}</div>
  <footer>Made with ${esc(c.madeWith?.tool ?? '')} · ${esc(c.rules?.source ?? '')}</footer></section>
<section class="panel"><div class="plate"><h2>In a fight</h2></div>
  <div class="vitals"><div class="vital hp"><strong class="blank"></strong><span>Hit Points <b>of ${c.hitPoints.max}</b></span></div>
    ${vital('Armor Class', c.armorClass, `<small>${esc([c.armor?.name, c.armor?.shield ? 'Shield' : ''].filter(Boolean).join(' + ') || 'No armor')}</small>`)}
    <div class="vital temp"><strong class="blank"></strong><span>Temporary</span></div>
    <div class="vital roll">${d20(signed(c.initiative ?? abilities[1].modifier))}<span>Initiative</span></div>
    ${vital('Speed', `${c.speed.walk}<sub>ft</sub>`, also ? `<small>also ${esc(also)}</small>` : '')}${vital('Proficiency', signed(c.proficiencyBonus))}</div>
  <table class="attacks"><thead><tr><th>Attack</th><th>To hit</th><th>Damage</th></tr></thead><tbody>${
    (c.attacks ?? []).map((/** @type {any} */ x) => `<tr><td>${esc(x.name)}${x.mastery ?? mastery(x.name) ? ` <small>${esc(x.mastery ?? mastery(x.name))}</small>` : ''}</td><td class="n">${signed(x.bonus)}</td><td>${esc(x.damage.dice)}${x.damage.modifier ? signed(x.damage.modifier) : ''} <small>${esc(x.damage.type)}</small></td></tr>`).join('')}${
    [...new Map(casting.map((/** @type {any} */ from) => [from.ability, from]))].map(([a, from]) => `<tr><td>Spell <small>${esc(String(a).toUpperCase())} · save DC ${from.saveDC}</small></td><td class="n">${signed(from.attackBonus)}</td><td><small>by the spell</small></td></tr>`).join('')
  }<tr class="empty"><td></td><td></td><td></td></tr><tr class="empty"><td></td><td></td><td></td></tr></tbody></table>
  <ul class="counters">${[...slots, ...dice, ...others].map((/** @type {any} */ k) => `<li><span>${esc(k.name)}</span>${pips(k.max)}</li>`).join('')
  }<li><span>Death saves</span><span class="pair">${pips(3)}<small>saved</small> ${pips(3)}<small>failed</small></span></li><li><span>Heroic Inspiration</span>${d20('', true)}</li><li><span>Exhaustion</span>${pips(6)}</li></ul>
  <section class="words notes"><h3>Conditions and notes</h3>${lines}</section></section>
<section class="panel"><div class="plate"><h2>What they know and carry</h2></div>
  ${words('Features', c.features ?? [])}${words(`${c.species.name} traits`, [...(c.species.traits ?? []).filter((/** @type {string} */ t) => !(t.toLowerCase() in (c.senses ?? {}))), ...senses])}${
  words('Feats', [...(c.feats ?? []), ...(c.fightingStyles ?? []).map((/** @type {string} */ s) => `${s} (Fighting Style)`)])}${
  words('Proficiencies', [...proficient.tools, ...(c.weaponMasteries ?? []).map((/** @type {any} */ m) => `${m.weapon} mastery (${m.property})`)])}${words('Languages', c.languages ?? [])}
  ${words('Magic items', (c.magicItems ?? []).map((/** @type {any} */ item) => `${item.name}${item.attunement ? ' (attuned)' : ''}`))}
  <section class="words"><h3>Equipment</h3>${(c.equipment ?? []).map((/** @type {string} */ each) => `<p>${esc(each)}</p>`).join('')}</section>
  ${casting.length ? '<section class="words"><h3>Spells</h3><p>On the sheet that follows.</p></section>' : ''}
  <section class="words notes"><h3>Treasure and notes</h3>${lines}</section></section></div>`;

  if (!casting.length) return front;
  const known = casting.flatMap((/** @type {any} */ from) => [...from.cantrips, ...from.prepared].concat((from.spellbook ?? []).map((/** @type {any} */ sp) => ({ ...sp, book: true }))));
  const levels = [...new Set(known.map((/** @type {any} */ sp) => sp.level))].sort((x, y) => x - y);
  const about = (/** @type {any} */ sp) => {
    const ours = Object.hasOwn(SPELLS, sp.id) ? SPELLS[sp.id] : null;
    const { said, more } = ours ? { said: ours.gist, more: ours.more } : opening(sp.description ?? '');
    const facts = [sp.school, sp.castingTime, sp.range, sp.duration].filter(Boolean).join(' · ');
    return `<li><h5>${sp.level ? mark(sp.book ? 0 : 1) : ''}${esc(sp.name)}</h5>${facts ? `<p class="facts">${esc(facts)}</p>` : ''}<p>${esc(said)}${more ? ' <i>…</i>' : ''}</p></li>`;
  };
  return `${front}<div class="spells-page">
  <header><div class="plate name"><div><h1>${esc(c.name)}</h1><p><b>Spells</b></p></div></div>
    <div class="casting">${[...new Map(casting.map((/** @type {any} */ from) => [from.ability, from]))].map(([a, from]) => `${vital(`Save DC <b>${esc(ABILITY_NAMES[/** @type {keyof typeof ABILITY_NAMES} */ (a)] ?? a)}</b>`, from.saveDC)}${vital(`Spell attack <b>${esc(ABILITY_NAMES[/** @type {keyof typeof ABILITY_NAMES} */ (a)] ?? a)}</b>`, signed(from.attackBonus))}`).join('')}</div>
    <ul class="counters">${slots.map((/** @type {any} */ k) => `<li><span>${esc(k.name)}</span>${pips(k.max)}</li>`).join('')}</ul></header>
  <div class="grimoire">${levels.map((level) => `<section><div class="plate"><h2>${level ? `${ordinal(level)} level` : 'Cantrips'}</h2></div><ul>${
    known.filter((/** @type {any} */ sp) => sp.level === level).sort((/** @type {any} */ x, /** @type {any} */ y) => String(x.name).localeCompare(String(y.name))).map(about).join('')}</ul></section>`).join('')}</div>
  <footer>● prepared ○ in the spellbook, not prepared · … there is more to the spell than is said here · Spell text from the SRD 5.2.1 (CC BY 4.0)</footer></div>`;
}
