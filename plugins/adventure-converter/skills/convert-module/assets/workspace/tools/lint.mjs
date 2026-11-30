// The build's lint: checks for the mistakes that cost an earlier conversion a round of rework and
// that the server's validation can't see. tools/README.md lists each rule with its reason.
//
// A finding names the rule, the source file, and an id. To accept one finding, add
// { rule, id, reason } to the `allow` export of that source file. To switch a rule off for the
// whole run, add { rule, reason } to LINT_OFF in src/<slug>/index.mjs.
import { carvedCells, edgeKey, step } from './lib.mjs';
import { derive, saveBand } from './rules.mjs';
import { feedSentence, strings } from './text.mjs';
import { existsSync, readFileSync } from 'node:fs';

// Local change (osrlib 2.18.0): a rule that guards against an engine behaviour runs only while the
// probe for it says the behaviour is there. ref/probes.txt is written by tools/probe.mjs, and a line
// that starts with "changed" names a probe whose statement no longer holds on this run's server.
const probesFile = new URL('../ref/probes.txt', import.meta.url);
const changedProbes = new Set(
  existsSync(probesFile)
    ? readFileSync(probesFile, 'utf8')
        .split('\n')
        .filter((line) => line.startsWith('changed'))
        .map((line) => line.split(/\s+/)[1])
    : [],
);

// "referee": "none" in workspace.json: one person plays the party and nobody opens the referee's
// panel (init-workspace.mjs --no-referee). The rules no-referee and no-referee-text then apply.
const workspaceFile = new URL('../workspace.json', import.meta.url);
export const NO_REFEREE = existsSync(workspaceFile) && JSON.parse(readFileSync(workspaceFile, 'utf8')).referee === 'none';
// The example site is the model of an adventure with a referee, and it builds alone in every
// workspace, so the no-referee rules leave it alone.
const MODEL_PARTS = new Set(['example']);

// level 'error' fails the build. level 'warn' is printed and doesn't fail it.
export const RULES = {
  'flag-underscore': ['error', 'A flag value contains an underscore. One app prints it as a space, and the referee then types a value that matches nothing. Use a hyphen.'],
  'flag-unknown': ['error', 'A trigger, quest, or gate sets or tests a flag key or value that no module exports.'],
  'flag-unused-partial': ['warn', 'In a build of one part alone: this part exports a flag value that nothing in it sets or tests. Another part may, so the full build decides.'],
  'flag-unused': ['error', 'A module exports a flag value that nothing in the adventure sets or tests, or one it says the game sets that no trigger sets.'],
  'area-name-number': ['error', 'An area name starts with a key number or letter. Put it after the name, in brackets.'],
  'stuck-door': ['error', 'A stuck door on a level whose wandering chance is zero. Forcing a door makes noise, and noise causes a wandering check even at 0 in 6.'],
  'split-group': ['error', 'A keyed encounter lists one kind of monster on several lines, so the players meet it as several groups.'],
  'reopening-encounter': ['error', "A keyed encounter whose stance isn't attacks, in an area of more than one cell, on a server where the probe keyed-reopens reports \"changed\": there the encounter opens again on every step the party takes inside the area. At osrlib 2.18.0 it doesn't, the probe holds, and the rule is off."],
  'hidden-cache': ['error', "A cache the site marks hidden that isn't behind a secret door or a gate, so the players see it and empty it with one command."],
  'cache-cell': ['error', 'A treasure cache with a cell in an area of more than one cell. Give the cache a one-cell area of its own, or drop the cell.'],
  'journal-and-spawn': ['error', "A trigger has a journal line and a consequence that spawns monsters. The journal line is written at a different moment from the game's own lines about the monsters and reads wrongly."],
  'narrative-guidance': ['error', "A trigger, quest, or objective has text in narrative.guidance, which no event carries. Put referee text in a trigger's fired text, a feature's notes, or a level's guidance."],
  'offer-speaker': ['error', 'A quest has an offer and no speaker.'],
  machinery: ['error', 'Text that players read contains an id or a flag key.'],
  'referee-instruction': ['error', 'A referee instruction the site tagged with a command can\'t be carried out.'],
  'monster-numbers': ['warn', "A bundled monster's armour class, attack row, saves, or experience value doesn't match its hit dice by the server's tables. The game reads these as written."],
  'monster-inherits': ['warn', 'A restated monster keeps abilities, defences, categories, an alignment, a morale score, or movement from the built-in monster it copies, and the copy never says they are meant.'],
  'builtin-monster': ['warn', 'A keyed encounter, a wandering table, or a spawn names a built-in monster that carries treasure of its own (types P to V). The game rolls that treasure for each one, whatever the encounter says about a hoard.'],
  'text-you': ['warn', 'Text that players read says "you" or "your" outside a quest offer and outside quoted speech.'],
  'text-hedge': ['warn', 'Text that players read hedges. State what is seen.'],
  'text-machinery': ['warn', 'Text names the machinery: "flag" or "trigger" in players\' text, or "the engine", a quoted flag value, or an id in referee text.'],
  'text-fired-opening': ['warn', "A trigger's fired text doesn't open with its condition. A referee can read it before the trigger fires."],
  'text-length': ['warn', "A text is longer than the house style sheet's limit for its element, in words: 250 for a level's guidance, 80 for a paragraph of referee notes, 60 for an area description, and so on down the sheet's Words column."],
  'no-referee': ['error', 'The workspace says nobody runs the adventure as referee, and a flag value is set by the referee (setBy referee or either), the module exports an instruction to the referee, or a trigger is only a prompt (no consequence and no journal line). Nobody would ever act on it.'],
  'no-referee-text': ['warn', 'The workspace says nobody runs the adventure as referee, and the adventure has a hook, which bxvtt shows to the referee alone.'],
  'town-service-section': ['warn', "A town service line that bxvtt 0.9.0 files under the wrong part of town, so a service the game offers (the outfitter, the temple, or the buyer of treasure) has no section and the app hides it."],
  'text-area-name': ['warn', "An area name reads wrongly inside the sentence an app's feed puts it in."],
};

