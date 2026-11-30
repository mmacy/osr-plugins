// What every verb shares: the context, sending a command, writing the log, and printing a command's result.
import { areaAtCell, currentLevel, edgeKey, edgeState } from './geometry.mjs';
import { describeProblem } from './api.mjs';
import { buildScene, conditionChanges, hpChanges, renderScene } from './scene.mjs';
import { coinCp, commandClass, commandKind, purseCp, QUIET_EVENTS } from './stats.mjs';

export const TOOL_VERSION = '1.1.0';

/** An error whose message is for the person at the terminal. */
export class UserError extends Error {}

// Referee-only events that are bookkeeping or dice, which don't earn a cue to take the referee's hat.
const REFEREE_NOISE = new Set([
  'effect_attached', 'effect_released', 'effect_expired', 'effect_ticked', 'dice_rolled', 'detection_rolled', 'initiative_rolled',
  'surprise_rolled', 'wandering_check', 'reaction_rolled', 'morale_checked', 'saving_throw_rolled', 'hit_points_reported', 'targets_selected',
]);

const IMPERATIVE = /^(?:(?:and|then|or|so)\s+)?(?:(?:set|start|end|stop|tell|describe|ask|roll|decide|send|give|place|spawn|mark|read|let|use|choose|keep|say|call|offer|ring|make|bring|open|close|check|add|remove|move|run|play|narrate|rule|treat|apply|count|note|record|wait|show|hand|pick|begin|allow|put|take|cue|remind|warn|ensure|wake|answer|improvise|invent|award|reveal|trigger|fire)|you|the referee)\b/i;

/**
 * Whether a trigger's text for the referee asks the referee to do something. Adventure text opens with the condition ("When
 * the party enters ...,") and then says what follows (see adventure-format, who-reads-what). "the game sets ..." and "the
 * players read ..." report what has happened, and "set the flag ...", "start the fight ...", "describe ..." ask. A clause
 * that starts with an instruction verb, with "you", or with "the referee" asks; so does a clause after a comma, so the
 * condition clause doesn't hide one. Text with no such clause, such as a note on why the line is there, asks nothing.
 */
export function triggerAsksReferee(text) {
  return String(text ?? '')
    .split(/(?<=[.!?])\s+/)
    .some((sentence) => sentence.split(/,\s+/).some((clause) => IMPERATIVE.test(clause.trim())));
}

/**
 * True when a referee-only event asks the referee to do something. Only text an author wrote can: a trigger's firing text,
 * which `triggerAsksReferee` reads. Every other referee-only line is the game reporting its own work (dice, targets
 * chosen, hit points, effects, flags, trap and door states, spawns), whatever its type, so a type the tool doesn't know
 * asks nothing either.
 */
export function asksReferee(event) {
  return event.event_type === 'trigger_fired' && triggerAsksReferee(event.narrative);
}

const LEDGER_EVENT_TYPES = new Set(['adventure_xp_award', 'xp_awarded', 'quest_completed', 'location_entered', 'treasure_sold', 'character_leveled_up']);

/** The marker that ends what a referee may read aloud: "stop here" or "stop reading here". */
export const STOP_MARKER = /\bstop (?:reading )?here\b/i;

/** Cut a referee line at its "stop reading here" marker, back to the start of the sentence that holds it. */
export function cutAtMarker(text) {
  const found = STOP_MARKER.exec(text);
  if (!found) return { text, cut: false };
  const before = text.slice(0, found.index);
  const boundary = Math.max(before.lastIndexOf('. '), before.lastIndexOf('! '), before.lastIndexOf('? '));
  const kept = boundary >= 0 ? text.slice(0, boundary + 1) : '';
  return { text: `${kept}${kept ? ' ' : ''}[Cut here: the rest of this line is for a referee who has already chosen to read on. Add --all to read it.]`, cut: true };
}

export function findSite(view) {
  const l = view.location;
  if (!l || l.kind !== 'dungeon') return { site: 'town', siteName: 'town' };
  const name = (view.dungeons ?? []).find((d) => d.id === l.dungeon_id)?.name ?? l.dungeon_id;
  return { site: l.dungeon_id, siteName: name };
}

