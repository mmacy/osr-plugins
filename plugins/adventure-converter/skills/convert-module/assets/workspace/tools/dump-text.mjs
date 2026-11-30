#!/usr/bin/env node
// Print everything in an adventure document that someone reads, sorted by who reads it, for review.
import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { doorWords } from './lib.mjs';
import { measure, monsterUses } from './lint.mjs';
import { feedSentence, strings } from './text.mjs';
import { ROOT, at, cli, fail, shown } from './workspace.mjs';

const USAGE = `
Usage: node tools/dump-text.mjs <file> [players|referee] [--site <name>] [--prefix <id prefix>]

Prints every string of an adventure document, one to a line, each after a label in brackets that
says where it is: the part, then the dungeon/level/area or the trigger, quest, monster, or item id,
then the field. A line break inside a string is printed as \\n, so one string is always one line and
a search finds all of it.

  players         Only what players can read: names, descriptions, journal lines, quest text, gate
                  messages. Each area name is also printed inside the sentence an app's feed puts
                  it in.
  referee         Only what the referee reads, with the facts behind it: guidance, notes, each
                  encounter, cache, door, trap, wandering table, bundled monster (and how it differs
                  from the built-in monster it copies), trigger, and quest.
  --site <name>   Only the part with that name, in a document built from several parts.
  --prefix <id>   Only dungeons, triggers, quests, monsters, and items whose id starts with this.

With neither word, it prints both halves. The split follows what the format gives players. One app
may show less: see "who reads what" in the adventure-format skill. Nothing is written to disk, and
no server is needed.
`;

const { options, args } = cli(USAGE, { site: 'value', prefix: 'value' });
const [file, only] = args;
if (!file) fail(`give the adventure file, such as .build/example.json. Run with --help for the usage.`);
if (only && !['players', 'referee'].includes(only)) fail(`the second argument is players or referee, not "${only}".`);
if (!existsSync(file)) fail(`${file} doesn't exist. Build it first with \`node tools/build.mjs\` or \`node tools/build.mjs --site <name>\`.`);
const doc = JSON.parse(readFileSync(file, 'utf8')).payload;

// The build's record says which part owns what, and which built-in monster each copy came from.
const recordFile = at('.build', `${basename(file, '.json')}.manifest.json`);
const savedRecord = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) : null;
const record = savedRecord && resolve(ROOT, savedRecord.document) === resolve(file) ? savedRecord : null;
const partOf = { dungeon: new Map(), trigger: new Map(), quest: new Map(), monster: new Map(), item: new Map() };
for (const part of record?.parts ?? []) {
  for (const id of part.dungeons) partOf.dungeon.set(id, part.name);
  for (const id of part.triggers) partOf.trigger.set(id, part.name);
  for (const id of part.quests) partOf.quest.set(id, part.name);
  for (const id of part.monsters) partOf.monster.set(id, part.name);
  for (const id of part.items) partOf.item.set(id, part.name);
}
if (options.site && !record) {
  fail(`--site needs the build's record ${shown(recordFile)}, which says what each part owns. Rebuild the document with tools/build.mjs, or use --prefix.`);
}
if (options.site && !record.parts.some((part) => part.name === options.site)) {
  fail(`the document has no part named ${options.site}. Its parts are: ${record.parts.map((part) => part.name).join(', ')}.`);
}
const general = record?.parts.some((part) => part.name === 'campaign') ? 'campaign' : '';
const keep = (type, id) => {
  if (options.site && (partOf[type].get(id) ?? general) !== options.site) return false;
  if (options.prefix && !String(id).startsWith(options.prefix)) return false;
  return true;
};
const keepGeneral = () => !options.prefix && (!options.site || options.site === general);
const tag = (type, id) => {
  const part = type ? partOf[type].get(id) : general;
  return part ? `${part}: ` : '';
};
// A run of line breaks prints as one \\n for each break, so a blank line between paragraphs is \\n\\n.
const oneLine = (text) => String(text).replace(/(?:\r?\n)+/g, (run) => ` ${'\\n'.repeat(run.split('\n').length - 1)} `);
const line = (label, text) => `[${label}] ${oneLine(text)}`;

function keepString(entry) {
  const c = entry.ctx;
  if (c.trigger) return keep('trigger', c.trigger);
  if (c.quest) return keep('quest', c.quest);
  if (c.dungeon) return keep('dungeon', c.dungeon);
  if (c.monster) return keep('monster', c.monster);
  if (c.item) return keep('item', c.item);
  return keepGeneral();
}
function tagString(entry) {
  const c = entry.ctx;
  if (c.trigger) return tag('trigger', c.trigger);
  if (c.quest) return tag('quest', c.quest);
  if (c.dungeon) return tag('dungeon', c.dungeon);
  if (c.monster) return tag('monster', c.monster);
  if (c.item) return tag('item', c.item);
  return tag();
}

