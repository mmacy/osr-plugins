// The scene: what the party's screen shows, drawn from a player view and nothing else.
//
// Two lists come from the view's features. "Here" follows the bxvtt client: a feature is here when its handle is in
// `features_here`, when it belongs to the party's area, or when it stands on the party's cell. "Marked on your map
// nearby" lists the other features the view contains, within a few steps along known open edges and open doors. The
// view doesn't say which known cells are lit now, so nothing is ever labelled as seen now.
import { conditionList } from './feed.mjs';
import {
  areaAtCell, currentLevel, DIRECTIONS, drawPlayerMap, edgeState, formatClock, formatClockAfterTurns, nearbyCells,
  offsetWords, passageSides,
} from './geometry.mjs';

/** How many steps along known open edges a feature may lie to be listed as nearby. */
export const NEARBY_STEPS = 5;

const handleOf = (h) => (typeof h === 'string' ? h : h?.id);

function describeFeature(feature, rolled) {
  const text = (feature.description ?? '').trim();
  if (text) return text;
  return rolled.size > 1 ? `Treasure ${rolled.get(feature.id)} lies here.` : 'Treasure lies here.';
}

function rolledNumbers(features) {
  const numbers = new Map();
  for (const f of features) if (!(f.description ?? '').trim()) numbers.set(f.id, numbers.size + 1);
  return numbers;
}

const isCache = (f) => f.kind === 'treasure_cache' || f.kind === 'generated_cache';

/** The features at the party's place, as the bxvtt client lists them. */
export function featuresHere(view, level, area, position) {
  const reach = new Set((view.features_here ?? []).map(handleOf));
  const out = [];
  for (const feature of level?.features ?? []) {
    const inReach = reach.has(feature.id);
    const inArea = feature.area_id != null && feature.area_id === area?.id;
    const onCell = feature.cell && feature.cell[0] === position[0] && feature.cell[1] === position[1];
    if (inReach || inArea || onCell) out.push({ feature, inReach });
  }
  return out;
}

function hereLine({ feature, inReach }, rolled) {
  const tags = [];
  if (isCache(feature)) {
    if (feature.emptied) tags.push('emptied');
    else if (inReach) tags.push(`take it with take_treasure, feature_id ${feature.id}`);
    else if (feature.cell) tags.push(`not in reach from here; stand on (${feature.cell[0]}, ${feature.cell[1]}) to take it`);
    else tags.push('not in reach from here');
  }
  if (feature.trap_state) tags.push(`trap ${feature.trap_state}`);
  return `  You see: ${describeFeature(feature, rolled)}${tags.length ? ` (${tags.join('; ')})` : ''}`;
}

/** Features the view lists that aren't here, with a cell, nearest first. `limit` null lists them all. */
export function otherFeatures(view, level, position, limit) {
  const here = new Set(featuresHere(view, level, areaAtCell(level, position[0], position[1]), position).map((h) => h.feature.id));
  const steps = nearbyCells(level, position, limit ?? 10_000);
  const rolled = rolledNumbers(level?.features ?? []);
  const rows = [];
  for (const feature of level?.features ?? []) {
    if (here.has(feature.id) || !feature.cell) continue;
    const away = steps.get(`${feature.cell[0]},${feature.cell[1]}`);
    if (limit != null && (away === undefined || away > limit)) continue;
    rows.push({ feature, away, text: describeFeature(feature, rolled) });
  }
  return rows.sort((a, b) => (a.away ?? 1e9) - (b.away ?? 1e9));
}

function nearbyLine(row, position) {
  const where = offsetWords(position, row.feature.cell);
  const suffix = isCache(row.feature) && !row.feature.emptied ? `; stand on (${row.feature.cell[0]}, ${row.feature.cell[1]}) to take it` : '';
  const walk = row.away === undefined ? 'no known open way' : `${row.away} step${row.away === 1 ? '' : 's'}`;
  return `  Marked on your map nearby (${where}; ${walk}${suffix}): ${row.text}${row.feature.trap_state ? ` (trap ${row.feature.trap_state})` : ''}`;
}

