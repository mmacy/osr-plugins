// Shared helpers for this conversion. Every site module and campaign.mjs import from here and not
// from tools/lib.mjs, so the whole adventure uses one registry of bundled monsters and items, one
// definition of each shared flag, and one way of turning the module's treasure into numbers.
//
// The first section holds what this run decides. Change it when you start a conversion. The rest is
// general, and a run changes it only when a helper is wrong or missing. Record such a change in
// postmortem/toolkit-changes.md.
import { existsSync, readFileSync } from 'node:fs';
import * as lib from '../../tools/lib.mjs';
import { derive } from '../../tools/rules.mjs';

export * from '../../tools/lib.mjs';

// ---------------------------------------------------------------------------------------------
// This run's settings
// ---------------------------------------------------------------------------------------------

// Whether anyone runs the adventure as referee. "referee": "none" in workspace.json (written by
// init-workspace.mjs --no-referee, after the lead's ruling at intake) means one person plays the
// party and never opens the referee's panel. Then every flag value is set by the game, the
// scenario flag included, nothing is exported in `instructions`, a SCENARIOS entry with
// `start: true` gives a quest that is active from the first command, and campaign.mjs offers no
// referee's guide. The lint rule no-referee and the checker hold the adventure to it.
const workspaceFile = new URL('../../workspace.json', import.meta.url);
export const NO_REFEREE = existsSync(workspaceFile) && JSON.parse(readFileSync(workspaceFile, 'utf8')).referee === 'none';

// Each dungeon that has a scenario quest: its id, the value of the scenario flag that starts the
// quest, the dungeon's name as a referee reads it in a sentence, and the site file that builds it.
// No value has an underscore. Add a line when a part is given a scenario quest, before its site
// exists: an entry whose `site` is not in SITES (index.mjs) is left out of the adventure and its
// flag lists until that site joins. Read a value with scenarioValue(dungeonId).
// `start: true` marks the one scenario the party is offered at the start of play: campaign.mjs
// starts it with a referee present, and with no referee its quest has no activation and is active
// from the first command (scenarioOffered returns null for it).
// The first line belongs to the example site. Leave it: sites/example.mjs stays in the workspace
// as the model builders copy, and it goes on building alone with `--site example`.
export const SCENARIOS = {
  chandlery: { value: 'chandlery', name: 'the old chandlery', site: 'example' },
};

// Default fees, in gold pieces, for a quest whose patron pays and whose module names no sum. They
// are the conversion's, so the referee text says so. Ask the owner before work starts if they
// should differ.
export const FEES = {
  institution: 100, // a lord, a guild, a temple
  community: 50, // a village or other common folk who pool their coin
  person: 25, // one person who asks
};

// Treasure the module counts in a unit other than coins, such as "a chest of silver". Each unit is
// rolled as `count`d`sides` x `times`, plus one die of `plus` sides when `plus` is set. This table
// is an invented example. Replace it from the rule-system sheet (ref/RULE-SYSTEM.md), and never
// convert a unit by hand.
export const COIN_UNITS = {
  purse: { count: 3, sides: 6, times: 1, plus: 0 },
  sack: { count: 3, sides: 6, times: 10, plus: 10 },
  chest: { count: 3, sides: 6, times: 100, plus: 100 },
};

// One factor for every coin and valuable in the adventure, from the rule-system sheet. Keep it at
// 1 unless the sheet's arithmetic on the pace of experience says otherwise. Every treasure helper
// below applies it.
export const TREASURE_FACTOR = 1;

// The value of a gem the module leaves unvalued: [highest d100 roll, value in gp]. This is the B/X
// gem table. Replace it if the rule-system sheet says otherwise.
export const GEM_TABLE = [
  [20, 10],
  [45, 50],
  [75, 100],
  [95, 500],
  [100, 1000],
];

// The value of a piece of jewellery the module leaves unvalued: 3d6 x 100 gp in B/X.
export const JEWELLERY_VALUE = { count: 3, sides: 6, times: 100 };

// ---------------------------------------------------------------------------------------------
// Dice rolled when the adventure is built
// ---------------------------------------------------------------------------------------------