export function findArea(view) {
  const level = currentLevel(view);
  const p = view.location?.position;
  const area = level && p ? areaAtCell(level, p[0], p[1]) : null;
  return { area: area?.id ?? null, areaName: area?.name ?? null, level: view.location?.level_number ?? null, position: p ?? null };
}

/** The session's accepted-command bookkeeping that the log needs, from the views before and after. */
export function eventFacts(outcome, before, names) {
  const after = outcome.view ?? before;
  const events = outcome.events ?? [];
  const playerEvents = events.filter((e) => e.visibility !== 'referee');
  const deaths = events
    .filter((e) => e.event_type === 'death' && String(e.target_id).startsWith('character-'))
    .map((e) => ({ id: e.target_id, name: names.members?.[e.target_id] ?? e.target_id }));
  return {
    encounterOpened: events.some((e) => e.event_type === 'encounter_started'),
    encounterOutcomes: events.filter((e) => e.event_type === 'encounter_ended').map((e) => e.outcome),
    substantive: playerEvents.some((e) => !QUIET_EVENTS.has(e.event_type) && e.event_type !== 'location_entered'),
    deaths,
    // Coins the game itself grants (a quest's reward, a trigger's grant) are kept with the ledger's events; a purchase or a share of treasure is not.
    ledgerEvents: events.filter((e) => LEDGER_EVENT_TYPES.has(e.event_type) || (e.event_type === 'item_acquired' && e.origin === 'grant' && (e.coins_gp_value > 0 || coinCp(e.coins) > 0))),
    hp: Object.fromEntries((after.party ?? []).map((m) => [m.id, m.current_hp])),
    hpBefore: Object.fromEntries((before.party ?? []).map((m) => [m.id, m.current_hp])),
    purseDeltaCp: purseCp(after) - purseCp(before),
    clock: after.clock_rounds,
    modeAfter: after.mode,
  };
}

/** Which of a scene's text keys the players haven't read yet in this slot. Marks them read. */
export function takeNewText(store, scene) {
  const seen = store.seen();
  const fresh = scene.textKeys.filter((k) => !seen.has(k));
  if (fresh.length) {
    fresh.forEach((k) => seen.add(k));
    store.saveSeen(seen);
  }
  return fresh;
}

