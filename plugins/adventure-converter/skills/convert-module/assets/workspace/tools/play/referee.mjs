// The referee's side: what a referee at the table could see and do. Every use counts in the log as one
// referee-hat occasion, with the commands it sent.
import { currentLevel, drawPlayerMap, formatClock, offsetWords } from './geometry.mjs';
import { NEARBY_STEPS, otherFeatures } from './scene.mjs';
import { cutAtMarker, UserError } from './runtime.mjs';
import { createCharacter, parseJsonArg, useSlot } from './verbs.mjs';

const REF_VERBS = 'view | log | flag <key> <value> | do \'<command json>\' | note <text> | notes | story [--site <part>] | roll <dice> ... | recruit \'<party entry json>\'';

const coinWords = (coins) => Object.entries(coins ?? {}).filter(([, v]) => v).map(([k, v]) => `${v} ${k}`);

function show(ctx, text, { cut = true } = {}) {
  const shown = cut && !ctx.options.all ? cutAtMarker(String(text)).text : String(text);
  ctx.out(shown);
}

function whenText(when) {
  if (!when) return 'always';
  const { pattern_type: type, ...rest } = when;
  const details = Object.entries(rest).filter(([, v]) => v != null).map(([k, v]) => `${k.replace(/_/g, ' ')} ${JSON.stringify(v)}`).join(', ');
  return `${type.replace(/_/g, ' ')}${details ? ` (${details})` : ''}`;
}

/** One consequence of a trigger in words: a flag set to a value, or a count raised by an amount. */
export function consequenceText(c) {
  if (!c.key) return c.command_type;
  if (c.command_type === 'increment_flag') return `${c.command_type} ${c.key} +${c.by ?? 1}`;
  return `${c.command_type} ${c.key}${c.value !== undefined ? `=${c.value}` : ''}`;
}

/** The flag keys an object reads or sets (the `key` of a pattern, a condition, or a consequence), and the quest ids it names. */
function references(o, found = { keys: new Set(), quests: new Set() }) {
  if (Array.isArray(o)) o.forEach((x) => references(x, found));
  else if (o && typeof o === 'object') {
    if (typeof o.key === 'string') found.keys.add(o.key);
    if (typeof o.quest_id === 'string') found.quests.add(o.quest_id);
    Object.values(o).forEach((x) => references(x, found));
  }
  return found;
}

/**
 * The quests and triggers of one part, for `ref story --site`. A part's own are those that name the part's id (a dungeon id,
 * or a flag key that starts `<part>.`). The closure adds every quest and trigger that shares a flag key or a quest id with
 * one already in: the triggers that count toward a quest, and the quest they count toward. A flag that two parts share
 * pulls both parts in, which is the honest answer for a flag they share.
 */
export function partItems(adv, site) {
  const names = (o) => JSON.stringify(o).includes(`"${site}"`) || JSON.stringify(o).includes(`"${site}.`);
  const items = [...(adv.quests ?? []).map((q) => ({ kind: 'quest', q })), ...(adv.triggers ?? []).map((t) => ({ kind: 'trigger', t }))];
  const refs = items.map((i) => references(i.q ?? i.t));
  const included = new Set(items.map((i, n) => (names(i.q ?? i.t) ? n : -1)).filter((n) => n >= 0));
  for (let changed = true; changed; ) {
    changed = false;
    const keys = new Set();
    const quests = new Set();
    for (const n of included) {
      refs[n].keys.forEach((k) => keys.add(k));
      refs[n].quests.forEach((x) => quests.add(x));
      if (items[n].kind === 'quest') quests.add(items[n].q.id);
    }
    items.forEach((i, n) => {
      if (included.has(n)) return;
      if ([...refs[n].keys].some((k) => keys.has(k)) || [...refs[n].quests].some((x) => quests.has(x)) || (i.kind === 'quest' && quests.has(i.q.id))) {
        included.add(n);
        changed = true;
      }
    });
  }
  const pick = (kind, field) => items.filter((i, n) => i.kind === kind && included.has(n)).map((i) => i[field]);
  return { quests: pick('quest', 'q'), triggers: pick('trigger', 't') };
}