function exitsLine(level, position) {
  const passages = passageSides(level);
  const parts = DIRECTIONS.map(([direction]) => {
    const state = edgeState(level, position[0], position[1], direction, passages);
    const edge = level?.edges?.[direction === 'south' ? `${position[0]},${position[1] + 1}:north` : direction === 'east' ? `${position[0] + 1},${position[1]}:west` : `${position[0]},${position[1]}:${direction}`];
    switch (state) {
      case 'open':
        return `${direction}: open`;
      case 'door-open':
        return `${direction}: open door${edge?.door_wedged ? ', wedged' : ''}`;
      case 'door-closed':
        return `${direction}: closed door${edge?.door_wedged ? ', wedged' : ''} (open_door ${direction})`;
      case 'passage':
        return `${direction}: a passage that may be barred (try move_party ${direction})`;
      case 'wall':
        return `${direction}: wall`;
      default:
        return `${direction}: not yet seen`;
    }
  });
  return `Exits: ${parts.join(' | ')}`;
}

function spellModeText(mode) {
  let target;
  if (mode.target_group === 'required') target = 'name a group with target_group_id';
  else if (mode.target_group === 'optional') target = 'name a group with target_group_id, or monster ids in targets';
  else if (mode.max_targets === 0) target = 'takes no target';
  else if (mode.one_target_per_missile) target = 'one target id per missile in targets';
  else {
    const min = mode.min_targets ?? 0;
    const max = mode.max_targets;
    target = `${min === max ? min : `${min} to ${max ?? 'any number of'}`} target id${max === 1 ? '' : 's'} in targets`;
  }
  return `mode ${mode.key} (${mode.display_name}${mode.manual ? '; the referee decides the effect' : ''}): ${target}`;
}