// A generator seeded by a string. roller('mill.away/3') returns a function that gives a number
// from 0 up to 1, and the same string always gives the same numbers, so every build makes the same
// rolls. The function also has these methods:
//   .die(20)          one die
//   .dice(3, 6)       the sum of several dice
//   .roll('2d4+1')    dice notation: NdS, NdS+M, NdS-M, NdSxM
//   .chance(60)       true 60 times in 100
//   .pick(list)       one item of a list
//   .shuffle(list)    a new list in a random order
// Never use Math.random or the clock in a site: two builds must give the same document.
export function roller(seedText) {
  let h = 2166136261;
  for (const ch of String(seedText)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  let a = h >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  random.die = (sides) => Math.floor(random() * sides) + 1;
  random.dice = (count, sides) => {
    let total = 0;
    for (let n = 0; n < count; n += 1) total += random.die(sides);
    return total;
  };
  random.roll = (notation) => {
    const match = /^(\d*)d(\d+)(?:([+\-x])(\d+))?$/.exec(String(notation).replace(/\s/g, ''));
    if (!match) throw new Error(`roller: "${notation}" is not dice notation such as 2d6, 1d4+1, or 3d6x10`);
    const total = random.dice(Number(match[1] || 1), Number(match[2]));
    const n = Number(match[4] ?? 0);
    return match[3] === 'x' ? total * n : match[3] === '-' ? total - n : total + n;
  };
  random.chance = (percent) => random.die(100) <= percent;
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return random;
}

// Dice the module leaves to the table, such as "3d6 sp" or "1d6 x 5 sp" in a room's key, rolled
// once when the adventure is built: rolled('mill.till', '1d6x5'). Use a different key for each
// roll. For coins, wrap the result so the treasure factor applies:
// coins: stated({ sp: rolled('mill.till', '3d6') }).
export const rolled = (key, notation) => roller(key).roll(notation);

// One die, rolled once when the adventure is built: builtRoll('mill.cat', 100).
export const builtRoll = (key, sides) => roller(key).die(sides);

// A schedule for something the module rolls on each visit. It rolls `visits` lines for seed 1, 2,
// 3 and so on, and returns the first schedule that `fits` accepts, with its seed.
//   roll(random, n)   makes line n (from 0) from a roller of its own
//   fits(schedule)    states the conditions in code, such as "it happens on the first visit"
// A short run of dice can come out lopsided, and the conditions are how you say what the module's
// chance should feel like over a campaign. Say them in the referee text too.
export function scheduleFromSeed(key, { visits, roll, fits = () => true, limit = 100000 }) {
  for (let seed = 1; seed <= limit; seed += 1) {
    const schedule = Array.from({ length: visits }, (_, n) => roll(roller(`${key}.${seed}/${n + 1}`), n));
    if (fits(schedule)) return { seed, schedule };
  }
  throw new Error(`scheduleFromSeed(${key}): none of the first ${limit} seeds fits. Loosen the conditions in fits().`);
}

// ---------------------------------------------------------------------------------------------
// Bundled monsters, items, and spells
// ---------------------------------------------------------------------------------------------

const catalogCache = new Map();
function catalog(relative, what) {
  if (catalogCache.has(relative)) return catalogCache.get(relative);
  const file = new URL(`../../${relative}`, import.meta.url);
  if (!existsSync(file)) {
    throw new Error(`${relative} is missing, and ${what} needs it. Run \`node tools/catalogs.mjs\` against a bxapi server first.`);
  }
  const value = JSON.parse(readFileSync(file, 'utf8'));
  catalogCache.set(relative, value);
  return value;
}
const baseTemplates = () => catalog('tools/base-monsters.json', 'a monster copy').templates;
const bundledMonsters = new Map();
const monsterRecord = new Map();
const bundledItems = new Map();
const bundledSpells = new Map();

// A copy of a built-in template, to read its statistics. Changing the copy changes nothing else.
export function baseTemplate(baseId) {
  const base = baseTemplates()[baseId];
  if (!base) {
    throw new Error(`no built-in monster has the id ${baseId}. Search ref/catalogs/monsters.json for the id.`);
  }
  return structuredClone(base);
}

// A monster with no treasure of its own.
export const NO_TREASURE = { letters: [], parenthetical: [], extra_gp: 0, multiplier: 1, special: [], see_below: false };

// The numbers the game reads from a template and never derives: the attack row, the saves, and the
// experience value for a creature of these hit dice, from the server's own tables
// (ref/catalogs/tables.json). derivedNumbers({ count: 3, modifier: 1, asterisks: 1 }) is a 3+1 hit
// dice creature with one special ability. A die of 4 is half a hit die.
export function derivedNumbers(hitDice) {
  const numbers = derive(catalog('ref/catalogs/tables.json', 'a restated monster').tables.combat, hitDice);
  if (!numbers) {
    throw new Error(`derivedNumbers: the server's combat tables have no row for ${hitDice.count} hit dice. Has the form of the tables changed? See ref/catalogs/tables.json and tools/rules.mjs.`);
  }
  return numbers;
}

// The attack row and the saves of a class at a level, for a person restated as a monster:
// classNumbers('fighter', 3). The numbers come from ref/catalogs/classes.json.
export function classNumbers(classId, level) {
  const definition = catalog('ref/catalogs/classes.json', 'a classed person').classes[classId];
  if (!definition) throw new Error(`classNumbers: no class has the id ${classId}. See ref/catalogs/classes.json.`);
  const row = definition.progression.find((entry) => entry.level === level);
  if (!row) throw new Error(`classNumbers: the class ${classId} has no level ${level}. Its top level is ${definition.max_level}.`);
  return { thac0: row.thac0, attack_bonus: row.attack_bonus, saves: { values: { ...row.saves }, save_as: `${definition.name} ${level}` } };
}

// One attack of a monster: attack('bite', '1d8+1') or attack('claw', '1d4', { count: 2 }). Damage is
// one dice term with an optional flat modifier. Pass a list of these as monsterCopy's `attacks`.
export const attack = (name, damage, { count = 1, effects = [] } = {}) => ({
  count,
  name,
  damage,
  fixed_damage: null,
  fixed_damage_options: [],
  by_weapon: false,
  by_weapon_modifier: 0,
  effects,
});

// An ability that is text for the referee: ability('howl', 'Howl', 'Its howl carries a mile.'). The
// game runs nothing for it. For an ability the game does run, such as paralysis or a breath weapon,
// copy it from a built-in monster that has it with abilityFrom, so its parameters are the game's.
export const ability = (tag, name, prose, { manual = true, params = {} } = {}) => ({ tag, name, prose, manual, params });

// An ability of a built-in monster, by its tag: abilityFrom('ghoul', 'paralysis').
export function abilityFrom(baseId, tag) {
  const found = baseTemplate(baseId).abilities.find((entry) => entry.tag === tag);
  if (!found) {
    throw new Error(`abilityFrom: ${baseId} has no ability tagged ${tag}. It has: ${baseTemplate(baseId).abilities.map((entry) => entry.tag).join(', ') || 'none'}.`);
  }
  return found;
}

const INHERITED = ['abilities', 'defenses', 'categories', 'alignment', 'morale', 'movement', 'morale_alternates'];
const isEmpty = (field, value) =>
  field === 'defenses'
    ? !value || (value.harmed_only_by.length === 0 && value.reductions.length === 0 && Object.keys(value.energy).length === 0 && value.condition_immunities.length === 0)
    : field === 'alignment' || field === 'morale' || field === 'movement'
      ? false
      : !value || value.length === 0;

// Bundle a copy of a built-in monster under a new id and return that id.
//
//   id       required. Prefix it with the site's name, because monster ids are global.
//   hp       the hit points the module lists. Every monster spawned from the copy has exactly this
//            many. Use it for one monster or for a group that all share one value. For a group
//            with mixed hit points, leave it out and put the module's values in the referee notes:
//            one copy for each value would split the group into several groups in play.
//   name, display_name, display_name_plural, family_id, intro
//            labels. Leave them out to keep the base monster's. Set family_id to hide what a
//            disguised monster is.
//   carried  true keeps the base monster's treasure type. By default a copy has none, because the
//            game rolls carried treasure for every monster even when the encounter's `hoard` is
//            false, and a conversion places the module's treasure by hand.
//   flies    true makes the copy move at its fastest flying or gliding rate. The game moves a
//            monster at its ground rate, so a creature that fights on the wing closes very slowly
//            without this. Leave it off for a slow flier the party is meant to be able to walk
//            away from, and say in the notes which you chose.
//
// To restate a creature from another rule system, these set the numbers the game doesn't derive:
//   hd       the hit dice: 3, or { count: 3, modifier: 1, asterisks: 1 }, or { count: 1, die: 4 }
//            for half a hit die. The attack row, the saves, and the experience value follow from
//            the server's tables.
//   ac       the descending armour class. The ascending one is set to match.
//   saveAs   [class id, level], for a person: the attack row and saves of that class and level.
//   attacks  a list of attack() entries, which replaces the base monster's attacks.
//   abilities, defenses, categories, alignment, morale, movement, morale_alternates
//            what the copy has in place of the base monster's. A copy inherits all seven unless
//            you say otherwise, so a copy of a ghoul paralyses and a copy of a wolf runs like one.
//            Pass a value to replace one ([] clears abilities or categories,
//            { options: ['neutral'], usual: null } is an alignment, 8 is a morale,
//            [{ rate_feet: 120, encounter_rate_feet: 40, descriptor: null }] is a movement), or the
//            word 'keep' to say the base monster's is right. The build warns about a restated
//            creature that inherits one of them without either.
//   changes  any other template fields to replace, such as { morale: 10 }. They win over all of
//            the above.
export function monsterCopy(baseId, options = {}) {
  const { id, hp, name, display_name, display_name_plural, family_id, intro, carried = false, flies = false, hd, ac, saveAs, attacks, changes = {} } = options;
  if (!id) throw new Error(`monsterCopy(${baseId}): id is required`);
  if (baseTemplates()[id]) throw new Error(`monsterCopy: ${id} is a built-in monster id. Choose an id with the site's prefix.`);
  if (bundledMonsters.has(id)) throw new Error(`monsterCopy: ${id} is bundled twice. Bundle it once and share the constant.`);
  const base = baseTemplate(baseId);
  const restated = {};
  if (hd !== undefined) {
    const dice = typeof hd === 'number' ? { count: hd } : hd;
    const { count, die = 8, modifier = 0, asterisks = 0 } = dice;
    restated.hit_dice = { count, die, modifier, asterisks, average_hp: Math.max(1, Math.floor((count * (die + 1)) / 2) + modifier), fixed_hp: null };
    Object.assign(restated, derivedNumbers({ count, die, modifier, asterisks }));
  }
  if (saveAs !== undefined) Object.assign(restated, classNumbers(saveAs[0], saveAs[1]));
  if (ac !== undefined) Object.assign(restated, { ac, ac_ascending: 19 - ac });
  if (attacks !== undefined) restated.attacks = [{ use: 'primary', attacks }];
  for (const field of INHERITED) {
    if (options[field] !== undefined && options[field] !== 'keep') restated[field] = options[field];
  }
  const template = {
    ...base,
    ...(carried ? {} : { treasure: structuredClone(NO_TREASURE) }),
    ...restated,
    ...changes,
    id,
    name: name ?? base.name,
    display_name: display_name ?? base.display_name,
    display_name_plural: display_name_plural ?? base.display_name_plural,
    family_id: family_id ?? base.family_id,
    intro: intro ?? base.intro,
    page: '',
  };
  if (flies) {
    const modes = changes.movement ?? restated.movement ?? base.movement;
    const air = modes.filter((mode) => mode.descriptor !== null).sort((a, b) => b.rate_feet - a.rate_feet)[0];
    if (!air) throw new Error(`monsterCopy(${baseId}): flies is set, but the base monster has no flying rate`);
    // The game reads the mode with no descriptor, so the flying rate goes there.
    template.movement = [{ ...air, descriptor: null }];
  }
  if (hp !== undefined) {
    template.hit_dice = { ...template.hit_dice, fixed_hp: hp, average_hp: hp };
  }
  bundledMonsters.set(id, template);
  // What the copy still has from its base without anyone having said so, for the build's warning.
  const isRestated = [display_name, family_id, hd, ac, saveAs, attacks].some((value) => value !== undefined) || ['hit_dice', 'attacks', 'ac'].some((field) => field in changes);
  const inherits = Object.fromEntries(
    INHERITED.filter((field) => options[field] === undefined && !(field in changes) && !(field === 'movement' && flies) && !isEmpty(field, base[field])).map((field) => [field, base[field]]),
  );
  monsterRecord.set(id, { base: baseId, restated: isRestated, inherits });
  return id;
}

// What a copy keeps from its base monster without having been told to: inherited('mill_hound')
// returns the fields among abilities, defenses, categories, alignment, morale, movement, and
// morale_alternates that the copy inherited silently. Read it when you restate a creature.
export const inherited = (copyId) => structuredClone(monsterRecord.get(copyId)?.inherits ?? {});

// Bundle a monster template you wrote in full and return its id. This is rarely needed.
export function bundleMonster(template) {
  if (baseTemplates()[template.id] || bundledMonsters.has(template.id)) {
    throw new Error(`bundleMonster: a monster with the id ${template.id} already exists`);
  }
  bundledMonsters.set(template.id, template);
  return template.id;
}

// Bundle a mundane item, such as a quest item or a key, and return its id. Triggers, gates, and
// quests can match it with itemAcquired and hasItem.
export function gearItem(id, name, extra = {}) {
  if (bundledItems.has(id)) throw new Error(`gearItem: ${id} is bundled twice. Bundle it once and share the constant.`);
  bundledItems.set(id, {
    item_type: 'gear',
    id,
    name,
    cost_gp: 0,
    lot_size: 1,
    capacity_coins: null,
    combat: null,
    params: {},
    overrides_applied: [],
    ...extra,
  });
  return id;
}

// Bundle a copy of a built-in weapon, armour, ammunition, or gear item under a new id, and return
// the id: itemCopy('sword', { id: 'mill_cleaver', name: 'Butcher\'s cleaver', changes: { damage: '1d6' } }).
// Read the base item's fields in tools/base-equipment.json before you change one. An adventure
// can't bundle a magic item: a cache's magic_item_ids takes built-in ids only.
export function itemCopy(baseId, { id, name, changes = {} } = {}) {
  const base = catalog('tools/base-equipment.json', 'an item copy').templates[baseId];
  if (!base) throw new Error(`itemCopy: no built-in item has the id ${baseId}. Search ref/catalogs/equipment.json for the id.`);
  if (!id) throw new Error(`itemCopy(${baseId}): id is required`);
  if (bundledItems.has(id)) throw new Error(`itemCopy: ${id} is bundled twice. Bundle it once and share the constant.`);
  bundledItems.set(id, { ...structuredClone(base), ...changes, id, name: name ?? base.name, overrides_applied: [] });
  return id;
}

// Bundle a copy of a built-in spell under a new id, and return the id. Read the base spell in
// tools/base-spells.json first. A bundled spell is rare: test it in a game before you rely on it.
export function spellCopy(baseId, { id, name, changes = {} } = {}) {
  const base = catalog('tools/base-spells.json', 'a spell copy').templates[baseId];
  if (!base) throw new Error(`spellCopy: no built-in spell has the id ${baseId}. Search ref/catalogs/spells.json for the id.`);
  if (!id) throw new Error(`spellCopy(${baseId}): id is required`);
  return bundleSpell({ ...structuredClone(base), ...changes, id, name: name ?? base.name, overrides_applied: [] });
}

// Bundle a spell template you wrote in full and return its id.
export function bundleSpell(template) {
  if (bundledSpells.has(template.id)) throw new Error(`bundleSpell: ${template.id} is bundled twice`);
  bundledSpells.set(template.id, template);
  return template.id;
}

export const allBundledMonsters = () => [...bundledMonsters.values()];
export const allBundledItems = () => [...bundledItems.values()];
export const allBundledSpells = () => [...bundledSpells.values()];
// The build's record of each copy: { copy id: { base, restated, inherits } }.
export const monsterRecords = () => Object.fromEntries(monsterRecord);
// The built-in monster each copy was made from: { copy id: base id }.
export const monsterBases = () => Object.fromEntries([...monsterRecord].map(([id, entry]) => [id, entry.base]));

// ---------------------------------------------------------------------------------------------
// Treasure. Each pile is rolled once, from a seed made of the key you pass, so every build gives
// the same numbers. Use a different key for each cache.
// ---------------------------------------------------------------------------------------------

// Coins for piles the module counts in units: hold('mill.hearth', [[2, 'sack', 'sp'], [1, 'chest', 'gp']])
// returns an object such as { sp: 215, gp: 1163 }, to pass as a treasure cache's `coins`. Each pile
// is [how many, a unit of COIN_UNITS, the metal].
export function hold(key, piles) {
  const out = {};
  piles.forEach(([count, unit, metal], index) => {
    const formula = COIN_UNITS[unit];
    if (!formula) {
      throw new Error(`hold(${key}): COIN_UNITS has no unit "${unit}". It has: ${Object.keys(COIN_UNITS).join(', ')}.`);
    }
    for (let n = 0; n < count; n += 1) {
      const random = roller(`${key}/${index}/${n}/${unit}/${metal}`);
      out[metal] =
        (out[metal] ?? 0) + random.dice(formula.count, formula.sides) * formula.times + (formula.plus ? random.die(formula.plus) : 0);
    }
  });
  return stated(out);
}

// An amount of 0 stays 0. A positive amount never scales below 1.
const scaled = (amount) => (TREASURE_FACTOR === 1 || !(amount > 0) ? amount : Math.max(1, Math.round(amount * TREASURE_FACTOR)));

// Coins in an amount the module states: stated({ gp: 40, sp: 120 }). Use it for a cache's `coins`
// in place of a bare object, so that the treasure factor applies.
export const stated = (amounts) => Object.fromEntries(Object.entries(amounts).map(([metal, n]) => [metal, scaled(n)]));

// A valuable of a value the module states: statedValuable('jewellery', 'Silver thimble', 30).
// The format has two kinds, 'gem' and 'jewellery'. Anything else worth money that isn't a coin or
// a gem, such as an art object, a bale of cloth, or a bar of metal, is 'jewellery' with a name
// that says what it is. Ten coins weigh a pound.
export function statedValuable(kind, name, value_gp, weight_coins = kind === 'gem' ? 1 : 10, phrase = undefined) {
  if (kind !== 'gem' && kind !== 'jewellery') {
    throw new Error(`statedValuable: the kind "${kind}" is not one the format has. Use 'gem' for a gem and 'jewellery' for anything else worth money, such as an art object or trade goods, and say what it is in the name.`);
  }
  return lib.valuable(kind, name, scaled(value_gp), weight_coins, phrase);
}

// Gems the module leaves unvalued: gems('mill.sack', 3) returns three valuables, each valued on
// GEM_TABLE. Pass names to name them, in order. An unnamed gem reads "a gem" to the players.
export function gems(key, count, names = []) {
  return Array.from({ length: count }, (_, n) => {
    const roll = roller(`${key}/gem/${n}`).die(100);
    const value_gp = GEM_TABLE.find(([upTo]) => roll <= upTo)[1];
    return { kind: 'gem', name: names[n] ?? '', value_gp: scaled(value_gp), weight_coins: 1 };
  });
}

// One gem of a value the module states.
export const gemOf = (value_gp, name = '', phrase = undefined) => ({
  kind: 'gem',
  name,
  value_gp: scaled(value_gp),
  weight_coins: 1,
  ...(phrase === undefined ? {} : { phrase }),
});

// Jewellery the module leaves unvalued: jewellery('mill.shelf', ['Silver thimble']). Give every
// piece a name, because the module usually says what it is.
export function jewellery(key, names, phrases = []) {
  return names.map((name, n) => ({
    kind: 'jewellery',
    name,
    value_gp: scaled(roller(`${key}/jewellery/${n}`).dice(JEWELLERY_VALUE.count, JEWELLERY_VALUE.sides) * JEWELLERY_VALUE.times),
    weight_coins: 10,
    ...(phrases[n] === undefined ? {} : { phrase: phrases[n] }),
  }));
}

// ---------------------------------------------------------------------------------------------
// Flags as data. Declare a flag once, use the declaration in triggers, and export it, so the
// referee's guide and the build's checks read the same definition the triggers use.
//
//   const SLUICE = flag('mill.sluice', {
//     shut: { setBy: 'game', meaning: 'The gate of area 6 is shut.', when: 'the party first arrives' },
//     open: { setBy: 'either', meaning: 'The gate of area 6 opens and stays open.',
//             when: 'the party turns the wheel in area 4', once: true },
//   });
//   SLUICE.set('open')        a set_flag consequence
//   SLUICE.is('open')         a flag_equals condition
//   SLUICE.whenSet('open')    a flag_set pattern. With no value it matches any write.
//   `${SLUICE}`               the key, for referee text
//   export const flags = exportFlags(SLUICE, ...);
//
// Each value states:
//   setBy    'game' (a trigger sets it), 'referee' (a person sets it), or 'either'
//   meaning  one sentence on what the value does
//   when     one clause on when it is set. For a referee value this is the instruction.
//   acts     whether the referee acts on it. The default is true unless setBy is 'game'.
//   once     true when it works once, false when it works every time it is set. The default is false.
//   group    a label for a run of values that the guide lists as one line, such as 'r1 to r24'
// The option `owner` names the file that owns a flag other files also write or answer.
// A value with an underscore fails the build's lint, because one app prints it as a space.
// ---------------------------------------------------------------------------------------------

const SETTERS = ['game', 'referee', 'either'];

export function flag(key, values, { owner = null } = {}) {
  if (typeof key !== 'string' || !key) throw new Error('flag: the key must be a string such as "mill.sluice"');
  const entries = Object.entries(values).map(([value, spec]) => {
    if (!SETTERS.includes(spec.setBy)) {
      throw new Error(`flag ${key}, value ${value}: setBy must be one of ${SETTERS.join(', ')}`);
    }
    if (!spec.meaning) throw new Error(`flag ${key}, value ${value}: meaning is required, as one sentence`);
    return {
      key,
      value,
      setBy: spec.setBy,
      meaning: spec.meaning,
      when: spec.when ?? '',
      acts: spec.acts ?? spec.setBy !== 'game',
      once: spec.once ?? false,
      owner,
      group: spec.group ?? null,
      // The site file this value belongs to, when it is declared outside that file. The build
      // leaves the value out while the site is not in SITES.
      site: spec.site ?? null,
    };
  });
  const checked = (value) => {
    if (!(value in values)) {
      throw new Error(
        `flag ${key} has no value "${value}". It declares: ${Object.keys(values).join(', ')}. Add the value to the flag's definition or fix the spelling.`,
      );
    }
    return value;
  };
  return {
    key,
    owner,
    entries,
    values: Object.keys(values),
    set: (value) => ({ command_type: 'set_flag', source: null, key, value: checked(value) }),
    is: (value) => ({ condition_type: 'flag_equals', key, value: checked(value) }),
    whenSet: (value = null) => ({ pattern_type: 'flag_set', key, value: value === null ? null : checked(value) }),
    toString: () => key,
    toJSON: () => key,
  };
}

// The `flags` export of a module: one entry for each value of each flag it declares.
export const exportFlags = (...declared) => declared.flatMap((f) => f.entries);

// Values for a flag that counts: countedValues(['first', 'second'], (name, n) => `Visit ${n + 1}.`)
// returns the object that flag() takes, with every value set by the game.
export const countedValues = (names, meaning, extra = {}) =>
  Object.fromEntries(names.map((name, n) => [name, { setBy: 'game', meaning: meaning(name, n), ...extra }]));

const keyOf = (keyOrFlag) => (typeof keyOrFlag === 'string' ? keyOrFlag : keyOrFlag.key);

// ---------------------------------------------------------------------------------------------
// Patterns, conditions, and consequences. Each one that takes a flag accepts the key as a string
// or a flag declared with flag(), and a declared flag refuses a value it doesn't declare.
// ---------------------------------------------------------------------------------------------

export const clause = (pattern, conditions = []) => ({ pattern, conditions });
export const areaEntered = (dungeon_id, level_number, area_id) => ({
  pattern_type: 'area_entered',
  dungeon_id,
  level_number,
  area_id,
});
export const levelEntered = (dungeon_id, level_number) => ({ pattern_type: 'level_entered', dungeon_id, level_number });
export const dungeonEntered = (dungeon_id) => ({ pattern_type: 'dungeon_entered', dungeon_id });
export const townEntered = () => ({ pattern_type: 'town_entered' });
export const monsterDefeated = (template_id) => ({ pattern_type: 'monster_defeated', template_id });
export const itemAcquired = (item_id) => ({ pattern_type: 'item_acquired', item_id });
export const flagSet = (keyOrFlag, value = null) =>
  typeof keyOrFlag === 'string' ? { pattern_type: 'flag_set', key: keyOrFlag, value } : keyOrFlag.whenSet(value);

export const flagEquals = (keyOrFlag, value) =>
  typeof keyOrFlag === 'string' ? lib.flagEquals(keyOrFlag, value) : keyOrFlag.is(value);

export const setFlag = (keyOrFlag, value) =>
  typeof keyOrFlag === 'string' ? { command_type: 'set_flag', source: null, key: keyOrFlag, value } : keyOrFlag.set(value);

// Bring monsters in: spawn('mill_guard', 2, 60) or spawn('mill_moth', '1d4'). The game rolls their
// reaction unless you give a stance. At osrlib 2.18.0 a spawn takes `stance`, `aware` (the
// monsters can't be surprised), `party_aware` (the party can't be), and `stance_fixed` (a parley
// changes nothing): spawn('mill_guard', 2, 60, { stance: 'hostile', stance_fixed: true }). A spawn
// on a trigger that fires in town is dropped with a note, and the trigger's other consequences still
// run (probe town-events).
export const spawn = (template_id, count, distance_feet = 30, { stance, aware, party_aware, stance_fixed } = {}) => ({
  command_type: 'spawn_monsters',
  source: null,
  template_id,
  count_dice: typeof count === 'number' ? null : count,
  count_fixed: typeof count === 'number' ? count : null,
  distance_feet,
  ...(stance === undefined ? {} : { stance }),
  ...(aware === undefined ? {} : { aware }),
  ...(party_aware === undefined ? {} : { party_aware }),
  ...(stance_fixed === undefined ? {} : { stance_fixed }),
});

// A character is a selector: '@first', '@party', or '@carrier' (whoever carries the item).
export const grantItem = (item_id, character_id = '@first', quantity = 1) => ({
  command_type: 'grant_item',
  source: null,
  character_id,
  item_id,
  quantity,
});
export const takeItem = (item_id, character_id = '@carrier', quantity = 1) => ({
  command_type: 'remove_item',
  source: null,
  character_id,
  item_id,
  quantity,
});
export const grantCoins = (values, character_id = '@first') => ({
  command_type: 'grant_coins',
  source: null,
  character_id,
  coins: lib.coins(values),
});
export const takeCoins = (values, character_id = '@first') => ({
  command_type: 'remove_coins',
  source: null,
  character_id,
  coins: lib.coins(values),
});
export const awardXp = (amount, character_id = '@party') => ({ command_type: 'award_xp', source: null, character_id, amount });

// Change a door: doorState('mill', 1, [3, 7], 'east', { open: true, discovered: true }). A field
// you leave out stays as it is. The fields are open, wedged, discovered, and unlocked.
export const doorState = (dungeon_id, level_number, [x, y], direction, state) => ({
  command_type: 'set_door_state',
  source: null,
  dungeon_id,
  level_number,
  x,
  y,
  direction,
  open: null,
  wedged: null,
  discovered: null,
  unlocked: null,
  ...state,
});
// Show a secret door to the players and open it.
export const revealDoor = (dungeon_id, level_number, cell, direction) =>
  doorState(dungeon_id, level_number, cell, direction, { open: true, discovered: true });

export const placeParty = (dungeon_id, level_number, position, facing = 'north') => ({
  command_type: 'place_party',
  source: null,
  location: { kind: 'dungeon', dungeon_id, level_number, position, facing },
});
export const advanceTime = (n, unit = 'turn') => ({ command_type: 'advance_time', source: null, n, unit });
// End the open encounter. `resolve_area` true marks the area's keyed encounter as dealt with. With
// false, the keyed encounter opens again when the party next walks into the area from outside (osrlib
// 2.18.0; at 2.13.0 it opened again on any step inside). end_encounter needs an open encounter: to
// clear an area the party hasn't met yet, use resolveArea.
export const endEncounter = (outcome = 'departed', resolve_area = false) => ({
  command_type: 'end_encounter',
  source: null,
  outcome,
  resolve_area,
});

// Consequences the format gained after osrlib 2.13.0 (seen at 2.18.0). A trigger or a quest can carry
// each of them, and a referee can send each as a command.
// Arm, disarm, or spring a room trap (name its area) or a treasure trap (name its cache). 'sprung'
// only sets the state: the trap's effect doesn't happen and no trap event is sent.
export const setTrapState = (dungeon_id, level_number, { area = null, feature = null }, state) => ({
  command_type: 'set_trap_state',
  source: null,
  dungeon_id,
  level_number,
  area_id: area,
  feature_id: feature,
  state,
});
// Show a hidden cache (a feature with hidden: true) to the players, or hide it again.
export const setHiddenState = (dungeon_id, level_number, feature_id, found = true) => ({
  command_type: 'set_hidden_state',
  source: null,
  dungeon_id,
  level_number,
  feature_id,
  x: null,
  y: null,
  side: null,
  found,
});
// Clear a keyed area of its monsters for good, met or not, with no encounter open.
export const resolveArea = (dungeon_id, level_number, area_id) => ({ command_type: 'resolve_area', source: null, dungeon_id, level_number, area_id });

// A flag that holds a count, moved on by increment_flag and tested with flag_at_least:
//   const CANDLES = countFlag('chapel.candles', 4, { meaning: (n) => `${n} candles are lit.`, when: 'a candle is lit' });
//   CANDLES.increment()       an increment_flag consequence
//   CANDLES.atLeast(4)        a flag_at_least condition (CANDLES.below(4) is its negation)
//   CANDLES.whenReaches(2)    a flag_set pattern that matches the write of the count 2
//   CANDLES.whenSet()         a flag_set pattern that matches any write
//   CANDLES.is(3)             a flag_equals condition on one count
// Its exported values are the counts 1 to `max`, each set by the game, so the flag lists and the
// lint know every count the adventure can reach. A flag never written reads as no value, so test
// "none yet" with below(1). It moves only by increment(): set() throws.
export function countFlag(key, max, { meaning, when = '', owner = null } = {}) {
  const values = Object.fromEntries(
    Array.from({ length: max }, (_, n) => [String(n + 1), { setBy: 'game', meaning: meaning(n + 1), when, group: `1 to ${max}` }]),
  );
  const base = flag(key, values, { owner });
  const checked = (n) => {
    if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`count flag ${key} counts from 1 to ${max}, not ${n}`);
    return n;
  };
  return {
    ...base,
    max,
    increment: (by = 1) => ({ command_type: 'increment_flag', source: null, key, by }),
    atLeast: (n) => ({ condition_type: 'flag_at_least', key, value: checked(n), negate: false }),
    below: (n) => ({ condition_type: 'flag_at_least', key, value: checked(n), negate: true }),
    whenReaches: (n) => ({ pattern_type: 'flag_set', key, value: checked(n) }),
    // With no argument: any write of the count. With a number: the write that makes it that number,
    // which is what flagSet(flag, n) and onFlag(id, flag, n) ask for.
    whenSet: (n = null) => ({ pattern_type: 'flag_set', key, value: n === null || n === undefined ? null : checked(n) }),
    set: () => {
      throw new Error(`count flag ${key} moves only by increment()`);
    },
    is: (n) => ({ condition_type: 'flag_equals', key, value: checked(n) }),
    toString: () => key,
    toJSON: () => key,
  };
}