function triggerLines(ctx, t) {
  const lines = [];
  const conds = (t.conditions ?? []).length ? ` if ${JSON.stringify(t.conditions)}` : '';
  lines.push(`  Trigger ${t.id}${t.repeatable ? ' (repeatable)' : ''}: when ${whenText(t.when)}${conds}.`);
  if (t.narrative?.fired) lines.push(`    For the referee: ${t.narrative.fired}`);
  const sends = (t.consequences ?? []).map(consequenceText);
  if (sends.length) lines.push(`    The game then applies: ${sends.join('; ')}.`);
  return lines;
}

function areaKey(ctx, area, triggers, dungeonId, levelNumber) {
  const out = [];
  const cells = area.cells ?? [];
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  out.push(`AREA ${area.id}: ${area.name}  (${cells.length} cells, x ${Math.min(...xs)} to ${Math.max(...xs)}, y ${Math.min(...ys)} to ${Math.max(...ys)}; first cell (${cells[0]?.join(', ')}))`);
  out.push(`  Players read: ${area.description}`);
  if (area.encounter) {
    const e = area.encounter;
    out.push(`  Keyed encounter: ${e.monsters.map((m) => `${m.count_fixed ?? m.count_dice} ${m.template_id}`).join(', ')}; stance ${e.stance ?? 'rolled'}; aware ${e.aware}${e.hoard ? '; carries a hoard' : ''}`);
  }
  if (area.trap) out.push(`  Room trap: ${JSON.stringify(area.trap)}`);
  if (area.treasure) out.push(`  Treasure: ${JSON.stringify(area.treasure)}`);
  for (const f of area.features ?? []) out.push(...featureLines(f));
  for (const t of triggers) {
    const w = t.when ?? {};
    if (w.pattern_type === 'area_entered' && w.area_id === area.id && w.dungeon_id === dungeonId && w.level_number === levelNumber) out.push(...triggerLines(ctx, t));
  }
  return out;
}

function featureLines(f) {
  const out = [`  Feature ${f.id} (${f.kind}) ${f.cell ? `at (${f.cell.join(', ')})` : 'for the whole area'}. Players read: ${f.description}`];
  if (f.referee_notes) out.push(`    Referee notes: ${f.referee_notes}`);
  const holds = [...coinWords(f.coins), ...(f.valuables ?? []).map((v) => `${v.name || v.kind} ${v.value_gp} gp`), ...(f.item_ids ?? []), ...(f.magic_item_ids ?? [])];
  if (holds.length) out.push(`    Holds: ${holds.join(', ')}`);
  if (f.trap) out.push(`    Trap: ${JSON.stringify(f.trap)}`);
  return out;
}

/** A level as the referee's map: every cell, with the key's area numbers and its doors. */
function levelMap(level, position) {
  const cells = new Map();
  const add = (x, y) => cells.set(`${x},${y}`, [x, y]);
  for (const a of level.areas ?? []) for (const [x, y] of a.cells) add(x, y);
  for (const key of Object.keys(level.edges ?? {})) {
    const [cell, side] = key.split(':');
    const [x, y] = cell.split(',').map(Number);
    add(x, y);
    if (side === 'north') add(x, y - 1);
    else add(x - 1, y);
  }
  const edges = {};
  for (const [x, y] of cells.values()) {
    for (const [dx, dy, side] of [[0, 0, 'north'], [0, 0, 'west'], [0, 1, 'north'], [1, 0, 'west']]) {
      const key = `${x + dx},${y + dy}:${side}`;
      const e = level.edges?.[key];
      edges[key] = e ? { kind: e.kind, door_open: e.door ? Boolean(e.door.starts_open) : null } : { kind: 'wall' };
    }
  }
  return drawPlayerMap(
    {
      cells: [...cells.values()],
      edges,
      areas: level.areas ?? [],
      features: [...(level.features ?? []), ...(level.areas ?? []).flatMap((a) => (a.features ?? []).filter((f) => f.cell))],
      transitions: (level.transitions ?? []).map((t) => ({ ...t, side: t.kind === 'passage' ? t.side : null })),
    },
    position ?? [-1, -1],
  );
}