/** Lines for each memorized spell, with its mode keys and what each takes as a target. */
export function spellLines(view) {
  const seen = new Set();
  const lines = [];
  for (const m of view.party ?? []) {
    for (const copy of m.memorized_spells ?? []) {
      const id = copy.spell_id ?? copy;
      const reversed = Boolean(copy.reversed);
      const key = `${m.id}:${id}:${reversed}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const modes = (reversed ? view.reversed_spell_modes : view.spell_modes)?.[id] ?? [];
      const name = (reversed ? view.reversed_spell_names : view.spell_names)?.[id] ?? id;
      lines.push(`  ${m.name} has ${name}${reversed ? ' (reversed)' : ''} [spell_id ${id}${reversed ? ', reversed true' : ''}]: ${modes.map(spellModeText).join('; ') || 'no mode listed'}`);
    }
  }
  return lines;
}

export function partyLine(m) {
  const spells = (m.memorized_spells ?? []).map((s) => s.spell_id ?? s);
  return (
    `  ${m.id} ${m.name}, ${m.class_name} ${m.level}: ${m.current_hp}/${m.max_hp} hp, AC ${m.armour_class}` +
    ((m.conditions ?? []).length ? `, ${conditionList(m.conditions)}` : '') +
    (spells.length ? `, spells: ${spells.join(', ')}` : '')
  );
}

export function lightLine(view) {
  const s = view.supplies;
  if (!s) return '';
  const rounds = s.light_burning_rounds ?? 0;
  if (view.location?.kind === 'town' && rounds <= 0 && !s.light_permanent) {
    return `Supplies: ${s.torches} torches, ${s.oil_flasks} oil flasks, ${s.lanterns} lanterns; food for ${s.food_days} days.`;
  }
  let light;
  if (s.light_permanent) light = 'burning, no end';
  else if (rounds <= 0) light = 'NONE BURNING';
  else if (rounds < 60) light = 'burning, less than one turn left';
  else light = `burning, ${Math.floor(rounds / 60)} turns left`;
  const dark = view.location?.kind === 'dungeon' && rounds <= 0 && !s.light_permanent ? ' The map shows only the cells the party has walked.' : '';
  return (
    `Light: ${light}; ${s.torches} torches, ${s.oil_flasks} oil flasks, ${s.lanterns} lanterns; food for ${s.food_days} days.${dark}` +
    (view.fatigued ? ' The party is fatigued.' : '') +
    (view.exhausted ? ' The party is exhausted.' : '')
  );
}

/** Living members who cast spells (they have a spell book or spell slots) and have nothing memorized. */
export function castersWithNothingMemorized(view) {
  return (view.party ?? []).filter(
    (m) => !(m.conditions ?? []).includes('dead') && ((m.spell_book ?? []).length > 0 || (m.spell_slots ?? []).some((n) => n > 0)) && (m.memorized_spells ?? []).length === 0,
  );
}

/**
 * What `prepare` memorizes for one caster: a spell for every slot the server says the caster has. The spells come from
 * `listed` (the party file's `spells`, in order) that the server offers at the slot's spell level, repeated when there
 * are fewer than slots. A level with no listed spell is filled with the first spell the server offers at that level, so
 * a cleric needs no list. Returns `{ ids, from, skipped }`: `from` says where the spells came from and `skipped` names
 * spell levels with a slot and no spell offered.
 */
export function planSpells(member, listed, spellLevels = {}) {
  const slots = member.spell_slots ?? [];
  const offered = (member.preparable_spells ?? []).length ? member.preparable_spells : member.spell_book ?? [];
  const levelOf = (id) => spellLevels?.[id] ?? 1;
  const ids = [];
  const sources = new Set();
  const skipped = [];
  slots.forEach((count, index) => {
    if (!(count > 0)) return;
    const level = index + 1;
    const here = offered.filter((id) => levelOf(id) === level);
    const pool = listed.filter((id) => here.includes(id));
    if (!pool.length && !here.length) {
      skipped.push(level);
      return;
    }
    const chosen = pool.length ? pool : [here[0]];
    sources.add(pool.length ? 'the party file' : 'the first spell the server offers');
    for (let i = 0; i < count; i += 1) ids.push(chosen[i % chosen.length]);
  });
  return { ids, from: [...sources].join(' and ') || 'nothing', skipped };
}

/** Lines that say which casters have nothing memorized and the two commands that fix it. */
export function prepareHint(view) {
  const casters = castersWithNothingMemorized(view);
  if (!casters.length) return [];
  const after = formatClockAfterTurns(view.clock_rounds ?? 0, 48);
  const lines = [`${casters.map((m) => m.name).join(' and ')} ${casters.length === 1 ? 'has' : 'have'} nothing memorized, so no spell can be cast yet. Run \`prepare\`: it rests a night (48 turns, so the clock then reads about ${after}) and prepares each caster's spells from the party file.`];
  for (const m of casters) {
    // One selection for every slot, as `prepare` would fill them.
    const { ids } = planSpells(m, [], view.spell_levels);
    const picks = (ids.length ? ids : ['<spell_id>']).map((id) => `{"spell_id":"${id}"}`).join(',');
    lines.push(`  By hand for ${m.name}: do '{"command_type":"rest","kind":"night"}' once, then do '{"command_type":"prepare_spells","character_id":"${m.id}","selections":[${picks}]}'.`);
  }
  return lines;
}

/**
 * The effects now on the party, in words and one clause for each character: "Effects: Brenna: trap diseased; Tam: trap
 * diseased, rage (3 rounds left)." An effect a character has several times is shown once with its count. Light effects
 * are in the light line.
 */
export function effectsLine(view) {
  const names = new Map((view.party ?? []).map((m) => [m.id, m.name]));
  const byWho = new Map();
  for (const e of (view.effects ?? []).filter((x) => x.kind !== 'light')) {
    const who = e.character_id ?? e.target_id ?? String(e.target_ref ?? 'the party');
    const label = `${String(e.kind).replace(/[_-]+/g, ' ')}${e.remaining_rounds != null ? ` (${e.remaining_rounds} round${e.remaining_rounds === 1 ? '' : 's'} left)` : ''}`;
    const list = byWho.get(who) ?? new Map();
    list.set(label, (list.get(label) ?? 0) + 1);
    byWho.set(who, list);
  }
  if (!byWho.size) return '';
  const clauses = [...byWho].map(([who, list]) => `${names.get(who) ?? who}: ${[...list].map(([label, n]) => (n > 1 ? `${label} x${n}` : label)).join(', ')}`);
  return `Effects: ${clauses.join('; ')}.`;
}

/** True when the party stands in a dungeon with no light burning. */
export function inTheDark(view) {
  const s = view.supplies;
  return view.location?.kind === 'dungeon' && s && !s.light_permanent && (s.light_burning_rounds ?? 0) <= 0;
}

/**
 * How far a group is. A battle measures a group's `distance_feet` from the party line, and each member stands at their own
 * advance from it, so once a member has closed in the group is nearer to that member than the line is. In a battle the line
 * says the distance of the nearest member (the lines below it give each declarer's own), and the line's distance beside it.
 */
function groupDistance(g, inBattle) {
  const own = Object.values(g.member_distance_feet ?? {});
  if (!inBattle || !own.length) return `${g.distance_feet} feet away`;
  const nearest = Math.min(...own);
  return nearest === g.distance_feet ? `${nearest} feet away` : `${nearest} feet from the nearest party member (${g.distance_feet} from the party line)`;
}

/** Encounter lines with each group's id and its members' ids, and where each declarer stands. */
export function encounterLines(view) {
  const e = view.encounter;
  if (!e) return [];
  const lines = [];
  const state = e.in_battle ? ((e.battle_round ?? 0) === 0 ? 'battle, no round played yet' : `battle, the next round is round ${e.battle_round + 1}`) : 'an encounter, not yet a battle';
  const extras = [
    e.stance ? `stance ${e.stance}` : '',
    e.pursuit_gap_feet != null ? `the party is fleeing, ${e.pursuit_gap_feet} feet ahead of the nearest pursuer` : '',
    e.party_free_round ? 'the party has a free round' : '',
    e.formation_width != null ? `${e.formation_width} can fight side by side here` : '',
  ].filter(Boolean);
  lines.push(`ENCOUNTER (${state}${extras.length ? '; ' + extras.join('; ') : ''}):`);
  const nameOf = new Map((view.party ?? []).map((m) => [m.id, m.name]));
  for (const g of e.groups ?? []) {
    const alive = (g.members ?? []).filter((m) => m.status === 'alive').map((m) => m.id);
    const flags = [
      g.fled ? 'fled' : '',
      g.fleeing ? 'fleeing' : '',
      g.pursuing ? 'pursuing' : '',
      g.lit === false ? 'not lit by the party' : '',
      ...Object.entries(g.condition_counts ?? {}).map(([c, n]) => `${n} ${c}`),
    ].filter(Boolean);
    const front = (g.front_rank ?? []).map((id) => nameOf.get(id) ?? id);
    lines.push(
      `  ${g.id}: ${g.count} ${g.count === 1 ? g.label : g.label_plural ?? g.label + 's'}, ${groupDistance(g, e.in_battle)}` +
        (flags.length ? `, ${flags.join(', ')}` : '') +
        `. Members: ${alive.join(', ') || 'none alive'}.` +
        (e.in_battle ? ` In melee reach now: ${front.join(', ') || 'nobody'}.` : ''),
    );
  }
  if (e.in_battle || (e.declarers ?? []).length) {
    const declarers = e.declarers ?? [];
    const members = new Map((view.party ?? []).map((m) => [m.id, m]));
    lines.push(`  To declare this round: ${declarers.map((id) => `${nameOf.get(id) ?? id} [${id}]`).join(', ') || 'nobody'}.`);
    if (e.in_battle) {
      for (const id of declarers) {
        const m = members.get(id);
        const dist = (e.groups ?? []).map((g) => `${g.id} ${g.member_distance_feet?.[id] ?? '?'} ft`).join(', ');
        const adv = e.advance_feet?.[id];
        lines.push(`    ${m?.name ?? id}: ${dist}; moves ${m?.encounter_rate_feet ?? '?'} ft a round${adv != null ? `, ${adv} ft forward of the line` : ''}`);
      }
      const notes = [
        (e.front_rank ?? []).length ? `front rank: ${e.front_rank.map((id) => nameOf.get(id) ?? id).join(', ')}` : '',
        (e.immobile ?? []).length ? `cannot move: ${e.immobile.map((id) => nameOf.get(id) ?? id).join(', ')}` : '',
        (e.reloading ?? []).length ? `cannot fire a reload weapon: ${e.reloading.map((id) => nameOf.get(id) ?? id).join(', ')}` : '',
        (e.can_hide ?? []).length ? `can hide: ${e.can_hide.map((id) => nameOf.get(id) ?? id).join(', ')}` : '',
        (e.can_back_stab ?? []).length ? `can back-stab: ${e.can_back_stab.map((id) => nameOf.get(id) ?? id).join(', ')}` : '',
      ].filter(Boolean);
      if (notes.length) lines.push(`  ${notes.join('; ')}.`);
    }
  }
  return lines;
}

/** The town's travel list: each destination with its travel time in turns and the clock if the party left now. */
export function travelLines(view, adventure) {
  const turnsFor = adventure?.town?.travel_turns ?? {};
  return (adventure?.dungeons ?? []).map((d) => {
    const turns = turnsFor[d.id];
    const when = turns == null ? 'travel time not given' : `${turns} turn${turns === 1 ? '' : 's'}; if the party left now it would arrive ${formatClockAfterTurns(view.clock_rounds ?? 0, turns)}`;
    return `  ${d.name} [dungeon_id ${d.id}]: ${when}`;
  });
}

const hpKey = (m) => `${m.current_hp}/${m.max_hp}|${(m.conditions ?? []).join(',')}`;

/** Build the scene as sections. `adventure` is the slot's snapshot, used only for the town's travel list. */
export function buildScene(view, { adventure, mapFeatures = false, map = false, memory = null, commandNumber = null } = {}) {
  const tag = commandNumber == null ? '' : `#${commandNumber}`;
  const scene = {
    mode: view.mode,
    header: `--- ${formatClock(view.clock_rounds ?? 0)} | ${tag ? `${tag} | ` : ''}${view.mode} ---`,
    clock: formatClock(view.clock_rounds ?? 0),
    tag,
    town: null,
    location: '',
    areaKey: null,
    areaLines: [],
    trapLine: '',
    itemLines: [],
    exits: '',
    extraLines: [],
    mapText: '',
    encounter: encounterLines(view),
    party: (view.party ?? []).map(partyLine),
    spells: spellLines(view),
    hp: Object.fromEntries((view.party ?? []).map((m) => [m.id, { name: m.name, key: hpKey(m), now: m.current_hp, max: m.max_hp }])),
    light: lightLine(view),
    dark: Boolean(inTheDark(view)),
    lightLow: Boolean(view.supplies && !view.supplies.light_permanent && view.supplies.light_burning_rounds > 0 && view.supplies.light_burning_rounds < 120),
    effects: effectsLine(view),
    quests: [],
    journalCount: (view.journal ?? []).length,
    journalTail: (view.journal ?? []).slice(-2).map((e) => e.text),
    journalAll: (view.journal ?? []).map((e) => e.text),
    textKeys: (view.journal ?? []).map((e, i) => `j:${i}`),
  };
  for (const quest of view.quests ?? []) {
    scene.quests.push(`Quest: ${quest.name}${quest.status ? ` (${quest.status})` : ''}`);
    // Local change (bxvtt 0.9.0, osrlib 2.18.0): the quest's own text, as bxvtt 0.9.0's quest log shows it ("From
    // <speaker>" and the narrative). A quest active from the start has no activation event, so
    // without this line the players never read its offer here.
    if (quest.narrative) scene.quests.push(`    ${quest.speaker ? `From ${quest.speaker}: ` : ''}${quest.narrative}`);
    for (const o of quest.objectives ?? []) {
      const done = o.state === 'completed' || o.state === 'complete';
      scene.quests.push(`    [${done ? 'x' : ' '}] ${o.name}${o.state && !done && o.state !== 'active' && o.state !== 'incomplete' ? ` (${o.state})` : ''}`);
    }
  }
  if (view.location?.kind === 'town') {
    scene.town = {
      intro: `${view.town_name}. ${view.town_description}`,
      services: (view.town_services ?? []).map((s) => `  * ${s}`),
      travel: travelLines(view, adventure),
      hint: prepareHint(view),
    };
    return scene;
  }
  const { dungeon_id: dungeonId, level_number: levelNumber, position, facing } = view.location;
  const level = currentLevel(view);
  const dungeonName = (view.dungeons ?? []).find((d) => d.id === dungeonId)?.name ?? dungeonId;
  scene.location = `${dungeonName}, level ${levelNumber}, at (${position[0]}, ${position[1]}) facing ${facing}.`;
  scene.compactLocation = `At (${position[0]}, ${position[1]}) facing ${facing}`;
  scene.position = position;
  if (!level) return scene;
  const area = areaAtCell(level, position[0], position[1]);
  scene.areaKey = `${dungeonId}:${levelNumber}:${area?.id ?? 'passage'}`;
  scene.areaName = area?.name ?? 'a passage';
  scene.areaLines = area ? [`${area.name}. ${area.description}`] : ['A passage.'];
  if (area?.trap_state) scene.trapLine = `  (Trap here: ${area.trap_state}.)`;
  const here = featuresHere(view, level, area, position);
  const rolled = rolledNumbers(level.features ?? []);
  scene.itemLines.push(...here.map((h) => hereLine(h, rolled)));
  if (area) scene.textKeys.push(`area:${scene.areaKey}`);
  scene.textKeys.push(...here.map((h) => `f:${h.feature.id}`));
  for (const row of otherFeatures(view, level, position, mapFeatures ? null : NEARBY_STEPS)) {
    scene.itemLines.push(nearbyLine(row, position));
    scene.textKeys.push(`f:${row.feature.id}`);
  }
  const cellRef = `cell:${dungeonId}:${levelNumber}:${position[0]},${position[1]}`;
  const piles = view.piles ?? {};
  if (piles[cellRef]) scene.itemLines.push(`  Dropped goods lie here (take_treasure, feature_id "pile"): ${JSON.stringify(piles[cellRef]).slice(0, 600)}`);
  const elsewhere = Object.keys(piles).filter((k) => k !== cellRef).length;
  if (elsewhere > 0) scene.itemLines.push(`  (The party has left goods on the ground in ${elsewhere} other place${elsewhere === 1 ? '' : 's'}.)`);
  scene.exits = exitsLine(level, position);
  for (const t of level.transitions ?? []) {
    if (t.position[0] !== position[0] || t.position[1] !== position[1] || t.kind === 'passage') continue;
    scene.extraLines.push(`  There ${t.kind.startsWith('stairs') ? 'are' : 'is a'} ${t.kind.replace('_', ' ')} here (use_stairs).`);
  }
  if (view.can_travel_to_town) scene.extraLines.push('  This is the way out: travel_to_town works here.');
  if (map) scene.mapText = mapText(view, level, memory);
  return scene;
}

/**
 * The party's map as `look` and `map` both draw it: area numbers in the order the party first saw each area, and `..`
 * only on cells the party has walked. `memory` is the slot's map memory; without it the list's own order is used.
 */
export function mapText(view, level, memory) {
  const { dungeon_id: dungeonId, level_number: levelNumber, position } = view.location;
  const key = `${dungeonId}:${levelNumber}`;
  const order = memory?.areas?.[key];
  return drawPlayerMap(level, position, {
    numbering: order ? new Map(order.map((id, i) => [id, i + 1])) : null,
    walked: memory ? new Set(memory.walked?.[key] ?? []) : null,
  });
}

/**
 * Turn a scene into lines. In brief mode, print only what changed since `prev` (the snapshot of the scene last
 * printed). Returns the lines and the snapshot to keep.
 */
export function renderScene(scene, { brief = false, prev = null, hpLine = true } = {}) {
  const snapshot = {
    mode: scene.mode,
    areaKey: scene.areaKey,
    position: scene.position ?? null,
    items: [...scene.itemLines],
    hp: Object.fromEntries(Object.entries(scene.hp).map(([id, h]) => [id, h.key])),
    journalCount: scene.journalCount,
    quests: [...scene.quests],
  };
  const out = [];
  if (!brief) {
    out.push(scene.header);
    if (scene.town) {
      out.push(scene.town.intro, ...scene.town.services);
      out.push('Places you can travel to (enter_dungeon):', ...scene.town.travel);
      out.push(...scene.town.hint);
    } else {
      out.push(scene.location, ...scene.areaLines);
      if (scene.trapLine) out.push(scene.trapLine);
      out.push(...scene.itemLines, scene.exits, ...scene.extraLines);
      if (scene.mapText) out.push(scene.mapText);
    }
    out.push(...scene.encounter);
    out.push('Party:', ...scene.party);
    if (scene.spells.length) out.push('Spells:', ...scene.spells);
    if (scene.light) out.push(scene.light);
    if (scene.effects) out.push(scene.effects);
    out.push(...scene.quests);
    if (scene.journalTail.length) out.push(`Latest journal: ${scene.journalTail.join(' / ')}`);
    return { lines: out, snapshot };
  }
  // Brief: journal entries that are new, one location line, new area text, new item lines, the encounter, changes.
  // A new journal entry arrives as a feed line, so brief mode doesn't print it again.
  if (scene.town) {
    if (prev?.mode !== 'town') out.push(scene.town.intro, 'Places you can travel to (enter_dungeon):', ...scene.town.travel);
    else out.push(`${scene.clock}.${scene.tag ? ` ${scene.tag}.` : ''} In town.`);
  } else {
    if (!prev || prev.areaKey !== scene.areaKey) out.push(...scene.areaLines);
    if (scene.trapLine && (!prev || prev.areaKey !== scene.areaKey)) out.push(scene.trapLine);
    const known = new Set(prev?.items ?? []);
    out.push(...scene.itemLines.filter((line) => !known.has(line)));
    out.push(`${scene.clock}.${scene.tag ? ` ${scene.tag}.` : ''} ${scene.compactLocation ?? ''}${scene.areaName ? ` in ${scene.areaName}` : ''}. ${scene.exits}`);
    out.push(...scene.extraLines);
  }
  out.push(...scene.encounter);
  const changed = Object.entries(scene.hp).filter(([id, h]) => !prev || prev.hp?.[id] !== h.key);
  if (hpLine && changed.length) out.push(`Party: ${changed.map(([, h]) => `${h.name} ${h.now}/${h.max}`).join(', ')}.`);
  if (scene.dark) out.push('NO LIGHT BURNING. The map shows only the cells the party has walked.');
  else if (scene.lightLow) out.push(scene.light.split(';')[0] + '.');
  for (const line of scene.quests) if (!(prev?.quests ?? []).includes(line)) out.push(line);
  return { lines: out, snapshot };
}

/** The hit points that changed between two player views, one phrase for each member. */
export function hpChanges(before, after) {
  const was = new Map((before?.party ?? []).map((m) => [m.id, m]));
  const changes = [];
  for (const m of after?.party ?? []) {
    const b = was.get(m.id);
    if (!b || b.current_hp === m.current_hp) continue;
    const d = m.current_hp - b.current_hp;
    changes.push(`${m.name} ${b.current_hp} to ${m.current_hp} hit points (${d > 0 ? '+' : ''}${d}) of ${m.max_hp}`);
  }
  return changes;
}

/** The conditions that changed between two player views, one phrase for each member: "Brenna is now diseased x2". */
export function conditionChanges(before, after) {
  const was = new Map((before?.party ?? []).map((m) => [m.id, m]));
  const changes = [];
  for (const m of after?.party ?? []) {
    const b = was.get(m.id);
    if (!b || JSON.stringify(b.conditions ?? []) === JSON.stringify(m.conditions ?? [])) continue;
    changes.push(`${m.name} is now ${conditionList(m.conditions) || 'well'}`);
  }
  return changes;
}