// A condition that holds while another doesn't: not(flagEquals(...)). Every condition type takes
// `negate` at osrlib 2.18.0 (flag_equals, flag_at_least, has_item, effect_active). A flag that was
// never written equals no value, so not(FLAG.is('x')) holds for it.
export function not(condition) {
  if (!['flag_equals', 'flag_at_least', 'has_item', 'effect_active'].includes(condition.condition_type)) {
    throw new Error(`not(): the format can negate flag_equals, flag_at_least, has_item, and effect_active, not ${condition.condition_type}`);
  }
  return { ...condition, negate: !condition.negate };
}

// ---------------------------------------------------------------------------------------------
// Triggers, prompts, and objectives
// ---------------------------------------------------------------------------------------------

// A trigger. `fired` is the referee's line and should open with the trigger's condition, because a
// referee can read it before it fires. `journal` is the players' line.
export function trigger(id, when, { conditions = [], consequences = [], repeatable = false, fired = '', journal = '' } = {}) {
  return { id, when, conditions, repeatable, consequences, narrative: lib.narrative({ fired, journal }) };
}

// A trigger that answers a flag. Most repeat, so the referee can set the same value again.
export function onFlag(id, keyOrFlag, value, { fired, journal = '', conditions = [], consequences = [], repeatable = true } = {}) {
  return trigger(id, flagSet(keyOrFlag, value), { conditions, consequences, repeatable, fired, journal });
}