function levelKey(ctx, dungeon, level, triggers, position) {
  const out = [`LEVEL ${level.number} of ${dungeon.name} (${dungeon.id}), ${level.width} by ${level.height} cells. Entrance ${level.entrance ? `(${level.entrance.join(', ')})` : 'none'}.`];
  if (level.guidance) out.push(`LEVEL GUIDANCE: ${level.guidance}`);
  const w = level.wandering ?? {};
  out.push(`Wandering monsters: ${w.chance_in_six ?? '?'} in 6 every ${w.interval_turns ?? '?'} turns (table: ${w.table?.label ?? 'default'}).`);
  for (const t of level.transitions ?? []) out.push(`Transition ${t.kind} at (${t.position.join(', ')})${t.side ? ` side ${t.side}` : ''} leads to ${t.to_dungeon_id} level ${t.to_level_number} (${t.to_position.join(', ')})${t.requires ? `; gate ${JSON.stringify(t.requires)}` : ''}`);
  for (const [k, e] of Object.entries(level.edges ?? {})) if (e.door && (e.door.stuck || e.door.locked || e.door.kind !== 'normal' || e.door.requires)) out.push(`Door ${k}: ${JSON.stringify(e.door)}`);
  for (const f of level.features ?? []) out.push(...featureLines(f));
  for (const area of level.areas ?? []) out.push(...areaKey(ctx, area, triggers, dungeon.id, level.number));
  for (const t of triggers) {
    const wh = t.when ?? {};
    if ((wh.pattern_type === 'level_entered' && wh.dungeon_id === dungeon.id && wh.level_number === level.number) || (wh.pattern_type === 'dungeon_entered' && wh.dungeon_id === dungeon.id)) out.push(...triggerLines(ctx, t));
  }
  out.push('Referee map (the whole level):', levelMap(level, position));
  return out;
}

/** The snapshot's feature for one the player view lists: they match by cell and by the text the players read. */
function snapshotFeature(level, viewFeature) {
  const all = [...(level.features ?? []), ...(level.areas ?? []).flatMap((a) => a.features ?? [])];
  return all.find((f) => f.cell && viewFeature.cell && f.cell[0] === viewFeature.cell[0] && f.cell[1] === viewFeature.cell[1] && (f.description ?? '').trim() === (viewFeature.description ?? '').trim());
}

const areaAt = (level, x, y) => (level.areas ?? []).find((a) => a.cells.some(([ax, ay]) => ax === x && ay === y));

function parseCell(text) {
  const m = String(text).match(/^\(?\s*(-?\d+)\s*[, ]\s*(-?\d+)\s*\)?$/);
  if (!m) throw new UserError(`--cell takes a cell such as --cell 4,6. "${text}" is not one.`);
  return [Number(m[1]), Number(m[2])];
}

/** The key for one cell: its area, and the features that stand on it. */
function cellKey(ctx, level, dungeon, cell, triggers) {
  const out = [];
  const area = areaAt(level, cell[0], cell[1]);
  if (!area) out.push(`(${cell.join(', ')}) is in a passage, outside every keyed area.`);
  else out.push(...areaKey(ctx, area, triggers, dungeon.id, level.number));
  for (const f of level.features ?? []) if (f.cell && f.cell[0] === cell[0] && f.cell[1] === cell[1]) out.push(...featureLines(f));
  for (const t of level.transitions ?? []) if (t.position[0] === cell[0] && t.position[1] === cell[1]) out.push(`Transition ${t.kind} at (${t.position.join(', ')}) leads to ${t.to_dungeon_id} level ${t.to_level_number}${t.requires ? `; gate ${JSON.stringify(t.requires)}` : ''}`);
  return out;
}

