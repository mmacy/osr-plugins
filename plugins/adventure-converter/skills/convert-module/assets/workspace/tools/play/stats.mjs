// Counts and the ledger, computed from a slot's command log. Pure functions: they take log entries.
import { clockParts } from './geometry.mjs';

// Walk: moving, turning, stairs, travel. Act: doors, listening, searching, treasure, encounter commands, battle
// rounds, casting, using an item. Upkeep: light, rest, equipment, giving, dropping, reordering, buying.
const WALK = new Set(['move_party', 'turn_party', 'use_stairs', 'enter_dungeon', 'travel_to_town', 'go']);
const FIGHT = new Set(['engage_battle', 'parley', 'evade', 'wait', 'turn_undead', 'resolve_battle_round']);
const ACT = new Set([
  'open_door', 'close_door', 'force_door', 'wedge_door', 'listen_at_door', 'pick_lock', 'search', 'inspect_treasure',
  'remove_treasure_trap', 'take_treasure', 'cast_spell', 'use_item', ...FIGHT,
]);

/** The class a command type counts under: walk, act, or upkeep. */
export function commandClass(type) {
  if (WALK.has(type)) return 'walk';
  if (ACT.has(type)) return 'act';
  return 'upkeep';
}

/** The kind a command counts under: moving, acting, fighting, town, or referee. */
export function commandKind(type, { inTown = false, referee = false } = {}) {
  if (referee) return 'referee';
  if (inTown) return 'town';
  if (FIGHT.has(type)) return 'fighting';
  if (WALK.has(type)) return 'moving';
  return 'acting';
}

/** Event types that a player reads as part of moving or looking after the party's kit, which don't count as substance. */
export const QUIET_EVENTS = new Set([
  'party_moved', 'light', 'rested', 'wandering_check', 'provisions', 'hit_points_reported', 'items_given', 'items_dropped',
  'party_reordered', 'spells_memorized', 'item_acquired', 'time_advanced', 'fatigue', 'detection_rolled', 'dice_rolled', 'door',
]);

const COIN_CP = { pp: 500, gp: 100, ep: 50, sp: 10, cp: 1 };

/** The value of a coins object ({pp, gp, ep, sp, cp}), in copper pieces. */
export function coinCp(coins) {
  return Object.entries(coins ?? {}).reduce((sum, [coin, count]) => sum + (COIN_CP[coin] ?? 0) * (count ?? 0), 0);
}

/** The value of every member's purse, in copper pieces, from a player view. */
export function purseCp(view) {
  let total = 0;
  for (const m of view?.party ?? []) {
    for (const [coin, count] of Object.entries(m.inventory?.purse ?? {})) total += (COIN_CP[coin] ?? 0) * (count ?? 0);
  }
  return total;
}

const gp = (cp) => (cp % 100 === 0 ? String(cp / 100) : (cp / 100).toFixed(1));

/** The reason a referee occasion opened, from the `ref note` that opens it. */
export function occasionClass(text) {
  const word = String(text ?? '').trim().toLowerCase().match(/^([a-z]+)/)?.[1];
  return ['start', 'key', 'stuck', 'ruling', 'voice', 'audit'].includes(word) ? word : 'unclassed';
}

/** Group the log into referee occasions: runs of referee entries with no player command between them. */
export function occasions(entries) {
  const runs = [];
  let run = null;
  for (const entry of entries) {
    if (entry.kind === 'referee') {
      if (!run) {
        run = { first: entry.n, last: entry.n, site: entry.site, commands: 0, verbs: [], note: null };
        runs.push(run);
      }
      run.last = entry.n;
      run.commands += (entry.commands ?? []).length;
      run.verbs.push(entry.verb);
      if (run.note === null && entry.verb === 'ref note') run.note = entry.noteText ?? '';
    } else run = null;
  }
  return runs.map((r) => ({ ...r, class: occasionClass(r.note) }));
}

/** The longest run of player commands that printed nothing but quiet lines and no new text. */
function longestEmptyRun(player) {
  let best = { commands: 0, steps: 0, from: null, to: null };
  let current = { commands: 0, steps: 0, from: null, to: null };
  for (const e of player) {
    const empty = !e.newText && !e.encounterOpened && !e.substantive;
    if (empty) {
      if (!current.commands) current.from = e.n;
      current.commands += 1;
      current.steps += e.cells ?? 0;
      current.to = e.n;
      if (current.commands > best.commands) best = { ...current };
    } else current = { commands: 0, steps: 0, from: null, to: null };
  }
  return best;
}