// The word lists of the text rules. The house style sheet of the adventure-text skill is the
// authority: when the sheet changes, change these to match it.
const STYLE = {
  you: /\byou(r|rs)?\b/i,
  hedge: /\b(seems?|appears?|looks like|what might be|as if)\b/i,
  playerMachinery: /\b(referee|flags?|triggers?|encounter|the game)\b/i,
  refereeMachinery: /\bthe (engine|checker|build|conversion team)\b/i,
  quotedValue: /\bto ['"\u2018\u201c][a-z0-9][a-z0-9-]*['"\u2019\u201d]/i,
  firedOpening: /^(When|While|Each time|Set the flag)\b/,
  // Length limits, in words, from the Words column of the sheet's "Length limits by element".
  limits: {
    'area name': 4,
    'area description': 60,
    'feature description': 30,
    'cache description': 20,
    'gate message': 30,
    'journal line': 45,
    'quest name': 5,
    'quest offer': 80,
    'objective name': 8,
    'objective progress': 25,
    'quest completion': 40,
    'monster display name': 3,
    'item or valuable name': 4,
    'referee notes, each paragraph': 80,
    'level guidance': 250,
    'trigger text': 90,
    prompt: 60,
  },
};

// Referee commands at bxapi 0.10.0, used when ref/catalogs/commands.json is missing.
const KNOWN_COMMANDS = [
  'grant_item', 'grant_coins', 'award_xp', 'set_flag', 'spawn_monsters', 'spawn_npc_party', 'set_door_state',
  'place_party', 'advance_time', 'identify_item', 'roll_dice', 'mark_trigger_fired', 'add_journal_entry', 'record_note',
  'activate_quest', 'reveal_objective', 'complete_objective', 'complete_quest', 'end_encounter', 'remove_item',
  'remove_coins', 'add_member', 'remove_member', 'set_carrying_treasure', 'set_trap_state', 'damage_member',
  'heal_member', 'set_member_condition', 'clear_member_condition', 'set_hidden_state', 'increment_flag', 'resolve_area',
];

const cellKey = ([x, y]) => `${x},${y}`;
// The number of words in a text.
export const words = (text) => String(text).trim().split(/\s+/).filter(Boolean).length;

// The element of the house style sheet that a string is, with its word count and its limit:
// { element, count, limit }, or null for a string the sheet sets no limit for. `entry` is one
// result of strings() in text.mjs.
export function measure(entry, payload) {
  const path = entry.path;
  const c = entry.ctx;
  let element = null;
  let count = words(entry.text);
  if (path.endsWith('.areas[].name')) {
    element = 'area name';
    // The count leaves out the key number or letter in brackets.
    count = words(entry.text.replace(/\s*\([^)]*\)\s*$/, ''));
  } else if (path.endsWith('.areas[].description')) element = 'area description';
  else if (path.endsWith('.features[].description')) {
    const level = payload.dungeons.find((d) => d.id === c.dungeon)?.levels.find((l) => l.number === c.level);
    const all = level ? [...level.features, ...level.areas.flatMap((a) => a.features)] : [];
    element = all.find((f) => f.id === c.feature)?.kind === 'treasure_cache' ? 'cache description' : 'feature description';
  } else if (entry.field === 'gate refusal' || entry.field === 'gate success') element = 'gate message';
  else if (path === '.triggers[].narrative.journal') element = 'journal line';
  else if (path === '.quests[].name') element = 'quest name';
  else if (path === '.quests[].narrative.offer' || path === '.quests[].objectives[].narrative.offer') element = 'quest offer';
  else if (path === '.quests[].objectives[].name') element = 'objective name';
  else if (path === '.quests[].objectives[].narrative.progress') element = 'objective progress';
  else if (path === '.quests[].narrative.completion') element = 'quest completion';
  else if (path === '.monsters[].display_name' || path === '.monsters[].display_name_plural') element = 'monster display name';
  else if (path === '.items[].name' || path.endsWith('.valuables[].name')) element = 'item or valuable name';
  else if (path.endsWith('.referee_notes')) {
    element = 'referee notes, each paragraph';
    count = Math.max(...entry.text.split(/\n\s*\n/).map(words));
  } else if (path.endsWith('.guidance') && c.dungeon && !c.trigger && !c.quest) element = 'level guidance';
  else if (path === '.triggers[].narrative.fired') {
    const t = payload.triggers.find((x) => x.id === c.trigger);
    element = t && t.consequences.length === 0 && !t.narrative?.journal ? 'prompt' : 'trigger text';
  }
  return element ? { element, count, limit: STYLE.limits[element] } : null;
}

