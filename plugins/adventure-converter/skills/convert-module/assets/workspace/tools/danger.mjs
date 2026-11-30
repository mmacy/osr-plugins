#!/usr/bin/env node
// Print the margin of a fight: how long the monsters need to beat the party's front rank, divided
// by how long the party needs to beat the monsters. It is the arithmetic of "Preserve relative
// danger" in the rule-systems reference of the adventure-format skill, done from the catalogs.
import { existsSync, readFileSync } from 'node:fs';
import { at, cli, fail, server, serverUrl } from './workspace.mjs';

const USAGE = `
Usage: node tools/danger.mjs <monster id> [<count>] --party <file> [--file <adventure.json>] [--front <n>|all]

Prints the margin for <count> of a monster (default 1) against a party, with the numbers it used.
A margin of 3 or more is an easy fight, 1.5 to 3 is fair, 0.75 to 1.5 is dangerous, and under 0.75
is a fight meant to be avoided, tricked, or fled. The bands are a judgement of the conversion
method and no rule of the game.

  <monster id>     A built-in monster, or a bundled one when you pass --file.
  --party <file>   A party file as the play tool takes it, such as
                   playtest/parties/standard-level-1.json. The server rolls each character from
                   its seed, so the same file always gives the same party.
  --file <file>    A built adventure, to find a bundled monster in: .build/<site>.json.
  --front <n>|all  How many characters the monsters can reach: 2 in a passage one cell wide (the
                   default), or all in an open room. The first characters of the file are the front.
  --url <server>   The bxapi server. Default: $BXAPI_URL, then bxapi_url in workspace.json.

The arithmetic uses average hit points and average damage, melee only, with no spells, ranks,
initiative, or morale. It prints the things that change a band without changing the arithmetic:
sleep, an attack that takes a character out on one failed roll, and immunity to ordinary weapons.
Use it to compare a creature before and after you restate it, then play the fight twice.
`;

const { options, args } = cli(USAGE, { party: 'value', file: 'value', front: 'value', url: 'value' });
const [monsterId, countArg = '1'] = args;
if (!monsterId) fail('give a monster id, such as ghoul. Run with --help for the usage.');
const count = Number(countArg);
if (!Number.isInteger(count) || count < 1) fail(`the count must be a whole number from 1, and "${countArg}" is not.`);
if (!options.party) fail('give the party with --party <file>, such as --party playtest/parties/standard-level-1.json.');
if (!existsSync(options.party)) fail(`the party file ${options.party} doesn't exist.`);

const read = (path, hint) => {
  if (!existsSync(path)) fail(`${path} is missing. ${hint}`);
  return JSON.parse(readFileSync(path, 'utf8'));
};
const base = read(at('tools', 'base-monsters.json'), 'Run `node tools/catalogs.mjs` first.').templates;
const equipment = read(at('tools', 'base-equipment.json'), 'Run `node tools/catalogs.mjs` first.').templates;
const bundled = options.file ? read(options.file, 'Build it first with `node tools/build.mjs`.').payload.monsters : [];
const monster = bundled.find((m) => m.id === monsterId) ?? base[monsterId];
if (!monster) {
  fail(`no monster has the id ${monsterId}${options.file ? ` in ${options.file} or` : ''} in tools/base-monsters.json. A bundled monster needs --file <adventure.json>. Search ref/catalogs/monsters.json for a built-in id.`);
}

// The average of dice notation such as 2d6, 1d8+1, or 1d6x5. A plain number is itself.
function average(notation) {
  const text = String(notation ?? '').replace(/\s/g, '').replace(/\u00d7/g, 'x');
  const match = /^(\d*)d(\d+)(?:([+\-x])(\d+))?$/.exec(text);
  if (!match) return Number.isFinite(Number(text)) && text !== '' ? Number(text) : null;
  const dice = (Number(match[1] || 1) * (Number(match[2]) + 1)) / 2;
  const n = Number(match[4] ?? 0);
  return match[3] === 'x' ? dice * n : match[3] === '-' ? dice - n : dice + n;
}
// The chance that an attacker with this THAC0 hits this descending armour class.
const chance = (thac0, ac) => (21 - Math.min(20, Math.max(2, thac0 - ac))) / 20;

// The party, rolled by the server from the file's seeds.
const api = server(serverUrl(options));
const entries = JSON.parse(readFileSync(options.party, 'utf8'));
const party = [];
for (const entry of entries) {
  const { status, body } = await api.request('POST', '/v1/generate/character', {
    name: entry.name,
    class_id: entry.class_id ?? entry.class,
    alignment: entry.alignment ?? 'neutral',
    purchases: (entry.purchases ?? []).map((item) => (typeof item === 'string' ? { item_id: item } : item)),
    equip_item_ids: entry.equip ?? entry.equip_item_ids ?? [],
    starting_spell_ids: entry.spells ?? entry.starting_spell_ids ?? [],
    ...(entry.seed === undefined ? {} : { seed: entry.seed }),
  });
  if (status !== 200) fail(`the server would not roll ${entry.name} from ${options.party}: ${body?.detail ?? status}`);
  const weaponId = (entry.equip ?? []).find((id) => equipment[id]?.item_type === 'weapon' && equipment[id].qualities?.includes('melee'));
  party.push({
    name: entry.name,
    hp: body.character.max_hp,
    ac: body.derived.armour_class,
    thac0: body.derived.thac0,
    melee: body.derived.melee_modifier ?? 0,
    weapon: weaponId ?? null,
    damage: weaponId ? average(equipment[weaponId].damage) : null,
    spells: entry.spells ?? [],
    level: body.character.level,
  });
}
if (party.length === 0) fail(`${options.party} lists no character.`);