/**
 * Fights: the battle rounds of one encounter. A fight is closed when its encounter ends, the party leaves the fight and the
 * chase, or a new encounter opens. A chase that interrupts a battle (mode `encounter`) doesn't close it, so the rounds
 * before and after the chase are one fight.
 */
function fights(entries) {
  const result = [];
  let open = null;
  for (const e of entries) {
    if (open && e.encounterOpened && e.commandType !== 'resolve_battle_round') open = null;
    if (e.commandType === 'resolve_battle_round' && e.kind !== 'referee') {
      if (!open) {
        open = { first: e.n, rounds: 0, startHp: { ...(e.hpBefore ?? {}) }, atOne: new Set(), chased: false };
        result.push(open);
      }
      open.rounds += 1;
      for (const [id, hp] of Object.entries(e.hp ?? {})) if (hp === 1 && (open.startHp[id] ?? 0) > 1) open.atOne.add(id);
    }
    if (open && e.modeAfter === 'encounter') open.chased = true;
    if (open && ((e.encounterOutcomes ?? []).length || ['exploring', 'game_over', 'victory', 'town'].includes(e.modeAfter))) open = null;
  }
  return result;
}

/** How an encounter ended, in words, from the engine's outcome and who ended it. The engine's outcomes `parley` and `departed` come only from the referee's end_encounter. */
export function endingName(outcome, byReferee) {
  if (byReferee) return `closed by the referee (${outcome})`;
  return { victory: 'fought', evaded: 'evaded', escaped: 'evaded (escaped a chase)', turned: 'turned' }[outcome] ?? outcome;
}

/** How many referee occasions the log holds: runs of referee entries with no player command between them. */
export function occasionCount(entries) {
  return occasions(entries).length;
}