/** The monsters of the open encounter only: its groups' members, not every monster the game has made. */
export function openEncounterMonsters(referee) {
  const ids = new Set((referee.encounter?.groups ?? []).flatMap((g) => g.monster_ids ?? []));
  return (referee.monsters ?? []).filter((m) => ids.has(m.id));
}

async function refView(ctx, rt, view, rest) {
  const { store } = rt;
  const adv = store.adventure();
  const referee = await ctx.client.get(`/v1/sessions/${rt.meta.sessionId}/referee-view`);
  const out = [];
  out.push(`Referee's view, ${formatClock(view.clock_rounds)}. Flags: ${JSON.stringify(referee.flags ?? {})}. Triggers fired: ${(referee.fired_triggers ?? []).join(', ') || 'none'}. Open notes: ${store.notes().length} (ref notes).`);
  const inTown = view.location.kind === 'town';
  const asked = ctx.options.level !== undefined || ctx.options.allLevels || ctx.options.dungeon || ctx.options.cell;
  const dungeons = adv.dungeons ?? [];
  if (inTown && !asked) {
    out.push('The party is in town.');
    // The bxvtt referee panel shows the town and the hooks while the party is in town, and nothing else. The first hook is
    // where an adventure tells the referee how to begin. The rules that can start from town are on the Story tab there,
    // and behind --all here, because they can hold a part's secrets.
    if ((adv.hooks ?? []).length) out.push('What the adventure offers the table to begin with (the referee reads these):', ...adv.hooks.map((h) => `  * ${h}`));
    else out.push('The adventure offers no hooks.');
    const startable = (adv.triggers ?? []).filter((t) => ['town_entered', 'flag_set'].includes(t.when?.pattern_type));
    if (ctx.options.all) {
      out.push(startable.length ? 'Rules that can start from town (a flag set with ref flag <key> <value>, or a return to town). They may hold secrets of a part:' : 'No rule starts from town.');
      for (const t of startable) out.push(...triggerLines(ctx, t));
    } else if (startable.length) {
      out.push(`${startable.length} rule${startable.length === 1 ? '' : 's'} can start from town. They may hold secrets of a part, so ref view --all lists them. Read them only if the hooks don't say how to begin.`);
    }
    for (const l of out) show(ctx, l);
    return;
  }
  const here = view.location;
  const dungeonId = ctx.options.dungeon ?? here.dungeon_id;
  if (!dungeonId) {
    throw new UserError(`The party is in town, so say which part: ref view --dungeon <id> --level <n>. The parts: ${dungeons.map((d) => d.id).join(', ')}.`);
  }
  const dungeon = dungeons.find((d) => d.id === dungeonId);
  if (!dungeon) throw new UserError(`No part "${dungeonId}". The parts: ${dungeons.map((d) => d.id).join(', ')}.`);
  const onThisPart = here.kind === 'dungeon' && here.dungeon_id === dungeon.id;
  const levelNumber = ctx.options.level !== undefined && ctx.options.level !== true ? Number(ctx.options.level) : onThisPart ? here.level_number : 1;
  const position = onThisPart ? here.position : null;
  const wantLevel = ctx.options.level;
  if (ctx.options.cell) {
    // Any cell the party has seen: the key for its area and what stands on it, without the rest of the level.
    const cell = parseCell(ctx.options.cell);
    const seenLevel = (view.explored ?? []).find((e) => e.dungeon_id === dungeon.id && e.level_number === levelNumber);
    if (!seenLevel || !(seenLevel.cells ?? []).some(([x, y]) => x === cell[0] && y === cell[1])) {
      throw new UserError(`The party hasn't seen (${cell.join(', ')}) on ${dungeon.name}, level ${levelNumber}, so there is no key to show for it. ref view --level shows the whole level.`);
    }
    const level = dungeon.levels.find((l) => l.number === levelNumber);
    out.push(`The key for (${cell.join(', ')}) on ${dungeon.name}, level ${levelNumber}:`, ...cellKey(ctx, level, dungeon, cell, adv.triggers ?? []));
  } else if (wantLevel === undefined && !ctx.options.allLevels) {
    const level = dungeon.levels.find((l) => l.number === levelNumber);
    const area = areaAt(level, position[0], position[1]);
    out.push(`The party is at (${position.join(', ')}) on ${dungeon.name}, level ${levelNumber}. The whole level's key is: ref view --level (it holds every secret of the level).`);
    if (!area) out.push('The party is in a passage, outside every keyed area.');
    else out.push(...areaKey(ctx, area, adv.triggers ?? [], dungeon.id, levelNumber));
    for (const f of level.features ?? []) if (f.cell && f.cell[0] === position[0] && f.cell[1] === position[1]) out.push(...featureLines(f));
    // The party's own area only. A prompt filed on a one-cell area or a feature beside the party is invisible from the room, and
    // the area that holds a feature one step away is the next room's key, which a referee doesn't read before the party gets
    // there. --near shows each such feature's key and the key of the area that holds it.
    const viewLevel = currentLevel(view);
    const shown = new Set([area?.id].filter(Boolean));
    const near = otherFeatures(view, viewLevel, position, 1);
    if (ctx.options.near) {
      for (const row of near) {
        const found = snapshotFeature(level, row.feature);
        if (!found) continue;
        out.push(`Next to the party (${offsetWords(position, row.feature.cell)}), a feature on the map:`, ...featureLines(found));
        const holder = areaAt(level, row.feature.cell[0], row.feature.cell[1]);
        if (holder && !shown.has(holder.id)) {
          shown.add(holder.id);
          out.push(`Next to the party, the area that holds it:`, ...areaKey(ctx, holder, adv.triggers ?? [], dungeon.id, levelNumber));
        }
      }
    } else if (near.length) {
      out.push(`${near.length} feature${near.length === 1 ? ' is' : 's are'} marked on the map within one step of the party, outside its area (${near.map((row) => `(${row.feature.cell.join(', ')})`).join(', ')}). Their keys, and the key of the area that holds each, are not shown here: ref view --near shows them, and ref view --cell <x>,<y> shows one cell.`);
    }
    const far = otherFeatures(view, viewLevel, position, NEARBY_STEPS).filter((row) => !near.some((n) => n.feature.id === row.feature.id));
    if (far.length) {
      out.push(`Marked on the map farther than one step (ref view --cell <x>,<y> shows the key for one of these cells): ${far.map((row) => `(${row.feature.cell.join(', ')}) ${row.text}`).join(' | ')}`);
    }
  } else {
    const levels = ctx.options.allLevels ? dungeon.levels : dungeon.levels.filter((l) => l.number === levelNumber);
    if (!levels.length) throw new UserError(`${dungeon.name} has no level ${wantLevel}. Its levels: ${dungeon.levels.map((l) => l.number).join(', ')}.`);
    for (const level of levels) out.push(...levelKey(ctx, dungeon, level, adv.triggers ?? [], onThisPart && level.number === here.level_number ? position : null));
  }
  if (referee.encounter) {
    // Only the open encounter's own groups, not every monster the game has made.
    const monsters = openEncounterMonsters(referee);
    out.push('Open encounter, as the referee sees it:');
    for (const m of monsters) out.push(`  ${m.id}: ${JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k]) => /^(id|template_id|name|hp|current_hp|max_hp|hit_points|conditions|morale|alive)/.test(k))))}`);
    if (!monsters.length) out.push(`  ${JSON.stringify(referee.encounter).slice(0, 1500)}`);
  }
  for (const l of out) show(ctx, l);
}