const all = strings(doc).filter(keepString);

// The word count of a string against the house style's limit for its element. Guidance, notes, and
// trigger text always show their count. Other strings show it only when they are over the limit.
function sizeOf(entry, always = false) {
  const size = measure(entry, doc);
  if (!size || (!always && size.count <= size.limit)) return '';
  const what = size.element === 'referee notes, each paragraph' ? `longest paragraph ${size.count} words` : `${size.count} words`;
  return `, ${what}${size.count > size.limit ? `, OVER THE LIMIT OF ${size.limit}` : ''}`;
}

// ---------------------------------------------------------------------------------------------
// The players' half.

function playersHalf() {
  const out = [];
  for (const entry of all.filter((e) => e.who === 'players')) {
    // A hook is public in the format, and bxvtt 0.9.0 shows it to the referee only.
    const where = entry.path === '.hooks[]' ? ' (public in the format; bxvtt shows it to the referee only)' : '';
    out.push(line(`${tagString(entry)}${entry.label}${where}${sizeOf(entry)}`, entry.text));
    if (entry.path.endsWith('.areas[].name')) {
      out.push(line(`${tagString(entry)}${entry.label}, in the feed's sentence`, feedSentence(entry.text)));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// The referee's half.

const count = (m) => m.count_fixed ?? m.count_dice;
const patternWords = (p) => {
  if (!p) return 'nothing';
  switch (p.pattern_type) {
    case 'area_entered':
      return `the party enters ${p.dungeon_id}/${p.level_number}/${p.area_id}`;
    case 'level_entered':
      return `the party arrives on ${p.dungeon_id} level ${p.level_number}`;
    case 'dungeon_entered':
      return `the party arrives at ${p.dungeon_id}`;
    case 'town_entered':
      return 'the party enters town';
    case 'monster_defeated':
      return `a ${p.template_id} is defeated`;
    case 'item_acquired':
      return `the party acquires ${p.item_id}`;
    case 'flag_set':
      return `the flag ${p.key} is set${p.value === null || p.value === undefined ? ' to anything' : ` to ${p.value}`}`;
    default:
      return JSON.stringify(p);
  }
};
const conditionWords = (c) =>
  c.condition_type === 'flag_equals'
    ? `the flag ${c.key} ${c.negate ? 'is not' : 'is'} ${c.value}`
    : c.condition_type === 'flag_at_least'
      ? `the count ${c.key} is ${c.negate ? 'below' : 'at least'} ${c.value}`
    : c.condition_type === 'has_item'
      ? `the party carries ${c.item_id}${c.consumes ? ' (and it is used up)' : ''}`
      : JSON.stringify(c);
const coinWords = (coins) => Object.entries(coins).filter(([, n]) => n).map(([metal, n]) => `${n} ${metal}`).join(', ') || 'no coins';
function consequenceWords(c) {
  switch (c.command_type) {
    case 'set_flag':
      return `set the flag ${c.key} to ${c.value}`;
    case 'spawn_monsters':
      return `spawn ${c.count_fixed ?? c.count_dice} ${c.template_id} at ${c.distance_feet} feet`;
    case 'spawn_npc_party':
      return `spawn ${c.count_fixed ?? c.count_dice ?? 'a'} ${c.party_kind} NPC party at ${c.distance_feet} feet`;
    case 'grant_item':
      return `give ${c.quantity ?? 1} ${c.item_id} to ${c.character_id}`;
    case 'remove_item':
      return `take ${c.quantity ?? 1} ${c.item_id} from ${c.character_id}`;
    case 'grant_coins':
      return `give ${coinWords(c.coins)} to ${c.character_id}`;
    case 'remove_coins':
      return `take ${coinWords(c.coins)} from ${c.character_id}`;
    case 'award_xp':
      return `award ${c.amount} XP to ${c.character_id}`;
    case 'set_door_state': {
      const state = ['open', 'wedged', 'discovered', 'unlocked'].filter((k) => c[k] !== null && c[k] !== undefined).map((k) => `${k} ${c[k]}`);
      return `change the door on the ${c.direction} side of (${c.x},${c.y}) in ${c.dungeon_id} level ${c.level_number}: ${state.join(', ')}`;
    }
    case 'place_party':
      return c.location?.kind === 'town' ? 'place the party in town' : `place the party at (${c.location?.position}) in ${c.location?.dungeon_id} level ${c.location?.level_number}, facing ${c.location?.facing}`;
    case 'advance_time':
      return `advance time by ${c.n} ${c.unit}${c.n === 1 ? '' : 's'}`;
    case 'end_encounter':
      return `end the encounter (${c.outcome}, the area ${c.resolve_area ? 'resolved' : 'not resolved'})`;
    default: {
      const { command_type, source, ...rest } = c;
      return `${command_type} ${JSON.stringify(rest)}`;
    }
  }
}

const basesFile = at('tools', 'base-monsters.json');
const baseTemplates = existsSync(basesFile) ? JSON.parse(readFileSync(basesFile, 'utf8')).templates : null;
function diff(copy, original, path = '', out = []) {
  if (JSON.stringify(copy) === JSON.stringify(original)) return out;
  const both = [copy, original].every((v) => v && typeof v === 'object' && !Array.isArray(v));
  if (both) for (const k of new Set([...Object.keys(copy), ...Object.keys(original)])) diff(copy[k], original[k], `${path}.${k}`, out);
  else out.push(`${path.slice(1)}: ${JSON.stringify(original)} -> ${JSON.stringify(copy)}`);
  return out;
}

function refereeHalf() {
  const out = [];
  const notes = new Map();
  for (const entry of all.filter((e) => e.who === 'referee')) notes.set(entry.label, entry);
  // Guidance and notes have length limits in the house style, so their labels carry a word count.
  const lengthOf = (entry) => sizeOf(entry, true);
  const text = (label, owner) => (notes.has(label) ? [line(`${owner}${label}${lengthOf(notes.get(label))}`, notes.get(label).text)] : []);

  // How many of each template the keyed encounters hold, for the triggers that watch a defeat.
  const keyed = {};
  for (const d of doc.dungeons) for (const l of d.levels) for (const a of l.areas) for (const m of a.encounter?.monsters ?? []) keyed[m.template_id] = [...(keyed[m.template_id] ?? []), count(m)];
  const watched = (p) => (p?.pattern_type === 'monster_defeated' ? ` [keyed: ${keyed[p.template_id]?.join(' + ') ?? 'none, so a trigger or the referee brings it in'}]` : '');

  for (const dungeon of doc.dungeons.filter((d) => keep('dungeon', d.id))) {
    const owner = tag('dungeon', dungeon.id);
    for (const level of dungeon.levels) {
      const where = `${dungeon.id}/${level.number}`;
      out.push(...text(`${where} guidance`, owner));
      const w = level.wandering;
      out.push(line(`${owner}${where} wandering`, `${w.chance_in_six} in 6 every ${w.interval_turns} turns, ${w.table ? `table ${w.table.id} "${w.table.label}"` : 'no table'}`));
      if (w.table) {
        const rows = new Map();
        for (const row of w.table.rows) {
          const what = row.entry.kind === 'monster' ? row.entry.monster_ids.join('/') : `${row.entry.party_kind} NPC party`;
          const k = `${row.count_fixed ?? row.count_dice} ${what} "${row.name}"`;
          rows.set(k, [...(rows.get(k) ?? []), row.roll]);
        }
        for (const [what, rolls] of rows) out.push(line(`${owner}${where} wandering roll ${rolls[0]}${rolls.length > 1 ? ` to ${rolls.at(-1)}` : ''}`, what));
      }
      const featureLines = (label, f, areaCells) => {
        const lines = [];
        lines.push(...text(`${label} referee notes`, owner));
        if (f.kind === 'treasure_cache') {
          const holds = [
            ...Object.entries(f.coins).filter(([, n]) => n).map(([metal, n]) => `${n} ${metal}`),
            ...f.valuables.map((v) => `${v.kind} "${v.name}" ${v.value_gp} gp`),
            ...f.item_ids,
            ...f.magic_item_ids,
            // osrlib 2.18.0: a magic item written in full, with a scroll's spells chosen by the author.
            ...(f.magic_items ?? []).map((m) => (m.spell_ids?.length ? `${m.template_id} (${m.spell_ids.join(', ')})` : m.template_id)),
          ];
          const shown = f.cell ? `on the cell (${f.cell}): the game shows it once light reaches that cell, and bxvtt then lists it anywhere in its area` : `no cell: listed for the players once the party is in the area${areaCells ? ` (${areaCells} cell${areaCells === 1 ? '' : 's'})` : ''}`;
          // osrlib 2.18.0: a hidden cache is left out of the players' view until it is found.
          const hiddenWords = f.cell
            ? `hidden, on the cell (${f.cell}): not in the players' view until a search for secret doors on that cell finds it, or a set_hidden_state consequence reveals it`
            : `hidden, with no cell: not in the players' view until a search for secret doors on a cell of its area finds it, or a set_hidden_state consequence reveals it`;
          const seen = f.hidden ? hiddenWords : shown;
          const guard = f.guarded === false ? ' Not guarded by the area\'s monsters.' : '';
          lines.push(line(`${owner}${label} holds`, `${holds.join(', ') || 'nothing'}. ${seen}.${guard}`.replace(/\.\.$/, '.')));
        } else if (f.cell) {
          lines.push(line(`${owner}${label} cell`, `(${f.cell}): the game shows it once light reaches that cell, and bxvtt then lists it anywhere in its area`));
        }
        if (f.trap) lines.push(line(`${owner}${label} trap`, JSON.stringify(f.trap)));
        lines.push(...text(`${label} trap, manual effect`, owner));
        return lines;
      };
      for (const area of level.areas) {
        const here = `${where}/${area.id}`;
        out.push(line(`${owner}${here}`, `"${area.name}", ${area.cells.length} cell${area.cells.length === 1 ? '' : 's'}`));
        if (area.encounter) {
          const e = area.encounter;
          out.push(line(`${owner}${here} encounter`, `${e.monsters.map((m) => `${count(m)} ${m.template_id}`).join(', ')}. Stance ${e.stance ?? 'rolled'}${e.stance_fixed ? ' (fixed: a parley changes nothing)' : ''}, aware ${e.aware}${e.party_aware ? ', the party can\'t be surprised' : ''}${e.requires ? `, present only while ${conditionWords(e.requires)}` : ''}, hoard ${e.hoard}`));
        }
        if (area.trap) out.push(line(`${owner}${here} room trap`, JSON.stringify(area.trap)));
        out.push(...text(`${here} room trap, manual effect`, owner));
        if (area.treasure) out.push(line(`${owner}${here} ROLLED TREASURE`, JSON.stringify(area.treasure)));
        for (const f of area.features) out.push(...featureLines(`${here} feature ${f.id}`, f, area.cells.length));
      }
      for (const f of level.features) out.push(...featureLines(`${where}/level feature ${f.id}`, f, 0));
      for (const [edge, value] of Object.entries(level.edges)) {
        if (!value.door) continue;
        const gateOf = value.door.requires ? `, needs ${conditionWords(value.door.requires.condition)}` : '';
        out.push(line(`${owner}${where} door ${edge}`, `${doorWords(value.door)}${gateOf}`));
      }
      for (const t of level.transitions) {
        out.push(line(`${owner}${where} transition (${t.position})`, `${t.kind}${t.side ? ` ${t.side}` : ''} to ${t.to_dungeon_id} level ${t.to_level_number} (${t.to_position})${t.requires ? `, needs ${conditionWords(t.requires.condition)}` : ''}`));
      }
    }
  }

  for (const m of doc.monsters.filter((x) => keep('monster', x.id))) {
    const owner = tag('monster', m.id);
    const hd = m.hit_dice;
    out.push(
      line(
        `${owner}monster ${m.id}`,
        `"${m.name}", shown to players as "${m.display_name}" (family ${m.family_id}). HD ${hd.count}d${hd.die}${hd.modifier ? (hd.modifier > 0 ? `+${hd.modifier}` : hd.modifier) : ''}, ${hd.fixed_hp === null || hd.fixed_hp === undefined ? 'hit points rolled' : `hit points fixed at ${hd.fixed_hp}`}, AC ${m.ac}, morale ${m.morale}, treasure [${m.treasure.letters}], movement ${m.movement.map((mode) => `${mode.rate_feet}${mode.descriptor ? ` ${mode.descriptor}` : ''}`).join(' / ')}`,
      ),
    );
    const most = Math.max(1, hd.count * hd.die + hd.modifier);
    const carriedTypes = m.treasure.letters.filter((letter) => letter >= 'P' && letter <= 'V');
    if (typeof hd.fixed_hp === 'number' && (hd.fixed_hp < Math.max(1, hd.count + hd.modifier) || hd.fixed_hp > most)) {
      out.push(line(`${owner}monster ${m.id} FIXED HIT POINTS`, `${hd.fixed_hp} is outside what its hit dice roll, ${Math.max(1, hd.count + hd.modifier)} to ${most}`));
    }
    if (carriedTypes.length) out.push(line(`${owner}monster ${m.id} carried treasure`, `types ${carriedTypes.join(', ')} are rolled for each one that appears`));
    out.push(...text(`monster ${m.id} intro`, owner));
    const baseId = record?.monster_bases?.[m.id];
    const base = baseId ? baseTemplates?.[baseId] : null;
    if (base) {
      const changes = diff(m, base).filter((change) => !/^(id|page|overrides_applied)\b/.test(change));
      out.push(line(`${owner}monster ${m.id} differs from ${baseId}`, changes.map((change) => change.slice(0, 240)).join('; ') || 'in nothing but its id'));
    } else {
      out.push(line(`${owner}monster ${m.id} base`, baseId ? `copied from ${baseId}. Run tools/catalogs.mjs to see how it differs.` : 'the build has no record of a base: it was written in full, or the document was not built here'));
    }
  }

  // Built-in monsters the adventure names directly. Each carries whatever treasure its template
  // has, so its carried types (P to V) are rolled for every one that appears.
  for (const [id, places] of monsterUses(doc)) {
    if (doc.monsters.some((m) => m.id === id)) continue;
    const kept = places.filter((place) => keep(place.owner.type, place.owner.id));
    if (kept.length === 0) continue;
    const template = baseTemplates?.[id];
    const letters = template?.treasure.letters ?? [];
    const carried = letters.filter((letter) => letter >= 'P' && letter <= 'V');
    out.push(
      line(
        `built-in monster ${id}, used directly`,
        `${template ? `treasure [${letters}]${carried.length ? `, carried types ${carried.join(', ')} are rolled for each one` : ', no carried treasure'}` : 'run tools/catalogs.mjs to see its treasure'}. ${kept.map((place) => place.where).join('; ')}`,
      ),
    );
  }

  for (const t of doc.triggers.filter((x) => keep('trigger', x.id))) {
    const owner = tag('trigger', t.id);
    const conditions = t.conditions.length ? `, if ${t.conditions.map(conditionWords).join(' and ')}` : '';
    out.push(line(`${owner}trigger ${t.id} when`, `${t.repeatable ? 'Every time' : 'ONCE, when'} ${patternWords(t.when)}${watched(t.when)}${conditions}`));
    out.push(line(`${owner}trigger ${t.id} then`, t.consequences.length ? t.consequences.map(consequenceWords).join('; ') : 'no consequence: it only shows its text'));
    out.push(...text(`trigger ${t.id} fired`, owner));
    if (t.narrative?.journal) out.push(line(`${owner}trigger ${t.id} journal (players read this)`, t.narrative.journal));
  }

  for (const q of doc.quests.filter((x) => keep('quest', x.id))) {
    const owner = tag('quest', q.id);
    const clause = (c) => (c ? `${patternWords(c.pattern)}${watched(c.pattern)}${c.conditions?.length ? `, if ${c.conditions.map(conditionWords).join(' and ')}` : ''}` : 'by the referee only');
    // osrlib 2.18.0: a quest with no activation is active from the start of the game. No event
    // announces it, so an app prints no "New quest" line and shows the offer only in its quest list.
    const starts = q.activation ? `Starts when ${clause(q.activation)}` : 'Active from the start of the game, with no activation event, so no "New quest" line is printed and the offer shows only in the quest list';
    out.push(line(`${owner}quest ${q.id}`, `"${q.name}". ${starts}. Completes on ${q.completion ?? 'all'} of ${q.objectives.length} objectives${q.concludes_adventure ? ', and ends the adventure' : ''}. Rewards: ${(q.rewards ?? []).map(consequenceWords).join('; ') || 'none'}`));
    for (const o of q.objectives) {
      out.push(line(`${owner}quest ${q.id} objective ${o.id}`, `"${o.name}"${o.hidden ? ` (hidden until ${clause(o.reveal_when)})` : ''}. Completes when ${clause(o.when)}`));
    }
  }

  const lost = all.filter((e) => e.who === 'nowhere');
  if (lost.length) {
    out.push('', '--- Text in a narrative part that no event carries. Nobody reads it. Move it. ---');
    for (const entry of lost) out.push(line(`${tagString(entry)}${entry.label}`, entry.text));
  }
  return out;
}

const unclassified = all.filter((e) => e.who === 'unclassified');
if (only !== 'referee') console.log(['===== WHAT PLAYERS CAN READ =====', ...playersHalf()].join('\n'));
if (only !== 'players') console.log([only ? '' : '\n', '===== WHAT ONLY THE REFEREE READS =====', ...refereeHalf()].join('\n').trimStart());
if (unclassified.length) {
  console.log('\n===== STRINGS THIS TOOL CAN\'T PLACE =====');
  console.log('The document has prose under a field that tools/text.mjs doesn\'t list, so nobody has decided who reads it. Find out, and add the field to text.mjs.');
  for (const entry of unclassified) console.log(line(entry.path, entry.text));
}