// Every use of a flag in the payload: { key, value, how, where, owner }. `how` is 'set' (a
// set_flag consequence), 'test' (a flag_equals condition), or 'answer' (a flag_set pattern).
// `owner` is { type, id } of the trigger, quest, or dungeon that holds the use.
export function flagUses(payload) {
  const uses = [];
  function walk(node, where, owner) {
    if (!node || typeof node !== 'object') return;
    const kind = node.pattern_type ?? node.condition_type ?? node.command_type;
    if (kind === 'flag_set') uses.push({ key: node.key, value: node.value ?? null, how: 'answer', where, owner });
    if (kind === 'flag_equals') uses.push({ key: node.key, value: node.value, how: 'test', where, owner });
    if (kind === 'set_flag') uses.push({ key: node.key, value: node.value, how: 'set', where, owner });
    // Local change (osrlib 2.18.0): a count moves by increment_flag, which writes every count in
    // turn, and flag_at_least tests a range of counts. Both stand for any value of the key.
    if (kind === 'increment_flag') uses.push({ key: node.key, value: null, how: 'set', where, owner });
    if (kind === 'flag_at_least') uses.push({ key: node.key, value: null, how: 'test', where, owner });
    for (const child of Object.values(node)) walk(child, where, owner);
  }
  for (const t of payload.triggers ?? []) walk({ when: t.when, conditions: t.conditions, consequences: t.consequences }, `trigger ${t.id}`, { type: 'trigger', id: t.id });
  for (const q of payload.quests ?? []) {
    walk({ activation: q.activation, rewards: q.rewards }, `quest ${q.id}`, { type: 'quest', id: q.id });
    for (const o of q.objectives ?? []) walk({ when: o.when, reveal_when: o.reveal_when }, `quest ${q.id} objective ${o.id}`, { type: 'quest', id: q.id });
  }
  for (const d of payload.dungeons ?? []) {
    for (const l of d.levels) {
      const owner = { type: 'dungeon', id: d.id };
      for (const [edge, value] of Object.entries(l.edges)) walk(value.door?.requires, `door ${d.id}/${l.number}/${edge}`, owner);
      for (const t of l.transitions) walk(t.requires, `transition ${d.id}/${l.number}/${t.position}`, owner);
      for (const a of l.areas) walk(a.trap?.effect?.transition?.requires, `trap ${d.id}/${l.number}/${a.id}`, owner);
    }
  }
  return uses;
}

// Every place a payload names a monster template: Map of template id to [{ where, owner }].
export function monsterUses(payload) {
  const uses = new Map();
  const use = (id, where, owner) => {
    const places = uses.get(id) ?? [];
    if (!places.some((place) => place.where === where)) uses.set(id, [...places, { where, owner }]);
  };
  for (const d of payload.dungeons ?? []) {
    const owner = { type: 'dungeon', id: d.id };
    for (const l of d.levels) {
      for (const a of l.areas) for (const m of a.encounter?.monsters ?? []) use(m.template_id, `keyed in ${d.id}/${l.number}/${a.id}`, owner);
      for (const row of l.wandering.table?.rows ?? []) for (const id of row.entry.monster_ids ?? []) use(id, `wandering in ${d.id}/${l.number}`, owner);
    }
  }
  for (const t of payload.triggers ?? []) {
    for (const c of t.consequences) if (c.command_type === 'spawn_monsters') use(c.template_id, `spawned by ${t.id}`, { type: 'trigger', id: t.id });
  }
  return uses;
}

// The cells a party can reach from each dungeon's entrance without passing a secret door, a gated
// door, or a gated transition: "dungeon:level:x,y" strings.
function plainReach(payload) {
  const seen = new Set();
  const levelOf = (dungeonId, number) => payload.dungeons.find((d) => d.id === dungeonId)?.levels.find((l) => l.number === number);
  const queue = [];
  const visit = (dungeonId, number, cell) => {
    const id = `${dungeonId}:${number}:${cellKey(cell)}`;
    if (seen.has(id)) return;
    seen.add(id);
    queue.push([dungeonId, number, cell]);
  };
  for (const d of payload.dungeons) {
    const entry = d.levels.find((l) => l.entrance);
    if (entry) visit(d.id, entry.number, entry.entrance);
  }
  while (queue.length) {
    const [dungeonId, number, cell] = queue.shift();
    const level = levelOf(dungeonId, number);
    if (!level) continue;
    for (const direction of ['north', 'east', 'south', 'west']) {
      const other = step(cell, direction);
      if (other[0] < 0 || other[1] < 0 || other[0] >= level.width || other[1] >= level.height) continue;
      const edge = level.edges[edgeKey(cell, direction)];
      if (!edge || edge.kind === 'wall') continue;
      if (edge.kind === 'door' && (edge.door.kind === 'secret' || edge.door.requires)) continue;
      visit(dungeonId, number, other);
    }
    const area = level.areas.find((a) => a.cells.some((c) => cellKey(c) === cellKey(cell)));
    const ways = [
      ...level.transitions.filter((t) => cellKey(t.position) === cellKey(cell)),
      ...(area?.trap?.effect?.transition ? [area.trap.effect.transition] : []),
    ];
    for (const t of ways) if (!t.requires) visit(t.to_dungeon_id, t.to_level_number, t.to_position);
  }
  return seen;
}