// A prompt for the referee at a place: a repeatable trigger with no consequence and no journal
// line. `text` says what the referee does now, in two or three sentences, and opens with the
// moment ("Each time the party enters the yard, ...").
export function prompt(id, when, text, { conditions = [] } = {}) {
  return trigger(id, when, { conditions, repeatable: true, fired: text });
}

// A quest objective: objective('cellar', 'Clear the cellar', clause(...), { progress: '...' }).
export function objective(id, name, when, { progress = '', offer = '', hidden = false, reveal_when = null } = {}) {
  return { id, name, when, hidden, reveal_when, narrative: lib.narrative({ progress, offer }) };
}

// The sentence that ends what a referee who is also playing should read. Put what the referee does
// before it and the secret after it, in any referee text that an app shows unasked: a trigger's
// fired text, a level's guidance, the notes of a feature in a room the party crosses. The play tool
// cuts a referee's line at the words "stop here", so keep those two words if you reword it.
export const STOP_HERE = 'The rest is for a referee who is not also playing, so stop here if you are.';

// Paragraphs of a feature's referee notes, which keep their line breaks.
export const notes = (...paragraphs) => paragraphs.join('\n\n');

// A level's guidance as labelled parts in one block: guide(['Flags', '...'], ['Background', '...']).
// Some apps drop line breaks from guidance, so each part opens with a label a referee can find by eye.
export const guide = (...parts) => parts.map(([label, text]) => `${label}: ${text}`).join(' ');