const front = options.front === 'all' ? party.length : Number(options.front ?? 2);
if (!Number.isInteger(front) || front < 1) fail('--front takes a whole number from 1, or the word all.');
const reached = party.slice(0, Math.min(front, party.length));

// The monsters.
const hd = monster.hit_dice;
const each = hd.fixed_hp ?? hd.average_hp ?? Math.max(1, (hd.count * (hd.die + 1)) / 2 + hd.modifier);
const monsterHp = each * count;
const routine = (monster.attacks ?? []).find((r) => r.use === 'primary') ?? monster.attacks?.[0] ?? { attacks: [] };
const frontAc = reached.reduce((sum, c) => sum + c.ac, 0) / reached.length;
const unknown = [];
let monsterDamage = 0;
for (const a of routine.attacks) {
  const dealt = a.fixed_damage ?? average(a.damage);
  if (dealt === null) {
    unknown.push(a.name);
    continue;
  }
  monsterDamage += count * (a.count ?? 1) * chance(monster.thac0, frontAc) * dealt;
}

let partyDamage = 0;
const lines = [];
for (const c of party) {
  if (c.damage === null) {
    lines.push(`  ${c.name}: ${c.hp} hp, AC ${c.ac}, no melee weapon in hand`);
    continue;
  }
  const hit = monster.ac === null || monster.ac === undefined ? 1 : chance(c.thac0 - c.melee, monster.ac);
  const dealt = Math.max(1, c.damage + c.melee);
  partyDamage += hit * dealt;
  lines.push(`  ${c.name}: ${c.hp} hp, AC ${c.ac}, ${c.weapon} hits ${Math.round(hit * 100)}% for ${dealt.toFixed(1)}`);
}

const fixed = (n) => (Number.isFinite(n) ? n.toFixed(1) : 'never');
const partyRounds = partyDamage > 0 ? monsterHp / partyDamage : Infinity;
const reachedHp = reached.reduce((sum, c) => sum + c.hp, 0);
const monsterRounds = monsterDamage > 0 ? reachedHp / monsterDamage : Infinity;
const margin = monsterRounds / partyRounds;
const band = !Number.isFinite(margin) ? (monsterDamage > 0 ? 'the party can do no damage' : 'the monsters do no damage the arithmetic can count') : margin >= 3 ? 'easy' : margin >= 1.5 ? 'fair' : margin >= 0.75 ? 'dangerous' : 'to be avoided, tricked, or fled';

console.log(`${count} ${monster.display_name || monster.name} (${monsterId}): HD ${hd.count}${hd.die === 8 ? '' : `d${hd.die}`}${hd.modifier ? (hd.modifier > 0 ? `+${hd.modifier}` : hd.modifier) : ''}, AC ${monster.ac}, THAC0 ${monster.thac0}, ${each} hit points each, ${routine.attacks.map((a) => `${a.count ?? 1} ${a.name} ${a.damage ?? a.fixed_damage ?? '?'}`).join(', ') || 'no attack'}`);
console.log(`Party from ${options.party}, engine ${(await api.meta()).engine_version}:`);
for (const text of lines) console.log(text);
console.log(`The party deals ${fixed(partyDamage)} a round and needs ${fixed(partyRounds)} rounds for ${monsterHp} hit points.`);
console.log(`The monsters deal ${fixed(monsterDamage)} a round to the front ${reached.length} (${reached.map((c) => c.name).join(', ')}, ${reachedHp} hit points, average AC ${frontAc.toFixed(1)}) and need ${fixed(monsterRounds)} rounds.`);
console.log(`Margin ${Number.isFinite(margin) ? margin.toFixed(2) : 'not a number'}: ${band}.`);

// What changes a band without changing the arithmetic.
const notes = [];
const level = party.reduce((sum, c) => sum + c.level, 0) / party.length;
notes.push(`Hit dice ${hd.count} against an average party level of ${level.toFixed(1)}: a monster whose hit dice equal the party's level is a match for one character.`);
const immune = monster.defenses?.condition_immunities ?? [];
if (party.some((c) => c.spells.includes('sleep'))) {
  notes.push(hd.count <= 4 && !immune.includes('asleep') ? 'Sleep: the party has it, and it ends this fight in one casting unless the save or the numbers go against it.' : `Sleep: the party has it, and it does nothing here (${hd.count > 4 ? 'more than 4 hit dice' : 'the creature is immune'}).`);
}
const takeOut = (monster.abilities ?? []).filter((a) => !a.manual && ['paralysis', 'poison', 'petrification', 'energy_drain'].includes(a.tag)).map((a) => a.tag);
if (takeOut.length) notes.push(`Take-out attack (${takeOut.join(', ')}): one failed roll removes a character. Count the creature as ${hd.count * 2} hit dice.`);
const only = monster.defenses?.harmed_only_by ?? [];
if (only.length) notes.push(`Harmed only by ${only.join(' or ')}: a party with no such weapon can't win, whatever the margin says.`);
if (unknown.length) notes.push(`Not counted: ${unknown.join(', ')}, whose damage is not plain dice.`);
const other = (monster.attacks ?? []).filter((r) => r !== routine);
if (other.length) notes.push(`Not counted: ${other.length} other attack routine${other.length === 1 ? '' : 's'}, such as a breath weapon.`);
for (const note of notes) console.log(`  note: ${note}`);