async function refLog(ctx, rt) {
  const { store } = rt;
  const lines = store.refereeLines();
  const n = ctx.options.n;
  // --prompts keeps only what a referee is told to do: no dice behind the players' rolls, and no monsters' hit points.
  const pool = ctx.options.prompts ? lines.filter((l) => l.type === 'trigger_fired') : lines;
  const wanted = n ? pool.slice(-Number(n)) : pool.filter((l) => !l.read);
  if (!wanted.length) {
    ctx.out(`Nothing new has gone to the referee's screen since you last read it. ${pool.length} line${pool.length === 1 ? '' : 's'} in all${ctx.options.prompts ? ' that tell the referee something' : ''}; ref log -n 10 shows the last ten again.`);
  }
  for (const l of wanted) show(ctx, `[command ${l.command ?? '?'}] ${l.text}`);
  if (!ctx.options.prompts) store.markRefereeRead();
  else store.markRefereeRead(wanted.map((l) => l.i));
}

/** Send a referee command, print every line (player and referee), and keep the referee lines. */
async function refSend(ctx, rt, command, { quietScene = false } = {}) {
  const sent = await rt.send(command, { as: 'referee' });
  if (!sent.accepted) {
    rt.printRefusal(command, sent.outcome, sent.before);
    return sent;
  }
  const { player, referee } = ctx.renderer.both(sent.outcome, { before: sent.before });
  const text = (l) => `${l.text}${l.detail ? ` (${l.detail})` : ''}`;
  const players = player.map((l) => `> ${text(l)}`);
  const refs = referee.map((l) => `> [referee only] ${text(l)}`);
  const shownAll = [...players, ...refs];
  if (!shownAll.length) ctx.out('(Accepted. Nothing in the feed.)');
  shownAll.forEach((l) => show(ctx, l));
  if (referee.length) rt.store.appendRefereeLines(referee.map((l) => ({ text: text(l), type: l.type })), { clock: sent.outcome.view?.clock_rounds ?? null, command: rt.store.nextNumber(), read: true });
  rt.printHp(sent.before, sent.outcome.view);
  if (!quietScene) rt.printScene(sent.outcome.view, { commandNumber: rt.store.nextNumber() });
  return sent;
}