// ---------------------------------------------------------------------------------------------
// Wandering monsters
// ---------------------------------------------------------------------------------------------

// No wandering checks on this level. A level must say so: with nothing stated, the game makes its
// default checks on its built-in table for the level number.
export const NO_WANDERING = { chance_in_six: 0, interval_turns: 2, table: null };

// Wandering checks with the module's own table: wandering(1, 2, wanderingTable(...)).
export const wandering = (chance_in_six, interval_turns, table) => ({ chance_in_six, interval_turns, table });

// ---------------------------------------------------------------------------------------------
// A creature a trigger brings in. A keyed encounter can't be absent and can't move, so a creature
// that may be away, that arrives later, or that the party can drive off is not keyed. One flag says
// whether it is there.
//
//   const [appears, defeated] = creatureByTrigger({
//     id: 'mill_wolves', flag: WOLVES, home: 'home', gone: 'cleared',
//     dungeon: D, level: 1, area: 'yard', template: WOLF, count: 3, distance: 60,
//     fired: 'While the flag mill.wolves reads home, three wolves ...',
//   });
//
// `appears` fires each time the party enters the area from outside while the flag reads `home`.
// `defeated` sets the flag to `gone` when one of the creatures is defeated, and it repeats, so a
// creature the referee brings back can be defeated again. Something must set the flag to `home`:
// put flag.set(home) in the site's first-arrival trigger. `conditions` adds more conditions to
// `appears`, for a creature that also needs a second flag, such as one that says it is night.
// ---------------------------------------------------------------------------------------------
export function creatureByTrigger({ id, flag: f, home, gone, dungeon, level, area, template, count, distance = 30, conditions = [], fired, journal = '', goneFired, goneJournal = '' }) {
  return [
    trigger(`${id}_appears`, areaEntered(dungeon, level, area), {
      conditions: [flagEquals(f, home), ...conditions],
      consequences: [spawn(template, count, distance)],
      repeatable: true,
      fired,
      journal,
    }),
    trigger(`${id}_defeated`, monsterDefeated(template), {
      consequences: [setFlag(f, gone)],
      repeatable: true,
      fired: goneFired ?? `When one of these creatures is defeated, the game sets the flag ${keyOf(f)} to ${gone}, and they don't come back. If some escaped and should return, set the flag to ${home}.`,
      journal: goneJournal,
    }),
  ];
}