// Lint a payload. `parts` are the loaded modules: { name, file, exports, flags, hidden,
// instructions }. `context` holds what the lint can look things up in:
//   declared   every flag entry any module exports: [{ module, key, value, setBy, ... }]
//   inDocument the names of the modules whose content is in this payload
//   bases      { copy id: base monster id }
//   catalog    { monsters: {id: template}, commands: [types], items: Set of ids, tables } where known
//   records    { copy id: { base, restated, inherits } }, from shared.mjs
// Returns findings: { level, rule, part, file, id, message }.
export function lint(payload, parts, context) {
  const findings = [];
  const fileOf = Object.fromEntries(parts.map((p) => [p.name, p.file]));
  const fallback = parts.find((p) => p.name === 'campaign')?.name ?? parts[0]?.name ?? 'shared';
  const add = (rule, part, id, message) =>
    findings.push({ level: RULES[rule][0], rule, part: part ?? fallback, file: fileOf[part ?? fallback] ?? '', id, message });

  // Who owns what, so a finding names the right source file.
  const owner = { dungeon: new Map(), trigger: new Map(), quest: new Map(), hook: new Map() };
  for (const part of parts) {
    for (const d of part.exports.dungeons ?? []) owner.dungeon.set(d.id, part.name);
    for (const t of part.exports.triggers ?? []) owner.trigger.set(t.id, part.name);
    for (const q of part.exports.quests ?? []) owner.quest.set(q.id, part.name);
    for (const h of part.exports.hooks ?? []) owner.hook.set(h, part.name);
  }
  // A monster or an item belongs to the site whose name starts its id, or to the only site there is.
  const siteParts = parts.filter((p) => p.kind === 'site');
  // The id is the site's name, or starts with it and an underscore. When one site's name starts
  // another's (mill and mill-cellar), the longer name wins.
  const startsId = (id, name) => String(id) === name.replace(/-/g, '_') || String(id).startsWith(`${name.replace(/-/g, '_')}_`);
  const byPrefix = (id) =>
    siteParts.filter((p) => startsId(id, p.name)).sort((a, b) => b.name.length - a.name.length)[0]?.name ?? (siteParts.length === 1 ? siteParts[0].name : undefined);
  const partOf = (ref) => owner[ref.type]?.get(ref.id);
  const partOfString = (entry) => {
    const c = entry.ctx;
    if (c.trigger) return owner.trigger.get(c.trigger);
    if (c.quest) return owner.quest.get(c.quest);
    if (c.dungeon) return owner.dungeon.get(c.dungeon);
    if (c.monster) return byPrefix(c.monster);
    if (c.item) return byPrefix(c.item);
    if (entry.path === '.hooks[]') return owner.hook.get(entry.text);
    return undefined;
  };

  // --- Flags -----------------------------------------------------------------------------------
  const uses = flagUses(payload);
  const declaredKeys = new Set(context.declared.map((e) => e.key));
  const declaredValues = new Set(context.declared.map((e) => `${e.key}=${e.value}`));
  const reported = new Set();
  const once = (rule, part, id, message) => {
    if (reported.has(`${rule}|${part}|${id}`)) return;
    reported.add(`${rule}|${part}|${id}`);
    add(rule, part, id, message);
  };
  for (const use of uses) {
    const part = partOf(use.owner);
    if (typeof use.value === 'string' && use.value.includes('_')) {
      once('flag-underscore', part, `${use.key}=${use.value}`, `${use.where} uses the value ${use.value}. Use a hyphen in place of the underscore.`);
    }
    if (!declaredKeys.has(use.key)) {
      once('flag-unknown', part, use.key, `${use.where} uses the flag ${use.key}, and no module exports it. Declare it with flag() and add it to the module's flags export.`);
    } else if (use.value !== null && !declaredValues.has(`${use.key}=${String(use.value)}`)) {
      once('flag-unknown', part, `${use.key}=${use.value}`, `${use.where} uses the value ${use.value} of the flag ${use.key}, and no module exports that value.`);
    }
  }
  for (const entry of context.declared) {
    if (typeof entry.value === 'string' && entry.value.includes('_')) {
      once('flag-underscore', entry.module, `${entry.key}=${entry.value}`, `The module exports the value ${entry.value}. Use a hyphen in place of the underscore.`);
    }
    if (!context.inDocument.includes(entry.module)) continue;
    // A count's values are exported as text ('3') and written as numbers (3), so compare them as text.
    const mine = uses.filter((use) => use.key === entry.key && (String(use.value) === String(entry.value) || use.value === null));
    // A build of one part alone sees only that part's uses. Another part may set or test the value,
    // so the finding is a warning there, and the full build decides.
    const unused = context.partial ? 'flag-unused-partial' : 'flag-unused';
    if (mine.length === 0) {
      once(unused, entry.module, `${entry.key}=${entry.value}`, 'The module exports this value, and nothing in the adventure sets or tests it. Remove it, or allow it with the reason if it works by matching nothing.');
    } else if (entry.setBy === 'game' && !mine.some((use) => use.how === 'set')) {
      once(unused, entry.module, `${entry.key}=${entry.value}`, 'The module says the game sets this value, and no trigger sets it. Add the trigger, or change setBy to referee.');
    }
  }

  // --- Maps and encounters ---------------------------------------------------------------------
  const displayName = (templateId) =>
    payload.monsters.find((m) => m.id === templateId)?.display_name ?? context.catalog.monsters?.[templateId]?.display_name ?? templateId;
  for (const d of payload.dungeons) {
    const part = owner.dungeon.get(d.id);
    for (const l of d.levels) {
      const at = `${d.id}/${l.number}`;
      if (l.wandering.chance_in_six === 0) {
        for (const [edge, value] of Object.entries(l.edges)) {
          if (value.door?.stuck) {
            add('stuck-door', part, `${at}/${edge}`, 'This door is stuck, and the level makes no wandering checks. Use a plain closed door for something the party opens by effort, and say in its notes what opening it stands for.');
          }
        }
      }
      for (const a of l.areas) {
        const id = `${at}/${a.id}`;
        if (/^\s*(\d+[a-z]?|[A-Za-z])\s*[.):]\s*\S/.test(a.name) || /^\s*\d/.test(a.name)) {
          add('area-name-number', part, id, `The name "${a.name}" starts with its key. An app's feed prints "${feedSentence(a.name)}" Write the name first and the key after it in brackets.`);
        }
        if (a.encounter) {
          const kinds = a.encounter.monsters.map((m) => context.bases[m.template_id] ?? displayName(m.template_id));
          const repeated = kinds.find((kind, index) => kinds.indexOf(kind) !== index);
          if (repeated) {
            add('split-group', part, id, `The encounter lists ${repeated} on more than one line. Use one line with one copy, let the game roll the hit points, and put the module's listed hit points in the referee notes.`);
          }
          // The probe keyed-reopens states the 2.18.0 behaviour (no reopening on a step inside), so
          // "changed" means the older engine's reopening is back.
          if (a.cells.length > 1 && a.encounter.stance !== 'attacks' && changedProbes.has('keyed-reopens')) {
            add('reopening-encounter', part, id, `The encounter has the stance ${a.encounter.stance ?? 'rolled'} in an area of ${a.cells.length} cells, so it opens again on each step inside. Key it in a one-cell area, or bring the creature in with a trigger.`);
          }
        }
        for (const f of a.features) {
          if (f.kind === 'treasure_cache' && f.cell && a.cells.length > 1) {
            add('cache-cell', part, `${at}/${f.id}`, `The cache has a cell and its area has ${a.cells.length} cells. Remove the cell, or give the cache a one-cell area.`);
          }
        }
      }
    }
  }

  // --- Hidden caches ---------------------------------------------------------------------------
  const reach = plainReach(payload);
  for (const part of parts) {
    for (const marker of part.hidden ?? []) {
      const found = [];
      for (const d of part.exports.dungeons ?? []) {
        for (const l of d.levels) {
          for (const a of l.areas) {
            for (const f of a.features) found.push({ path: `${d.id}/${l.number}/${f.id}`, f, d, l, cells: a.cells });
          }
          for (const f of l.features) found.push({ path: `${d.id}/${l.number}/${f.id}`, f, d, l, cells: f.cell ? [f.cell] : [] });
        }
      }
      const matches = found.filter((entry) => entry.path === marker || entry.f.id === marker);
      if (matches.length !== 1) {
        add('hidden-cache', part.name, marker, matches.length ? `${matches.length} features of this site have this id. Write it as dungeon/level/feature.` : 'The hidden export names this feature, and the site has no feature with that id.');
        continue;
      }
      const { f, d, l, cells } = matches[0];
      // Local change (osrlib 2.18.0): a cache with FeatureSpec.hidden is hidden by the engine until a
      // search or set_hidden_state finds it, wherever it stands.
      if (f.kind === 'treasure_cache' && f.hidden === true) continue;
      if (f.kind !== 'treasure_cache') {
        add('hidden-cache', part.name, marker, `The feature is a ${f.kind}, not a treasure cache.`);
      } else if (cells.some((cell) => reach.has(`${d.id}:${l.number}:${cellKey(cell)}`))) {
        add('hidden-cache', part.name, marker, 'The party can walk to this cache from the entrance without finding a secret door or passing a gate, so the players see it and empty it with one command. Give the cache hidden: true (osrlib 2.18.0), which a search for secret doors on its cell or a setHiddenState consequence reveals, or put it in a one-cell area behind a secret door.');
      } else if (f.cell) {
        add('hidden-cache', part.name, marker, 'The cache has a cell, and the game shows a feature with a cell once light reaches that cell, which can be from outside its area. Give it hidden: true, or remove the cell and make the hidden space an area, so that the players see the cache only once the party is inside.');
      }
    }
  }

  // --- No referee -------------------------------------------------------------------------------
  if (NO_REFEREE) {
    for (const entry of context.declared) {
      if (entry.setBy === 'game' || MODEL_PARTS.has(entry.module) || MODEL_PARTS.has(entry.site)) continue;
      if (context.inDocument.length && !context.inDocument.includes(entry.module) && entry.module !== 'shared') continue;
      once('no-referee', entry.module, `${entry.key}=${entry.value}`, `The value is set by ${entry.setBy === 'referee' ? 'the referee' : 'the referee or the game'}, and nobody runs this adventure as referee. Make a trigger set it (setBy 'game'), or drop it.`);
    }
    for (const part of parts) {
      if (MODEL_PARTS.has(part.name)) continue;
      for (const { at } of part.instructions ?? []) add('no-referee', part.name, at, 'The module exports an instruction to the referee, and nobody runs this adventure as referee. Carry the rule with a trigger, a trap, or a gate, or tell the players what they need in their own text.');
    }
    for (const t of payload.triggers ?? []) {
      const part = owner.trigger.get(t.id);
      if (MODEL_PARTS.has(part)) continue;
      if (!(t.consequences ?? []).length && !t.narrative?.journal) {
        add('no-referee', part, `trigger ${t.id}`, 'The trigger changes nothing and writes no journal line, so only a referee would read it, and nobody runs this adventure as referee. Give the players the line, or drop the trigger and keep the text in a feature\'s referee notes as a record.');
      }
    }
    (payload.hooks ?? []).forEach((hook, n) => {
      const part = owner.hook.get(hook);
      if (MODEL_PARTS.has(part)) return;
      add('no-referee-text', part, `hook ${n + 1}`, 'bxvtt shows hooks to the referee alone, and nobody runs this adventure as referee. Put what the players should read in the adventure\'s or the town\'s description, or in quest text.');
    });
  }

  // --- Town services ----------------------------------------------------------------------------
  // Local change (bxvtt 0.9.0): bxvtt 0.9.0 matches each whole service line, name and offer, against
  // these keyword lists in this order, and hides a section no line matches once any line is readable
  // (bxvtt 0.9.0, apps/web/src/features/town/services.ts, KEYWORDS, ORDER, townListsService).
  {
    const KEYWORDS = {
      temple: /temple|shrine|healing|healer|cure|clinic|chapel|church|priest|cleric|apothecary/i,
      treasure: /buys|moneychanger|gems|jewel|pawn|appraiser|broker|buyer/i,
      outfitter: /weapon|armour|armor|gear|store|smith|shop|market|arms|outfitter|merchant|trader|supplies/i,
      rest: /bed|inn\b|rest|supper|study|food|tavern|lodging|room|board|hostel/i,
    };
    const ORDER = ['temple', 'treasure', 'outfitter', 'rest'];
    const sectionOf = (line) => ORDER.find((section) => KEYWORDS[section].test(line)) ?? null;
    const lines = payload.town?.services ?? [];
    const sections = lines.map(sectionOf);
    const readable = sections.some((section) => ['outfitter', 'temple', 'treasure'].includes(section));
    if (lines.length && readable) {
      for (const section of ['outfitter', 'temple', 'treasure']) {
        if (sections.includes(section)) continue;
        const claimed = lines
          .map((line, n) => ({ line, n, section: sections[n] }))
          .filter((entry) => entry.section && KEYWORDS[section].test(entry.line))
          .map((entry) => `line ${entry.n + 1} ("${entry.line}") matched ${entry.section} first`);
        add('town-service-section', 'campaign', `town ${section}`, `No service line is read as the ${section}, so bxvtt hides that part of town. ${claimed.length ? `${claimed.join('; ')}.` : 'No line has any of its words.'} Lines are matched whole, temple words first: ${KEYWORDS.temple.source}.`);
      }
      lines.forEach((line, n) => {
        if (sections[n] === null) add('town-service-section', 'campaign', `town service ${n + 1}`, `"${line}" matches no part of town, so bxvtt shows it under no button.`);
      });
    }
  }

  // --- Bundled monsters ------------------------------------------------------------------------
  const combat = context.catalog.tables?.combat ?? null;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const dice = (hd) => [hd.count, hd.die, hd.modifier, hd.asterisks];
  for (const m of payload.monsters) {
    const part = byPrefix(m.id);
    const record = context.records?.[m.id];
    const base = record ? context.catalog.monsters?.[record.base] : null;
    // A number the copy took unchanged from a base with the same hit dice is the game's own.
    const asBase = (field) => Boolean(base) && same(dice(base.hit_dice), dice(m.hit_dice)) && same(base[field], m[field]);
    const wrong = [];
    if (m.ac !== null && m.ac !== undefined && m.ac + m.ac_ascending !== 19) wrong.push(`ac ${m.ac} and ac_ascending ${m.ac_ascending} disagree (ac_ascending should be ${19 - m.ac})`);
    if (m.thac0 + m.attack_bonus !== 19) wrong.push(`thac0 ${m.thac0} and attack_bonus ${m.attack_bonus} disagree (attack_bonus should be ${19 - m.thac0})`);
    const expected = combat ? derive(combat, m.hit_dice) : null;
    if (expected) {
      const classed = /[a-z]/i.test(m.saves.save_as) && m.saves.save_as !== 'NH';
      if (!classed && m.thac0 !== expected.thac0 && !asBase('thac0')) wrong.push(`thac0 is ${m.thac0}, and the attack row for its hit dice gives ${expected.thac0}`);
      if (m.xp !== expected.xp && !asBase('xp')) wrong.push(`xp is ${m.xp}, and the experience row for its hit dice and ${m.hit_dice.asterisks} special abilities gives ${expected.xp}`);
      if (!classed && !asBase('saves')) {
        const level = m.saves.save_as === 'NH' ? 0 : Number(m.saves.save_as);
        const band = Number.isFinite(level) ? saveBand(combat, level) : null;
        if (band && !same(band, m.saves.values)) wrong.push(`its saves are not those of a monster that saves as ${m.saves.save_as}, which are ${JSON.stringify(band)}`);
        else if (base && !same(dice(base.hit_dice), dice(m.hit_dice)) && same(base.saves, m.saves) && !same(expected.saves.values, m.saves.values)) {
          wrong.push(`its hit dice changed and its saves are still the base monster's. For ${m.hit_dice.count} hit dice they are ${JSON.stringify(expected.saves.values)}`);
        }
      }
    }
    const hd = m.hit_dice;
    if (typeof hd.fixed_hp === 'number') {
      const least = Math.max(1, hd.count + hd.modifier);
      const most = Math.max(1, hd.count * hd.die + hd.modifier);
      if (hd.fixed_hp < least || hd.fixed_hp > most) wrong.push(`its fixed hit points are ${hd.fixed_hp}, and ${hd.count}d${hd.die}${hd.modifier ? (hd.modifier > 0 ? `+${hd.modifier}` : hd.modifier) : ''} rolls ${least} to ${most}`);
    }
    if (wrong.length) add('monster-numbers', part, m.id, `${wrong.join('. ')}. Pass hd and ac to monsterCopy to set them from the tables, or allow this if the module states its own numbers.`);
    if (record?.restated && Object.keys(record.inherits).length) {
      const kept = Object.entries(record.inherits).map(([field, value]) => {
        if (field === 'abilities') return `abilities (${value.map((a) => a.tag).join(', ')})`;
        if (field === 'categories') return `categories (${value.join(', ')})`;
        if (field === 'alignment') return `alignment (${value.options.join(' or ')})`;
        if (field === 'morale') return `morale (${value})`;
        if (field === 'movement') return `movement (${value.map((mode) => `${mode.rate_feet} feet${mode.descriptor ? ` ${mode.descriptor}` : ''}`).join(', ')})`;
        if (field === 'morale_alternates') return 'morale alternates';
        return `defences (${[...value.harmed_only_by.map((x) => `harmed only by ${x}`), ...value.condition_immunities.map((x) => `immune to ${x}`), ...Object.keys(value.energy).map((x) => `${x} defence`), ...(value.reductions.length ? ['damage reductions'] : [])].join(', ')})`;
      });
      add('monster-inherits', part, m.id, `It restates ${record.base} and keeps that monster's ${kept.join(', ')}. For each, pass a replacement to monsterCopy, or 'keep' if the source creature has it too.`);
    }
  }

  // --- Built-in monsters used directly ---------------------------------------------------------
  for (const [id, places] of monsterUses(payload)) {
    if (payload.monsters.some((m) => m.id === id)) continue;
    const carried = (context.catalog.monsters?.[id]?.treasure.letters ?? []).filter((letter) => letter >= 'P' && letter <= 'V');
    if (carried.length === 0) continue;
    const first = places[0];
    add('builtin-monster', partOf(first.owner), id, `The built-in monster ${id} carries treasure type ${carried.join(', ')}, and it is used directly: ${places.map((place) => place.where).join('; ')}. Use a copy made with monsterCopy, which carries none unless you ask.`);
  }

  // --- Triggers and quests ---------------------------------------------------------------------
  for (const t of payload.triggers) {
    const part = owner.trigger.get(t.id);
    if (t.narrative?.journal && t.consequences.some((c) => c.command_type === 'spawn_monsters' || c.command_type === 'spawn_npc_party')) {
      add('journal-and-spawn', part, t.id, 'The trigger writes a journal line and spawns monsters. Use two triggers on the same event: one for the journal line and one for the spawn.');
    }
    if (t.narrative?.guidance) add('narrative-guidance', part, t.id, 'The trigger has text in narrative.guidance. Move it to narrative.fired.');
    if (t.narrative?.fired && !STYLE.firedOpening.test(t.narrative.fired.trim())) {
      add('text-fired-opening', part, t.id, `The fired text opens "${t.narrative.fired.trim().slice(0, 40)}...". Open it with "When", "While", "Each time", or "Set the flag", so that it is true before the trigger fires.`);
    }
  }
  for (const q of payload.quests) {
    const part = owner.quest.get(q.id);
    if (q.narrative?.guidance) add('narrative-guidance', part, q.id, 'The quest has text in narrative.guidance. Move it to a level\'s guidance or a feature\'s notes.');
    for (const o of q.objectives) {
      if (o.narrative?.guidance) add('narrative-guidance', part, `${q.id}/${o.id}`, 'The objective has text in narrative.guidance.');
    }
    if (q.narrative?.offer && !q.narrative?.speaker) {
      add('offer-speaker', part, q.id, 'The quest has an offer and no speaker. Set narrative.speaker, and name the speaker in the offer\'s first sentence.');
    }
  }

  // --- Text ------------------------------------------------------------------------------------
  const flagKeys = new Set([...declaredKeys, ...uses.map((use) => use.key)]);
  const ids = new Set();
  const addId = (id) => typeof id === 'string' && /[_0-9]/.test(id) && ids.add(id);
  for (const d of payload.dungeons) {
    addId(d.id);
    for (const l of d.levels) {
      for (const a of l.areas) {
        addId(a.id);
        for (const f of a.features) addId(f.id);
      }
      for (const f of l.features) addId(f.id);
    }
  }
  for (const list of [payload.triggers, payload.quests, payload.monsters, payload.items]) for (const x of list) addId(x.id);
  // The whole tokens of a text that are in a set of words. A token is a run of letters, digits, and
  // underscores, with single dots or hyphens inside it, so a flag key or an id is one token.
  const named = (text, words) => [...new Set(text.match(/[A-Za-z0-9_]+(?:[.-][A-Za-z0-9_]+)*/g) ?? [])].filter((token) => words.has(token));
  for (const entry of strings(payload)) {
    const part = partOfString(entry);
    const size = measure(entry, payload);
    if (size && size.count > size.limit) {
      const advice =
        size.element === 'level guidance'
          ? " Move what belongs to one place into the notes there, a procedure into a prompt, and a fee note onto the trigger that starts the quest."
          : size.element === 'referee notes, each paragraph'
            ? ' Break it into shorter paragraphs with notes().'
            : ' A text over its limit usually holds something that belongs in another element.';
      add('text-length', part, entry.label, `${size.element === 'referee notes, each paragraph' ? 'A paragraph of these notes is' : `This ${size.element} is`} ${size.count} words, and the limit is ${size.limit}.${advice}`);
    }
    if (entry.who === 'players') {
      const keys = named(entry.text, flagKeys);
      const idsNamed = named(entry.text, ids);
      const snake = entry.text.match(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g) ?? [];
      const all = [...new Set([...keys, ...idsNamed, ...snake])];
      if (all.length) add('machinery', part, entry.label, `Players read this text, and it names ${all.join(', ')}. Say it in the game's words, or move it to referee text.`);
      // Quoted speech may say "you", and so may a patron's offer.
      const unquoted = entry.text.replace(/"[^"]*"|\u201c[^\u201d]*\u201d/g, ' ');
      if (entry.field !== 'offer' && STYLE.you.test(unquoted)) add('text-you', part, entry.label, `"${unquoted.match(STYLE.you)[0]}" in text players read, outside quoted speech. Describe the place, or write "the party".`);
      if (STYLE.hedge.test(entry.text)) add('text-hedge', part, entry.label, `"${entry.text.match(STYLE.hedge)[0]}" is a hedge. State what is seen.`);
      if (STYLE.playerMachinery.test(entry.text)) add('text-machinery', part, entry.label, `"${entry.text.match(STYLE.playerMachinery)[0]}" names the machinery in text players read.`);
    } else if (entry.who === 'referee') {
      const found = [];
      if (STYLE.refereeMachinery.test(entry.text)) found.push(`"${entry.text.match(STYLE.refereeMachinery)[0]}" (say "the game")`);
      if (STYLE.quotedValue.test(entry.text)) found.push(`a quoted value ${entry.text.match(STYLE.quotedValue)[0].slice(3)} (write the bare value, or the referee types the quotation marks)`);
      const idsNamed = named(entry.text, ids).filter((id) => !flagKeys.has(id));
      if (idsNamed.length) found.push(`the id ${idsNamed.join(', ')} (use the name the referee's panel shows)`);
      if (found.length) add('text-machinery', part, entry.label, `Referee text names ${found.join(', and ')}.`);
    }
    if (entry.path.endsWith('.areas[].name')) {
      const name = entry.text.trim();
      const why = /^(the|a|an)\s/i.test(name)
        ? 'starts with an article'
        : name.includes(':')
          ? 'has a colon'
          : /[.!?]$/.test(name)
            ? 'ends with a full stop'
            : /^[A-Za-z]+ing (the|a|an|to|into|in|on|at|up|down|from|for|through|towards?)\b/i.test(name)
              ? 'starts with a verb'
              : null;
      if (why) add('text-area-name', part, entry.label.replace(/ name$/, ''), `The name "${name}" ${why}. An app's feed prints "${feedSentence(name)}"`);
    }
  }

  // --- Referee instructions --------------------------------------------------------------------
  const commands = context.catalog.commands ?? KNOWN_COMMANDS;
  for (const part of parts) {
    const featureIds = new Set();
    const levels = new Set();
    for (const d of part.exports.dungeons ?? []) {
      for (const l of d.levels) {
        levels.add(`${d.id}/${l.number}`);
        for (const a of l.areas) for (const f of a.features) featureIds.add(f.id);
        for (const f of l.features) featureIds.add(f.id);
      }
    }
    const triggerIds = new Set((part.exports.triggers ?? []).map((t) => t.id));
    for (const { at, needs } of part.instructions ?? []) {
      const bad = (message) => add('referee-instruction', part.name, at, message);
      if (!triggerIds.has(at) && !featureIds.has(at) && !levels.has(at)) {
        bad('The instruction is tagged at this id, and the site has no trigger, feature, or dungeon/level with it.');
        continue;
      }
      const type = needs?.command_type;
      if (!commands.includes(type)) {
        bad(`The instruction needs the command ${type}, and the game has no such command for a referee. Mechanise the rule with a trap or a trigger, or say in the text that the game can't do it and what the referee can do.`);
        continue;
      }
      if (type === 'set_flag') {
        const answered = uses.some((use) => use.key === needs.key && use.how !== 'set' && (use.value === needs.value || use.value === null));
        if (!answered) bad(`The referee is told to set ${needs.key} to ${needs.value}, and nothing answers that value: no trigger, quest, or gate tests it. Setting it does nothing.`);
      } else if (type === 'spawn_monsters') {
        if (!payload.monsters.some((m) => m.id === needs.template_id) && context.catalog.monsters && !context.catalog.monsters[needs.template_id]) {
          bad(`The referee is told to spawn ${needs.template_id}, and no monster has that id.`);
        }
      } else if (type === 'grant_item' || type === 'remove_item') {
        if (!payload.items.some((i) => i.id === needs.item_id) && context.catalog.items && !context.catalog.items.has(needs.item_id)) {
          bad(`The referee is told to give or take ${needs.item_id}, and no item has that id.`);
        }
      } else if (type === 'set_door_state') {
        const level = payload.dungeons.find((d) => d.id === needs.dungeon_id)?.levels.find((l) => l.number === needs.level_number);
        if (level?.edges[edgeKey([needs.x, needs.y], needs.direction)]?.kind !== 'door') {
          bad(`The referee is told to change the door on the ${needs.direction} side of (${needs.x},${needs.y}) in ${needs.dungeon_id} level ${needs.level_number}, and no door is there.`);
        }
      } else if (type === 'place_party') {
        const loc = needs.location ?? {};
        const level = payload.dungeons.find((d) => d.id === loc.dungeon_id)?.levels.find((l) => l.number === loc.level_number);
        if (loc.kind === 'dungeon' && !(level && carvedCells(level).has(cellKey(loc.position)))) {
          bad(`The referee is told to place the party at (${loc.position}) in ${loc.dungeon_id} level ${loc.level_number}, and the party can't stand there.`);
        }
      } else if (type === 'activate_quest' || type === 'complete_quest' || type === 'complete_objective' || type === 'reveal_objective') {
        const quest = payload.quests.find((q) => q.id === needs.quest_id);
        if (!quest || (needs.objective_id && !quest.objectives.some((o) => o.id === needs.objective_id))) {
          bad(`The referee is told to act on the quest ${needs.quest_id}${needs.objective_id ? ` objective ${needs.objective_id}` : ''}, and the adventure has none with that id.`);
        }
      } else if (type === 'mark_trigger_fired') {
        if (!payload.triggers.some((t) => t.id === needs.trigger_id)) bad(`The referee is told to mark ${needs.trigger_id} fired, and no trigger has that id.`);
      }
    }
  }
  return findings;
}

// Remove the findings a part allows or the run switched off. Returns { kept, allowed, stale }:
// `stale` lists the allow entries that matched nothing, which usually means the finding was fixed.
export function applyAllow(findings, parts, off = []) {
  const offRules = new Set(off.map((entry) => entry.rule));
  const usedEntries = new Set();
  const kept = [];
  let allowed = 0;
  for (const finding of findings) {
    if (offRules.has(finding.rule)) {
      allowed += 1;
      continue;
    }
    const part = parts.find((p) => p.name === finding.part);
    const entry = (part?.allow ?? []).find((a) => a.rule === finding.rule && (a.id === finding.id || a.id === '*'));
    if (entry) {
      usedEntries.add(entry);
      allowed += 1;
    } else {
      kept.push(finding);
    }
  }
  const stale = parts.flatMap((p) => (p.allow ?? []).filter((a) => !usedEntries.has(a)).map((a) => ({ part: p.name, file: p.file, ...a })));
  return { kept, allowed, stale };
}
