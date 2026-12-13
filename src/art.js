/**
 * The things that have a picture in `art/`: weapons and armor by their ids in `srd.js`, and a Shield.
 * Made by `node scripts/make-art.mjs <weapons.png> <armor.png>`; do not edit by hand.
 */
export const ART = {
  weapons: ["club","dagger","greatclub","handaxe","javelin","lightHammer","mace","quarterstaff","sickle","spear","lightCrossbow","dart","shortbow","sling","battleaxe","flail","glaive","greataxe","greatsword","halberd","lance","longsword","maul","morningstar","pike","rapier","scimitar","shortsword","trident","warPick","warhammer","whip","blowgun","handCrossbow","heavyCrossbow","longbow"],
  armor: ["padded","leather","studded","hide","chainShirt","scaleMail","breastplate","halfPlate","ringMail","chainMail","splint","plate","shield"],
};

/** Where a thing's picture is, or nothing where it has none. @param {keyof typeof ART} kind @param {string} id */
export const artOf = (kind, id) => (ART[kind].includes(id) ? `art/${kind}/${id}.png` : '');