// ---------------------------------------------------------------------------------------------
// A hidden space. A treasure cache in a room is not hidden unless it says so: the players see it
// listed and empty it with one command. From osrlib 2.18.0 the plain way to hide a cache is
// feature({ kind: 'treasure_cache', hidden: true, cell: [x, y], ... }): the game leaves it out of
// the players' view until a search for secret doors on its cell finds it, or a setHiddenState
// consequence shows it (probe hidden-cache-search). Use hiddenSpace only when the module hides a
// space and not a thing: give it a one-cell area of its own outside the room's drawn outline, close
// the area with secret doors, and add a flag that reveals them.
//
//   const crates = hiddenSpace(level, {
//     symbol: 'h',                                  the mask symbol of the hidden cell
//     area: { id: 'behind_the_crates', name: '...', description: '...', features: [cache] },
//     doors: [[[12, 2], 'east']],                   each [cell, side] that leads into the hidden cell
//     reveal: { id: 'mill_crates_moved', flag: CRATES, value: 'moved', fired: '...', journal: '...' },
//   });
//   triggers: [crates.trigger, ...]     and     export const hidden = [...crates.hidden];
//
// A cache in the hidden area has no `cell`, so the players see it only once the party is inside.
// When the thing must not be reachable before some event, also pass `requires`, a gate such as
// gate(SHARDS.is('broken'), { refusal: '...' }): every door into the space then needs it.
// ---------------------------------------------------------------------------------------------
export function hiddenSpace(level, { symbol, area, doors, reveal, requires = null }) {
  level.area(symbol, area);
  for (const [cell, direction] of doors) level.door(cell, direction, { kind: 'secret', requires });
  const caches = (area.features ?? []).filter((f) => f.kind === 'treasure_cache');
  return {
    trigger: reveal
      ? onFlag(reveal.id, reveal.flag, reveal.value, {
          fired: reveal.fired,
          journal: reveal.journal ?? '',
          consequences: doors.map(([cell, direction]) => revealDoor(level.dungeonId, level.number, cell, direction)),
          repeatable: false,
        })
      : null,
    hidden: caches.map((f) => `${level.dungeonId}/${level.number}/${f.id}`),
  };
}