export function createRuntime(ctx, store, meta) {
  const { client, renderer, out } = ctx;
  const sid = meta.sessionId;
  const viewPath = `/v1/sessions/${sid}/view`;
  const adventure = () => store.adventure();
  renderer.learnAdventure(adventure());

  const rt = {
    store,
    meta,
    getView: () => client.get(viewPath),

    /** Remember the cell the party stands on and the order it first saw each area, so the map's numbers stay fixed. */
    observe(view) {
      const l = view?.location;
      if (!l || l.kind !== 'dungeon' || !l.position) return;
      const key = `${l.dungeon_id}:${l.level_number}`;
      const memory = store.memory();
      let changed = false;
      const walked = (memory.walked[key] ??= []);
      const cell = `${l.position[0]},${l.position[1]}`;
      if (!walked.includes(cell)) {
        walked.push(cell);
        changed = true;
      }
      const order = (memory.areas[key] ??= []);
      for (const area of currentLevel(view)?.areas ?? []) {
        if (!order.includes(area.id)) {
          order.push(area.id);
          changed = true;
        }
      }
      if (changed) store.saveMemory(memory);
    },

    /**
     * The doors the party has opened, forced, or walked through while open, as edge keys for each level ("dungeon:level"). Neither the
     * view nor the server remembers that: the view's door edge says only whether the door is open now. The slot's map memory keeps
     * it, from the `door` events of accepted commands. A slot from before this was kept starts from the open_door and force_door
     * commands in its log (a door that `go` opened or the party walked through before then isn't known).
     */
    openedDoors() {
      const memory = store.memory();
      if (!memory.doors) {
        memory.doors = {};
        for (const e of store.entries()) {
          if (e.kind === 'referee' || !['open_door', 'force_door'].includes(e.commandType) || !e.position || !e.command?.direction) continue;
          (memory.doors[`${e.site}:${e.level}`] ??= []).push(edgeKey(e.position[0], e.position[1], e.command.direction));
        }
        store.saveMemory(memory);
      }
      return memory.doors;
    },

    /** Remember the doors a command opened, and the open door a step went through. */
    noteDoors(command, before, outcome) {
      const l = before?.location;
      if (!l || l.kind !== 'dungeon') return;
      const key = `${l.dungeon_id}:${l.level_number}`;
      const found = [];
      for (const e of outcome.events ?? []) {
        if (e.event_type === 'door' && ['exploration.door.opened', 'exploration.door.forced'].includes(e.code) && e.direction) found.push(edgeKey(e.x, e.y, e.direction));
      }
      const after = outcome.view?.location;
      if (command.command_type === 'move_party' && after?.kind === 'dungeon' && JSON.stringify(after.position) !== JSON.stringify(l.position) && edgeState(currentLevel(before), l.position[0], l.position[1], command.direction) === 'door-open') {
        found.push(edgeKey(l.position[0], l.position[1], command.direction));
      }
      if (!found.length) return;
      const doors = rt.openedDoors();
      const list = (doors[key] ??= []);
      for (const k of found) if (!list.includes(k)) list.push(k);
      const memory = store.memory();
      memory.doors = doors;
      store.saveMemory(memory);
    },

    /** The number of the last command in the log. */
    lastNumber: () => store.nextNumber() - 1,

    /** The brief setting for this call: the flag, else the slot's default. */
    brief: () => (ctx.options.full ? false : ctx.options.brief ?? store.meta().brief ?? false),

    /** Send one command. Returns { accepted, outcome, before }. A refusal is logged apart from the log. */
    async send(command, { visibility = 'referee', as = 'player' } = {}) {
      const before = await rt.getView();
      renderer.learn(before);
      const outcome = await client.post(`/v1/sessions/${sid}/commands?include=view&visibility=${visibility}`, command);
      if (outcome.accepted) {
        rt.noteDoors(command, before, outcome);
        rt.observe(outcome.view);
      }
      if (!outcome.accepted) {
        store.appendRefused({ kind: as, commandType: command.command_type, command, ...findSite(before), ...findArea(before), rejections: outcome.rejections });
      }
      return { accepted: outcome.accepted, outcome, before };
    },

    /** Add one entry to the log for an accepted player command, and mark its new text as read. */
    logPlayer({ command, before, outcome, via, cells, attempts, newText }) {
      const type = command.command_type;
      const inTown = before.location?.kind === 'town';
      const facts = eventFacts(outcome, before, renderer.names);
      const moved = JSON.stringify(before.location?.position) !== JSON.stringify(outcome.view?.location?.position) || before.location?.level_number !== outcome.view?.location?.level_number;
      const stepped = cells ?? (['move_party', 'use_stairs', 'enter_dungeon'].includes(type) && (moved || type !== 'move_party') ? 1 : 0);
      return store.append({
        kind: commandKind(type, { inTown }),
        class: commandClass(type),
        commandType: type,
        command,
        ...findSite(before),
        ...findArea(before),
        cells: stepped,
        newText: newText.length > 0,
        newTextKeys: newText.length,
        via: via ?? null,
        attempts: attempts ?? 1,
        referee: false,
        ...facts,
      });
    },

    /** Add one entry for a referee verb: one occasion, with the commands it sent. */
    logReferee({ verb, commands = [], before, after, events = [], noteText, outcomes = [] }) {
      const facts = eventFacts({ events, view: after }, before ?? after ?? {}, renderer.names);
      return store.append({
        kind: 'referee',
        class: 'referee',
        verb,
        commandType: commands[0] ?? verb,
        commands,
        noteText,
        ...findSite(before ?? after ?? {}),
        ...findArea(before ?? after ?? {}),
        cells: 0,
        newText: false,
        referee: true,
        ...facts,
      });
    },

    /** Print the refusal of a command: the wording, the server's reason, and what to do next. */
    printRefusal(command, outcome, before) {
      const sentences = renderer.refusal(outcome, outcome.view ?? before);
      out(`REFUSED: ${sentences.join(' ')}`);
      for (const r of outcome.rejections ?? []) out(`  Server reason: ${r.code} ${JSON.stringify(r.params ?? {})}`);
      const type = command.command_type;
      const wrongMode = (outcome.rejections ?? []).some((r) => r.code === 'session.command.wrong_mode');
      out(wrongMode ? '  Next: run `help` to see which commands are legal now.' : `  Next: \`help ${type}\` lists its fields, and \`look\` shows the scene.`);
    },

    /**
     * Print a command's feed and keep the referee-only lines. Returns the player lines.
     * `quietIfEmpty` leaves out the line that says the feed was empty.
     */
    printFeed({ outcome, before, label = '>', quietIfEmpty = false, command = null }) {
      const { player, all, referee } = renderer.both(outcome, { before });
      for (const line of player) out(`${label} ${line.text}${line.detail ? ` (${line.detail})` : ''}`);
      const hidden = referee.map((l) => ({ text: `${l.text}${l.detail ? ` (${l.detail})` : ''}`, type: l.type }));
      if (!player.length && !quietIfEmpty) {
        out(
          hidden.length
            ? `(Nothing new in the feed for the players. ${hidden.length} line${hidden.length === 1 ? '' : 's'} went to the referee's screen only.)`
            : '(Nothing new in the feed.)',
        );
      }
      // A battle opened by a free round numbers that round, so the first round the players declare isn't round 1.
      const rounds = (outcome.events ?? []).filter((e) => e.event_type === 'battle_round').map((e) => e.round);
      if (command?.command_type === 'engage_battle' && rounds.length) {
        out(`  (Round ${Math.max(...rounds)} was played when the battle opened, a round of surprise. The first round you declare is round ${Math.max(...rounds) + 1}.)`);
      }
      if (hidden.length) {
        store.appendRefereeLines(hidden, { clock: outcome.view?.clock_rounds ?? null, command: store.nextNumber() - 1 });
        const told = (outcome.events ?? []).filter((e) => e.visibility === 'referee' && !REFEREE_NOISE.has(e.event_type));
        const cue = told.length;
        const asks = told.filter(asksReferee).length;
        const plural = (n, one, many) => (n === 1 ? one : many);
        if (cue && !asks) out(`  (${cue} new line${plural(cue, '', 's')} on the referee's screen only: nothing for a referee to do. ${plural(cue, 'It reports', 'They report')} what the game has already done.)`);
        else if (cue && player.length) out(`  (${cue} new line${plural(cue, '', 's')} on the referee's screen only; ${asks} ${plural(asks, 'asks', 'ask')} the referee to do something. Read ${plural(cue, 'it', 'them')} under the referee's hat with: ref log --prompts)`);
        else if (cue) out(`  (${cue} ${plural(cue, 'line', 'lines')} on the referee's screen only; ${asks} ${plural(asks, 'asks', 'ask')} the referee to do something. Read ${plural(cue, 'it', 'them')} under the referee's hat with: ref log --prompts)`);
      }
      void all;
      return { player, hidden };
    },

    /** The text keys this view would print, for a log entry made before the scene is drawn. */
    sceneFor(view, opts = {}) {
      return buildScene(view, { adventure: adventure(), ...opts });
    },

    /** Print the scene, in full or brief, and remember what was printed. */
    printScene(view, { map = false, mapFeatures = false, brief = rt.brief(), hpLine = true, commandNumber = rt.lastNumber() } = {}) {
      rt.observe(view);
      const scene = buildScene(view, { adventure: adventure(), map, mapFeatures, memory: store.memory(), commandNumber });
      const prev = brief ? store.lastScene() : null;
      const { lines, snapshot } = renderScene(scene, { brief, prev, hpLine });
      for (const l of lines) out(l);
      store.saveLastScene(snapshot);
      return scene;
    },

    /** Print what changed in hit points, and in conditions, each under its own label. */
    printHp(before, after) {
      for (const change of hpChanges(before, after)) out(`  Hit points: ${change}.`);
      for (const change of conditionChanges(before, after)) out(`  Condition: ${change}.`);
    },
  };
  return rt;
}

export { describeProblem };