/** The counts `log --counts` prints, per site, from the log's entries and the refused commands. Names follow the playtest measurement file. */
export function computeCounts(entries, refused = []) {
  const refusedList = Array.isArray(refused) ? refused : [];
  const sites = [...new Set([...entries.map((e) => e.site ?? 'unknown'), ...refusedList.map((e) => e.site ?? 'unknown')])];
  const rows = [];
  for (const site of sites) {
    const inSite = entries.filter((e) => (e.site ?? 'unknown') === site);
    const player = inSite.filter((e) => e.kind !== 'referee');
    const kinds = {};
    const classes = { walk: 0, act: 0, upkeep: 0 };
    for (const e of player) {
      kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
      classes[e.class] = (classes[e.class] ?? 0) + 1;
    }
    const fightList = fights(inSite);
    const occ = occasions(entries).filter((o) => o.site === site);
    const refereeCommands = occ.reduce((sum, o) => sum + o.commands, 0);
    const occByClass = {};
    for (const o of occ) occByClass[o.class] = (occByClass[o.class] ?? 0) + 1;
    const load = (occByClass.stuck ?? 0) + (occByClass.ruling ?? 0) + (occByClass.voice ?? 0);
    const endings = {};
    for (const e of inSite) for (const outcome of e.encounterOutcomes ?? []) {
      const name = endingName(outcome, e.kind === 'referee');
      endings[name] = (endings[name] ?? 0) + 1;
    }
    // Every encounter that opened counts, the referee's (a spawn) as well as the ones a step opened.
    const opened = inSite.filter((e) => e.encounterOpened).length;
    const ended = Object.values(endings).reduce((a, b) => a + b, 0);
    const firstAt = player.findIndex((e) => e.encounterOpened || e.newText);
    rows.push({
      site,
      commands: player.length,
      steps: player.reduce((sum, e) => sum + (e.cells ?? 0), 0),
      classes,
      kinds,
      newTextCommands: player.filter((e) => e.newText).length,
      longestEmptyRun: longestEmptyRun(player),
      toFirstEncounterOrNewText: firstAt < 0 ? null : { commands: firstAt + 1, number: player[firstAt].n },
      encounters: opened,
      encounterEndings: endings,
      encountersOpenNow: Math.max(0, opened - ended),
      fights: fightList.map((f) => ({ first: f.first, rounds: f.rounds, chased: f.chased })),
      deaths: player.flatMap((e) => (e.deaths ?? []).map((d) => ({ n: e.n, name: d.name }))),
      woundedToOne: fightList.reduce((sum, f) => sum + f.atOne.size, 0),
      hatOccasions: occByClass,
      refereeOccasions: occ.length,
      refereeCommands,
      refereeLoadPer100: player.length ? Math.round((load / player.length) * 1000) / 10 : null,
      refusals: refusedList.filter((e) => (e.site ?? 'unknown') === site).length,
    });
  }
  return { rows, refusals: refusedList.length, occasions: occasionCount(entries) };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function formatCounts(counts) {
  const out = [];
  for (const r of counts.rows) {
    out.push(r.site === 'town' ? 'In town' : `Part: ${r.site}`);
    out.push(`  Commands: ${r.commands}` + (r.site === 'town' ? ' (town commands, counted on their own line)' : ''));
    out.push(`  Steps: ${r.steps}`);
    out.push(`  Walk, act, upkeep: ${r.classes.walk}, ${r.classes.act}, ${r.classes.upkeep}`);
    out.push(`  By kind: moving ${r.kinds.moving ?? 0}, acting ${r.kinds.acting ?? 0}, fighting ${r.kinds.fighting ?? 0}, town ${r.kinds.town ?? 0}`);
    out.push(`  New-text commands: ${r.newTextCommands}`);
    const run = r.longestEmptyRun;
    out.push(
      `  Longest empty run: ${plural(run.commands, 'command')}, ${plural(run.steps, 'step')}` +
        (run.commands ? ` (commands ${run.from} to ${run.to}; the log can't see decision rows, so check it against yours)` : ''),
    );
    out.push(
      `  Commands to the first encounter or new text: ` +
        (r.toFirstEncounterOrNewText ? `${r.toFirstEncounterOrNewText.commands} (command ${r.toFirstEncounterOrNewText.number}; counted from the first command given at this part)` : 'none yet'),
    );
    out.push(`  Encounters opened: ${r.encounters}`);
    const endings = Object.entries(r.encounterEndings).map(([k, v]) => `${k} ${v}`);
    if (r.encountersOpenNow) endings.push(`still open ${r.encountersOpenNow}`);
    out.push(`  How encounters ended: ${endings.join(', ') || 'none'}`);
    out.push(`  Fights: ${r.fights.length}` + (r.fights.length ? ` (rounds in each: ${r.fights.map((f) => `${f.rounds}${f.chased ? ' with a chase' : ''}`).join(', ')})` : ''));
    out.push(`  Deaths: ${r.deaths.length}` + (r.deaths.length ? ` (${r.deaths.map((d) => `${d.name} at command ${d.n}`).join('; ')})` : ''));
    out.push(`  Wounded to 1: ${r.woundedToOne}`);
    const hats = Object.entries(r.hatOccasions).map(([k, v]) => `${k} ${v}`).join(', ') || 'none';
    out.push(`  Hat occasions: ${r.refereeOccasions} (${hats}), with ${r.refereeCommands} referee commands`);
    out.push(`  Referee load: ${r.refereeLoadPer100 ?? 'n/a'} per 100 commands (stuck, ruling, and voice occasions; start, key, and audit are left out)`);
    out.push(`  Refusals: ${r.refusals}`);
  }
  out.push(`All parts: ${plural(counts.occasions, 'hat occasion')}; Refusals: ${counts.refusals} commands the game refused (not in the log)`);
  return out.join('\n');
}

/** True for a log entry that is a referee's own grant_coins or grant_item: a ruling, not pay from a quest or a trigger. */
const handGrant = (e) => e.kind === 'referee' && (e.commands ?? []).some((c) => c === 'grant_coins' || c === 'grant_item');

/** One row per return to town, from the log. */
export function computeLedger(entries) {
  const rows = [];
  let from = 0;
  entries.forEach((entry, index) => {
    const events = entry.ledgerEvents ?? [];
    const returned = events.some((e) => e.event_type === 'adventure_xp_award' || (e.event_type === 'location_entered' && e.location_kind === 'town'));
    if (!returned) return;
    const slice = entries.slice(from, index + 1);
    const sinceEvents = slice.flatMap((e) => e.ledgerEvents ?? []);
    const award = sinceEvents.filter((e) => e.event_type === 'adventure_xp_award').at(-1);
    const clock = clockParts(entry.clock ?? 0);
    rows.push({
      number: rows.length + 1,
      command: entry.n,
      day: clock.day,
      time: `${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}`,
      parts: [...new Set(slice.filter((e) => e.site && e.site !== 'town').map((e) => e.siteName ?? e.site))],
      xpEach: award?.share ?? 0,
      monsterXp: award?.monster_xp ?? 0,
      treasureGp: award?.treasure_xp ?? 0,
      survivors: award?.survivors?.length ?? null,
      levels: sinceEvents.filter((e) => e.event_type === 'character_leveled_up').length,
      deaths: slice.flatMap((e) => (e.deaths ?? []).map((d) => d.name)),
      quests: sinceEvents.filter((e) => e.event_type === 'quest_completed').map((e) => e.name),
      grantedCp: 0,
      commands: slice.filter((e) => e.kind !== 'referee').length,
      refereeActions: slice.filter((e) => e.kind === 'referee').reduce((s, e) => s + (e.commands ?? []).length, 0),
      spentCp: 0,
      soldGp: 0,
      leftTown: false,
      _index: index,
    });
    // Coins granted by a quest or a trigger since the last return. A referee's own grant_coins or grant_item is a ruling, not pay, so it stays out.
    for (const e of slice) {
      if (handGrant(e)) continue;
      for (const ev of e.ledgerEvents ?? []) if (ev.event_type === 'item_acquired' && ev.origin === 'grant') rows.at(-1).grantedCp += coinCp(ev.coins);
    }
    from = index + 1;
  });
  // Coins spent in town: purse falls on commands given in town after a return, until the party leaves.
  rows.forEach((row, i) => {
    const end = rows[i + 1]?._index ?? entries.length;
    for (let j = row._index + 1; j < end; j += 1) {
      const e = entries[j];
      if (e.site === 'town' && typeof e.purseDeltaCp === 'number' && e.purseDeltaCp < 0) row.spentCp += -e.purseDeltaCp;
      if (e.site === 'town') for (const ev of e.ledgerEvents ?? []) if (ev.event_type === 'treasure_sold') row.soldGp += ev.gp_value ?? 0;
      // A quest reported in town completes after the return, so it and its pay belong to this return's row too.
      if (e.site === 'town') for (const ev of e.ledgerEvents ?? []) if (ev.event_type === 'quest_completed') row.quests.push(ev.name);
      if (e.site === 'town' && !handGrant(e)) for (const ev of e.ledgerEvents ?? []) if (ev.event_type === 'item_acquired' && ev.origin === 'grant') row.grantedCp += coinCp(ev.coins);
      if (e.commandType === 'enter_dungeon') row.leftTown = true;
    }
  });
  return rows.map(({ _index, ...row }) => row);
}

export function formatLedger(rows) {
  const header = 'Return | Day | Parts | XP each | Coins in (gp) | Coins spent (gp) | Deaths | Quests | Commands | Referee actions';
  if (!rows.length) return `${header}\n(no returns to town yet)`;
  const lines = [header];
  for (const r of rows) {
    lines.push(
      [
        `#${r.number} (command ${r.command})`,
        `${r.day} ${r.time}`,
        r.parts.join(', ') || 'none',
        `${r.xpEach} (monsters ${r.monsterXp}, treasure ${r.treasureGp}${r.survivors != null ? `, ${r.survivors} survivors` : ''})`,
        `${r.treasureGp} treasure${r.grantedCp ? `, ${gp(r.grantedCp)} granted by a quest or trigger` : ''}${r.soldGp ? `, ${r.soldGp} sold` : ''}`,
        `${gp(r.spentCp)}${r.leftTown ? '' : ' so far'}`,
        r.deaths.length ? r.deaths.join(', ') : 'none',
        r.quests.length ? r.quests.join(', ') : 'none',
        r.commands,
        r.refereeActions,
      ].join(' | '),
    );
  }
  return lines.join('\n');
}