// ---------------------------------------------------------------------------------------------
// A counter. A trigger can't add, so a count is a flag with one trigger for each step. The game
// tries triggers in the order they are listed and checks each condition when its turn comes, so the
// steps are listed from last to first: a step that wrote the value a later step waits for would
// set that step off in the same event. For the wrap from the last value to the first, the last
// step writes a spare value, and one more trigger after all the steps turns it into the first.
//
//   const visit = counter({
//     id: 'mill_visit', flag: VISIT, values: ['first', 'second', 'third'], spare: 'rest',
//     on: townEntered(),
//     each: (to, n) => ({ consequences: [OUT.set(AWAY[n])], fired: `... the game sets ...` }),
//   });
//   triggers: [firstArrival, ...visit.triggers]      firstArrival answers dungeonEntered
//
// `each(to, n, from)` returns what else the step to value `to` (number n, from 0) does, and its
// referee text. Nothing here sets the first value: put flag.set(values[0]) and
// each(values[0], 0).consequences in a once-only trigger of your own. When that trigger answers a
// different event from the steps, such as the first arrival at a site, it can be listed anywhere.
// When it answers the same event as the steps, such as the first return to town, list it after
// them: listed before them, it would write the first value and the first step would fire in the
// same event. Count on townEntered() and not on arrival at a site, because a referee's placement
// of the party also counts as an arrival.
// ---------------------------------------------------------------------------------------------
export function counter({ id, flag: f, values, on, conditions = [], wrap = true, spare = 'rest', each = () => ({}) }) {
  const slug = (value) => String(value).replace(/[^a-z0-9]+/gi, '_');
  const stepTrigger = (from, to, n, written) => {
    const extra = each(to, n, from) ?? {};
    return trigger(`${id}_after_${slug(from)}`, on, {
      conditions: [flagEquals(f, from), ...conditions],
      consequences: [setFlag(f, written), ...(extra.consequences ?? [])],
      repeatable: true,
      fired: extra.fired ?? `When the flag ${keyOf(f)} reads ${from}, the game moves it on to ${to}.`,
    });
  };
  const steps = [];
  for (let n = values.length - 1; n >= 0; n -= 1) {
    const last = n === values.length - 1;
    if (last && !wrap) continue;
    steps.push(last ? stepTrigger(values[n], values[0], 0, spare) : stepTrigger(values[n], values[n + 1], n + 1, values[n + 1]));
  }
  if (wrap) {
    steps.push(
      trigger(`${id}_restart`, on, {
        conditions: [flagEquals(f, spare), ...conditions],
        consequences: [setFlag(f, values[0])],
        repeatable: true,
        fired: `When the count has run through its last value, the game sets the flag ${keyOf(f)} back to ${values[0]}. This happens inside the same event and needs nothing from you.`,
      }),
    );
  }
  return { triggers: steps };
}

// ---------------------------------------------------------------------------------------------
// Scenario quests. A site's hook is a quest, and a quest should reach the players in town, when a
// patron approaches them, and not only after the journey. Every scenario quest is activated by one
// flag, FLAGS.scenario, set to that site's value from SCENARIOS: by campaign.mjs when a patron
// offers the work, by the referee, or by the site's own arrival trigger when the party turns up
// unasked.
//
//   quest:    activation: scenarioOffered(D)
//   trigger:  scenarioOnArrival(D, { place, quest })   put it in the site's triggers
// ---------------------------------------------------------------------------------------------

// Flags that more than one file writes or answers. Declare each here, with `owner` set to the file
// that owns it, and add it to the `flags` export at the end of this file.
export const FLAGS = {
  scenario: flag(
    'campaign.scenario',
    Object.fromEntries(
      Object.keys(SCENARIOS).map((dungeonId) => [
        scenarioValue(dungeonId),
        {
          // With no referee only the game sets it: the site's arrival trigger.
          setBy: NO_REFEREE ? 'game' : 'either',
          meaning: `The scenario quest of ${scenarioName(dungeonId)} starts, and the players read the patron's offer.`,
          when: NO_REFEREE ? 'the party first arrives at the site' : 'a patron offers the work in town, or the party first arrives at the site unasked',
          once: true,
          site: typeof SCENARIOS[dungeonId] === 'object' ? (SCENARIOS[dungeonId].site ?? null) : null,
        },
      ]),
    ),
    { owner: 'shared' },
  ),
};