function flagValue(text, asString) {
  if (asString) return text;
  if (/^-?\d+$/.test(text)) return Number(text);
  if (text === 'true') return true;
  if (text === 'false') return false;
  return text;
}

export async function verbRef(ctx, slot, rest) {
  if (ctx.options.noReferee || process.env.PLAY_NO_REFEREE) {
    throw new UserError('The referee verbs are switched off for this session (--no-referee or $PLAY_NO_REFEREE). Run without it to put on the referee\'s hat.');
  }
  const [sub, ...args] = rest;
  if (!sub) return ctx.out(`ref verbs: ${REF_VERBS}`);
  if (sub === 'notes') {
    const { store: noteStore } = useSlot(ctx, slot, { readOnly: true });
    const notes = noteStore.notes();
    if (!notes.length) ctx.out('No notes yet. Write one with: ref note \'<text>\'');
    for (const n of notes) ctx.out(`#${n.n} ${formatClock(n.clock ?? 0)}${n.site ? `, ${n.site}` : ''}${n.area ? `/${n.area}` : ''}: ${n.text}`);
    return;
  }
  const { rt, store } = useSlot(ctx, slot);
  const view = await rt.getView();
  ctx.renderer.learn(view);
  const commands = [];
  const logAfter = (verb, extra = {}) => rt.logReferee({ verb: `ref ${verb}`, commands, before: view, after: extra.after ?? view, events: extra.events ?? [], noteText: extra.noteText });

  switch (sub) {
    case 'view':
      await refView(ctx, rt, view, args);
      logAfter('view');
      return;
    case 'log':
      await refLog(ctx, rt);
      logAfter('log');
      return;
    case 'flag': {
      if (args.length < 2) throw new UserError('ref flag needs a key and a value: ref flag <key> <value>');
      const command = { command_type: 'set_flag', key: args[0], value: flagValue(args.slice(1).join(' '), ctx.options.string) };
      commands.push('set_flag');
      const sent = await refSend(ctx, rt, command, { quietScene: true });
      if (sent.accepted) logAfter('flag', { after: sent.outcome.view, events: sent.outcome.events });
      else logAfter('flag');
      return;
    }
    case 'do': {
      const command = parseJsonArg(args[0], 'ref do');
      commands.push(command.command_type ?? 'unknown');
      const sent = await refSend(ctx, rt, command);
      logAfter('do', sent.accepted ? { after: sent.outcome.view, events: sent.outcome.events } : {});
      return;
    }
    case 'note': {
      const text = args.join(' ').trim();
      if (!text) throw new UserError('ref note needs text: ref note \'<reason>: <what the party committed to>\'');
      commands.push('record_note');
      const sent = await rt.send({ command_type: 'record_note', text }, { as: 'referee' });
      if (!sent.accepted) {
        rt.printRefusal({ command_type: 'record_note' }, sent.outcome, sent.before);
        return;
      }
      const entry = logAfter('note', { after: sent.outcome.view, events: sent.outcome.events, noteText: text });
      store.appendNote({ n: entry.n, clock: sent.outcome.view?.clock_rounds ?? view.clock_rounds, site: entry.siteName, area: entry.areaName, text });
      ctx.out(`Noted (command ${entry.n}): ${text}`);
      return;
    }
    case 'story': {
      const adv = store.adventure();
      const referee = await ctx.client.get(`/v1/sessions/${rt.meta.sessionId}/referee-view`);
      const site = ctx.options.site ?? args[0];
      if (site && !(adv.dungeons ?? []).some((d) => d.id === site)) throw new UserError(`No part "${site}". The parts: ${(adv.dungeons ?? []).map((d) => d.id).join(', ')}.`);
      const out = [`Flags: ${JSON.stringify(referee.flags ?? {})}`, `Fired triggers: ${JSON.stringify(referee.fired_triggers ?? [])}`];
      const shown = site ? partItems(adv, site) : { quests: adv.quests ?? [], triggers: adv.triggers ?? [] };
      if (site) out.push(`Part ${site}: ${shown.quests.length} quest${shown.quests.length === 1 ? '' : 's'} and ${shown.triggers.length} trigger${shown.triggers.length === 1 ? '' : 's'}, those that name the part and those that share a flag or a quest with them.`);
      for (const q of shown.quests) {
        out.push(`Quest ${q.id}: ${q.name}${q.concludes_adventure ? ' (ends the adventure)' : ''}`);
        for (const o of q.objectives ?? []) out.push(`  Objective ${o.id}: ${o.name}${o.hidden ? ' (hidden)' : ''}`);
        if (q.rewards) out.push(`  Rewards: ${JSON.stringify(q.rewards)}`);
      }
      for (const t of shown.triggers) out.push(...triggerLines(ctx, t));
      for (const l of out) show(ctx, l);
      logAfter('story');
      return;
    }
    case 'roll': {
      if (!args.length) throw new UserError('ref roll needs dice: ref roll 1d6 2d6+1');
      for (const expression of args) {
        commands.push('roll_dice');
        const sent = await refSend(ctx, rt, { command_type: 'roll_dice', expression }, { quietScene: true });
        if (!sent.accepted) break;
      }
      logAfter('roll');
      return;
    }
    case 'recruit': {
      const spec = parseJsonArg(args[0], 'ref recruit');
      if (spec.level !== undefined && Number(spec.level) > 1) {
        throw new UserError('"level" is a field of the party file for new. A recruit starts at level 1. To raise one, send ref do \'{"command_type":"award_xp","character_id":"<id>","amount":<xp>}\' and read the level the server reports.');
      }
      const made = await createCharacter(ctx, spec, Number(ctx.options.seed ?? spec.seed ?? 1));
      commands.push('add_member');
      const sent = await refSend(ctx, rt, { command_type: 'add_member', character: made.character });
      logAfter('recruit', sent.accepted ? { after: sent.outcome.view, events: sent.outcome.events } : {});
      return;
    }
    default:
      throw new UserError(`Unknown referee verb "${sub}". ref verbs: ${REF_VERBS}`);
  }
}