// The scenario flag's value for a dungeon. An entry of SCENARIOS is { value, name }, or the value
// alone, in which case the name is the dungeon's id in words.
export function scenarioValue(dungeonId) {
  const entry = SCENARIOS[dungeonId];
  if (!entry) {
    throw new Error(`SCENARIOS in shared.mjs has no entry for the dungeon ${dungeonId}. Add one: { value, name }, with no underscore in the value.`);
  }
  return typeof entry === 'string' ? entry : entry.value;
}

// The dungeon's name as a referee reads it in a sentence, such as "the old mill".
export function scenarioName(dungeonId) {
  const entry = SCENARIOS[dungeonId];
  return typeof entry === 'object' && entry?.name ? entry.name : String(dungeonId).replace(/_/g, ' ');
}

// The activation clause of a site's scenario quest. With no referee, the `start` scenario's quest
// has none: it is active from the first command, with no activation event, so its offer is read on
// the app's quest card (and in bxvtt 0.9.0 nowhere in the feed). Repeat the offer in a once-only
// journal line when the party first arrives (campaign.mjs has one).
export const scenarioOffered = (dungeonId) =>
  NO_REFEREE && SCENARIOS[dungeonId]?.start ? null : clause(FLAGS.scenario.whenSet(scenarioValue(dungeonId)));

// The scenario the party is offered at the start of play: the entry with `start: true`, else the
// first entry whose site is in the adventure, as campaign.mjs reads it. Null when there is none.
export function startScenario(inAdventure = () => true) {
  const ids = Object.keys(SCENARIOS).filter(inAdventure);
  return ids.find((id) => SCENARIOS[id]?.start) ?? ids[0] ?? null;
}

// A once-only trigger that offers the scenario when the party first arrives at the site. Setting
// the flag a second time does nothing to a quest that is already active.
// Pass the quest by the name a referee sees, because an app lists every site's triggers together:
// scenarioOnArrival(D, { quest: 'Clear the old mill' }). The place is the dungeon's name in
// SCENARIOS unless you pass `place`.
// This trigger starts the quest, so its text is where a referee reads what belongs to the quest and
// not to a place: pass `fee` (a kind from FEES) and `payer` ('a guild') to add the note on a default
// fee, and `more` for anything else, such as how to complete an objective by hand. A level's
// guidance is no place for either, because it is not on screen in town, where the quest is paid.
export function scenarioOnArrival(dungeonId, { place = scenarioName(dungeonId), quest = "this site's scenario quest", fee: feeKind = null, payer = null, more = '' } = {}) {
  const value = scenarioValue(dungeonId);
  const note = feeKind ? ` ${feeNote(feeKind, payer ?? 'this kind of patron')}` : '';
  return trigger(`${dungeonId}_scenario_on_arrival`, dungeonEntered(dungeonId), {
    consequences: [FLAGS.scenario.set(value)],
    fired: `When the party first arrives at ${place}, the game sets the flag ${FLAGS.scenario} to ${value}, which starts ${quest.startsWith('this ') ? quest : `the quest ${quest}`} if a patron hasn't already offered it in town.${note}${more ? ` ${more}` : ''}`,
  });
}

// ---------------------------------------------------------------------------------------------
// Fees
// ---------------------------------------------------------------------------------------------

// The reward of a quest whose patron pays and whose module names no sum: rewards: [fee('community')].
// Where the module names a sum, use grantCoins with that sum.
export function fee(kind) {
  if (!(kind in FEES)) throw new Error(`fee: FEES has no kind "${kind}". It has: ${Object.keys(FEES).join(', ')}.`);
  return grantCoins({ gp: FEES[kind] });
}

// A sentence for the referee about a default fee. scenarioOnArrival adds it to the text of the
// trigger that starts the quest when you pass `fee`.
export const feeNote = (kind, who) =>
  `The quest pays ${FEES[kind]} gp when it completes. The module names no fee, so that amount is this conversion's default for ${who}, and you can pay more or less with Give or take coins.`;

// ---------------------------------------------------------------------------------------------
// The flag lists, for the referee's guide in campaign.mjs. The build writes .build/flags.json from
// every module's `flags` export before it loads campaign.mjs.
// ---------------------------------------------------------------------------------------------

export function readFlags() {
  const file = new URL('../../.build/flags.json', import.meta.url);
  if (!existsSync(file)) {
    throw new Error('.build/flags.json is missing. Run `node tools/flags.mjs`, or build with `node tools/build.mjs`, which writes it first.');
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

// The flag list of one module, as text for the guide: flagGuide('mill').
//   lines   one line for each value the referee acts on, in the order the module exported them, in
//           the form "mill.sluice = open (you set it): The gate opens. Set it when the party turns
//           the wheel."
//   kept    what the game keeps for itself: the key of a flag with no value the referee acts on,
//           and "key (value, value)" for the game-only values of a flag that also has one.
// The second argument is where the entries come from. Leave it out to read .build/flags.json. For
// the module you are writing, pass your own declarations, because the file's entries for it come
// from the build before this one: flagGuide('campaign', exportFlags(GUIDE, STAY)).
export function flagGuide(moduleName, source = readFlags()) {
  const mine = Array.isArray(source)
    ? source.flatMap((entry) => (Array.isArray(entry?.entries) ? entry.entries : [entry]))
    : source.flags.filter((entry) => entry.module === moduleName);
  const who = { referee: 'you set it', either: 'you or the game set it', game: 'the game sets it' };
  const lines = [];
  const seenGroups = new Set();
  for (const entry of mine.filter((e) => e.acts)) {
    if (entry.group) {
      if (seenGroups.has(`${entry.key}/${entry.group}`)) continue;
      seenGroups.add(`${entry.key}/${entry.group}`);
    }
    const when = entry.when ? ` Set it when ${entry.when}.` : '';
    lines.push(`${entry.key} = ${entry.group ?? entry.value} (${who[entry.setBy]}): ${entry.meaning}${when}${entry.once ? ' It works once.' : ''}`);
  }
  const acted = new Set(mine.filter((e) => e.acts).map((e) => e.key));
  const kept = [...new Set(mine.filter((e) => !e.acts).map((e) => e.key))].map((key) => {
    if (!acted.has(key)) return key;
    return `${key} (${mine.filter((e) => e.key === key && !e.acts).map((e) => e.value).join(', ')})`;
  });
  return { lines, kept };
}

// The flags this file declares.
export const flags = exportFlags(...Object.values(FLAGS));
