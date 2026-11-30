#!/usr/bin/env node
// Check an adventure document by playing it through a bxapi server as a scripted party.
//
// Derived from adventures/tools/check.mjs in mmacy/bxvtt (https://github.com/mmacy/bxvtt), which is
// MIT licensed. The original fails or hangs on several things a converted module needs, and
// mmacy/bxvtt#103 lists them. Each change from the original is marked "Local change" below:
//   1. a watchdog stops the whole run, and a time limit stops one check
//   2. a flag that no trigger sets is set as the referee would set it, with a note
//   3. flags that set each other in a ring are followed once (the loop guard)
//   4. the simplest trigger that sets a flag is tried first
//   5. an item that only a trigger gives, or that nothing gives, can still be acquired
//   6. the party can harm a monster that only magic harms, and has more hit points
//   7. a monster with no keyed area is spawned at a site, because nothing spawns in town
//   8. --only and --site run part of the checks, and each section prints its time
//   9. a quest only the referee starts, and a trigger on any write to a flag, are checked
//  10. a quest that completes on any one objective reports which objective completed it
//  11. (osrlib 2.18.0) a count moved by increment_flag and tested by flag_at_least is reached by
//      making its incrementing triggers fire, a negated flag condition is left alone, a quest with
//      no activation that the session starts active needs no referee, and a template keyed in
//      several areas is fought in an area not yet fought
//  12. (osrlib 2.18.0) the party carries flasks of oil and throws them at a monster that only fire
//      harms, as a party at the table would
//  13. with "referee": "none" in workspace.json, every act the checker takes as the referee (a flag
//      set, an item given, a monster spawned, a quest started) fails the trigger or quest
import { readFileSync, existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { DIRECTIONS, carvedCells, edgeOf, opposite, renderLevel, step } from './lib.mjs';
import { ROOT, at, cli, fail, noReferee, serverUrl, shortHash, shown } from './workspace.mjs';

const USAGE = `
Usage: node tools/check.mjs <file> [--no-maps] [--only <id prefix>[,<id prefix>...]] [--site <name>] [--url <server>]

Validates the document, checks that every area can be reached, uploads it, and plays it: every
transition, every keyed encounter, every trigger, and every quest, each in a game of its own with a
strong generated party. It sets a flag that only a referee sets as the referee would, and prints a
note when it does. It deletes the games and the adventure it made. Exit status 0 means every check
passed, 1 means a check failed, and 2 means the watchdog stopped the run.

  --no-maps        Don't draw the levels.
  --only <ids>     Play only the triggers and quests whose ids start with one of these prefixes,
                   and skip the transitions and encounters. Use it after a change to one trigger.
  --site <name>    Play only the part with that name, in a document built from several parts.
  --url <server>   The bxapi server. Default: $BXAPI_URL, then http://127.0.0.1:8651.

Environment:
  CHECK_MINUTES        The watchdog: the run stops itself after this many minutes. Default 25.
  CHECK_ITEM_SECONDS   The time limit for one trigger or quest. Default 180.
  CHECK_HP             The hit points of each character of the test party. Default 600.
  CHECK_WEAPON         The magic weapon the first fighter is given. Default sword_plus_1.
  CHECK_SEED           The seed of every game. Default 20261121.

A full run opens one game for each trigger and quest and takes minutes. Run it through
tools/heavy.sh, so that two runs on one machine don't starve each other. A change to text alone
needs no run: tools/build.mjs validates and lints, and tools/dump-text.mjs shows the text.
`;

const { options, args } = cli(USAGE, { url: 'value', 'no-maps': 'flag', only: 'value', site: 'value' });
if (args.length !== 1) fail(`give one adventure file, such as .build/example.json. Run with --help for the usage.`);
const target = resolve(args[0]);
if (!existsSync(target)) fail(`${args[0]} doesn't exist. Build it first with \`node tools/build.mjs\` or \`node tools/build.mjs --site <name>\`.`);
const baseUrl = serverUrl(options);
const showMaps = !options['no-maps'];
const onlyPrefixes = options.only ? options.only.split(',').filter(Boolean) : null;
const hitPoints = Number(process.env.CHECK_HP ?? 600);
const weapon = process.env.CHECK_WEAPON ?? 'sword_plus_1';
const seed = Number(process.env.CHECK_SEED ?? 20261121);
const itemSeconds = Number(process.env.CHECK_ITEM_SECONDS ?? 180);

// ---------------------------------------------------------------------------------------------
// Reporting.

let failures = 0;
// Local change 13: an adventure nobody referees fails where the checker had to act as the referee.
// The example site is the model of an adventure with a referee, so its ids (example_...) are left out.
const NO_REFEREE = noReferee();
const refereeActsFail = (id, session) => NO_REFEREE && session.refereeActs.length > 0 && !String(id).startsWith('example_');
const report = {
  section(title) {
    console.log(`\n== ${title}`);
  },
  pass(message) {
    console.log(`  ok    ${message}`);
  },
  fail(message) {
    failures += 1;
    console.log(`  FAIL  ${message}`);
  },
  note(message) {
    console.log(`  note  ${message}`);
  },
};
const started = Date.now();
const elapsed = (since) => `${((Date.now() - since) / 1000).toFixed(1)} s`;

// ---------------------------------------------------------------------------------------------
// The HTTP client.

async function request(method, path, body) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    let response;
    try {
      response = await fetch(new URL(path, baseUrl), {
        method,
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(120000),
      });
    } catch (error) {
      throw new Error(`${method} ${path} got no answer from ${baseUrl} (${error.cause?.code ?? error.name}). Is the server still running?`);
    }
    const text = await response.text();
    const json = text ? JSON.parse(text) : null;
    if (response.status === 409 && json?.code === 'session_busy') continue;
    return { status: response.status, body: json };
  }
  throw new Error(`${method} ${path}: the session stayed busy`);
}

async function mustRequest(method, path, body, expected) {
  const { status, body: json } = await request(method, path, body);
  if (status !== expected) throw new Error(`${method} ${path} returned ${status}: ${JSON.stringify(json)}`);
  return json;
}

const created = { sessions: [], adventures: [] };
async function cleanUp() {
  for (const id of created.sessions) await request('DELETE', `/v1/sessions/${id}`).catch(() => {});
  for (const id of created.adventures) await request('DELETE', `/v1/adventures/${id}`).catch(() => {});
  console.log(`\nDeleted ${created.sessions.length} games and ${created.adventures.length} uploaded adventures.`);
}

// Local change 1: the run can hold a lock that other work waits on, so it never runs on
// unattended. It stops itself after CHECK_MINUTES minutes, and deletes what it made first.
const watchdogMinutes = Number(process.env.CHECK_MINUTES ?? 25);
let stopping = false;
setTimeout(
  () => {
    stopping = true;
    console.log(`\nFAIL  the checker stopped itself after ${watchdogMinutes} minutes. The last line above shows where it was. Set CHECK_MINUTES for a longer run, or use --only or --site to run less.`);
    const giveUp = setTimeout(() => process.exit(2), 30000);
    cleanUp().finally(() => {
      clearTimeout(giveUp);
      process.exit(2);
    });
  },
  watchdogMinutes * 60 * 1000,
).unref();

// Local change 1, continued: one check may not take longer than CHECK_ITEM_SECONDS. A game whose
// check ran out of time refuses further commands, so the abandoned check stops at its next step.
async function withLimit(session, work) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => {
      session.abandoned = true;
      reject(new Error(`the check took longer than ${itemSeconds} seconds and was stopped. Set CHECK_ITEM_SECONDS for a longer limit.`));
    }, itemSeconds * 1000);
  });
  try {
    return await Promise.race([work(), limit]);
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------------------------
// Geometry from the document.

const cellKey = (dungeonId, levelNumber, [x, y]) => `${dungeonId}:${levelNumber}:${x},${y}`;
const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1];

function levelOf(adventure, dungeonId, number) {
  return adventure.dungeons.find((d) => d.id === dungeonId)?.levels.find((l) => l.number === number);
}

function areaAt(level, cell) {
  return level.areas.find((area) => area.cells.some((c) => sameCell(c, cell))) ?? null;
}

function inBounds(level, [x, y]) {
  return x >= 0 && y >= 0 && x < level.width && y < level.height;
}

function isCarved(level, cell) {
  return carvedCells(level).has(`${cell[0]},${cell[1]}`);
}

// Every way out of a cell: [kind, destination dungeon, level number, cell].
function exits(adventure, dungeonId, level, cell) {
  const out = [];
  for (const direction of DIRECTIONS) {
    const passage = level.transitions.find(
      (t) => t.kind === 'passage' && sameCell(t.position, cell) && t.side === direction,
    );
    if (passage) {
      out.push(['passage', passage.to_dungeon_id, passage.to_level_number, passage.to_position]);
      continue;
    }
    const edge = edgeOf(level, cell, direction);
    if (edge.kind === 'open' || edge.kind === 'door')
      out.push([edge.kind, dungeonId, level.number, step(cell, direction)]);
  }
  const stairs = level.transitions.find((t) => t.kind !== 'passage' && sameCell(t.position, cell));
  if (stairs) out.push([stairs.kind, stairs.to_dungeon_id, stairs.to_level_number, stairs.to_position]);
  const area = areaAt(level, cell);
  const chute = area?.trap?.effect?.transition;
  if (chute) out.push(['trap', chute.to_dungeon_id, chute.to_level_number, chute.to_position]);
  return out;
}

function staticChecks(adventure, wanted) {
  report.section('Map: reachability from each entrance');
  for (const dungeon of adventure.dungeons.filter((d) => wanted.dungeon(d.id))) {
    const entranceLevel = dungeon.levels.find((level) => level.entrance);
    if (!entranceLevel) {
      report.fail(`${dungeon.id}: no level has an entrance`);
      continue;
    }
    const seen = new Set();
    const queue = [[dungeon.id, entranceLevel.number, entranceLevel.entrance]];
    seen.add(cellKey(dungeon.id, entranceLevel.number, entranceLevel.entrance));
    while (queue.length) {
      const [dungeonId, levelNumber, cell] = queue.shift();
      const level = levelOf(adventure, dungeonId, levelNumber);
      if (!level) continue;
      for (const [, toDungeon, toLevel, toCell] of exits(adventure, dungeonId, level, cell)) {
        const id = cellKey(toDungeon, toLevel, toCell);
        if (!seen.has(id)) {
          seen.add(id);
          queue.push([toDungeon, toLevel, toCell]);
        }
      }
    }
    for (const level of dungeon.levels) {
      const unreachable = level.areas.filter(
        (area) => !area.cells.some((cell) => seen.has(cellKey(dungeon.id, level.number, cell))),
      );
      const carved = [...carvedCells(level)].filter((k) => !seen.has(`${dungeon.id}:${level.number}:${k}`));
      if (unreachable.length) {
        report.fail(
          `${dungeon.id} level ${level.number}: unreachable areas ${unreachable.map((a) => a.id).join(', ')}`,
        );
      } else {
        report.pass(`${dungeon.id} level ${level.number}: all ${level.areas.length} areas are reachable`);
      }
      if (carved.length)
        report.note(`${dungeon.id} level ${level.number}: unreachable cells ${carved.join(' ')}`);
    }
  }

  report.section('Map: doors and transitions');
  for (const dungeon of adventure.dungeons.filter((d) => wanted.dungeon(d.id))) {
    for (const level of dungeon.levels) {
      const where = `${dungeon.id} level ${level.number}`;
      const doors = Object.values(level.edges).filter((edge) => edge.kind === 'door');
      const kinds = {
        secret: doors.filter((e) => e.door.kind === 'secret').length,
        locked: doors.filter((e) => e.door.locked).length,
        stuck: doors.filter((e) => e.door.stuck).length,
        gated: doors.filter((e) => e.door.requires).length,
        open: doors.filter((e) => e.door.starts_open).length,
      };
      report.note(
        `${where}: ${level.areas.length} areas, ${doors.length} doors (${Object.entries(kinds)
          .map(([k, n]) => `${n} ${k}`)
          .join(', ')}), ${level.transitions.length} transitions`,
      );
      const chutes = level.areas
        .filter((area) => area.trap?.effect?.transition)
        .map((area) => ({ ...area.trap.effect.transition, from: `trap in ${area.id}` }));
      for (const transition of [...level.transitions, ...chutes]) {
        const destination = levelOf(adventure, transition.to_dungeon_id, transition.to_level_number);
        const label =
          `${where}: ${transition.kind} at (${transition.position}) ${transition.from ?? ''}`.trim();
        if (!destination || !inBounds(destination, transition.to_position)) {
          report.fail(`${label} leads off the map`);
        } else if (!isCarved(destination, transition.to_position)) {
          report.fail(`${label} lands on solid rock at (${transition.to_position})`);
        } else {
          const back = destination.transitions.some(
            (t) =>
              t.to_dungeon_id === dungeon.id &&
              t.to_level_number === level.number &&
              sameCell(t.position, transition.to_position),
          );
          report.pass(
            `${label} lands on ${transition.to_dungeon_id} level ${transition.to_level_number} (${transition.to_position})${back ? '' : ', one way'}`,
          );
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Play.

class Session {
  constructor(adventure, id) {
    this.adventure = adventure;
    this.id = id;
    this.view = null;
    this.mode = 'town';
    this.notes = [];
    // Local change 13: what the checker did as the referee, which no referee does when there is none.
    this.refereeActs = [];
    this.abandoned = false;
    // Local change 11: the keyed areas this game has fought to the end.
    this.fought = new Set();
  }

  // A note on something the checker did as the referee would.
  actedAsReferee(text) {
    this.notes.push(text);
    this.refereeActs.push(text);
  }

  async command(body) {
    if (this.abandoned || stopping) throw new Error('the check was stopped');
    const outcome = await mustRequest(
      'POST',
      `/v1/sessions/${this.id}/commands?include=view&visibility=referee`,
      body,
      200,
    );
    this.view = outcome.view;
    this.mode = outcome.mode;
    for (const event of outcome.events) {
      if (event.code === 'session.note.recorded') this.notes.push(event.text);
    }
    return outcome;
  }

  async must(body, what) {
    const outcome = await this.command(body);
    if (!outcome.accepted) {
      throw new Error(`${what ?? body.command_type} was refused: ${JSON.stringify(outcome.rejections)}`);
    }
    return outcome;
  }

  async referee() {
    return mustRequest('GET', `/v1/sessions/${this.id}/referee-view`, undefined, 200);
  }

  get first() {
    return this.view.party.find((member) => !member.conditions.includes('dead')) ?? this.view.party[0];
  }

  async refresh() {
    this.view = await mustRequest('GET', `/v1/sessions/${this.id}/view`, undefined, 200);
    this.mode = this.view.mode;
  }

  // Close any open encounter, so the referee commands that move the party are legal.
  async calm() {
    if (this.mode === 'encounter' || this.mode === 'battle') {
      await this.must({ command_type: 'end_encounter', outcome: 'departed', resolve_area: false });
    }
    if (this.mode === 'game_over') throw new Error('the party died');
    // A member who is asleep or paralysed stops the party from moving. Let time pass.
    for (let turn = 0; turn < 12; turn += 1) {
      const stuck = this.view?.party.some(
        (m) =>
          !m.conditions.includes('dead') &&
          m.conditions.some((c) => ['asleep', 'paralysed', 'entangled'].includes(c)),
      );
      if (!stuck) break;
      await this.must({ command_type: 'advance_time', n: 1, unit: 'turn' });
      if (this.mode === 'encounter' || this.mode === 'battle') {
        await this.must({ command_type: 'end_encounter', outcome: 'departed', resolve_area: false });
      }
    }
  }

  async place(dungeonId, levelNumber, position, facing = 'north') {
    await this.calm();
    const outcome = await this.must({
      command_type: 'place_party',
      location: { kind: 'dungeon', dungeon_id: dungeonId, level_number: levelNumber, position, facing },
    });
    // From osrlib 2.18.0 a placement fires the area_entered triggers of the area it lands in, and
    // one that spawns monsters opens an encounter. Close it, so the party can move on.
    await this.calm();
    return outcome;
  }

  async toTown() {
    await this.calm();
    return this.must({ command_type: 'place_party', location: { kind: 'town' } });
  }

  async openDoor(dungeonId, levelNumber, [x, y], direction) {
    return this.must({
      command_type: 'set_door_state',
      dungeon_id: dungeonId,
      level_number: levelNumber,
      x,
      y,
      direction,
      open: true,
      discovered: true,
      unlocked: true,
    });
  }

  location() {
    return this.view.location;
  }

  at(dungeonId, levelNumber, cell) {
    const location = this.location();
    return (
      location.kind === 'dungeon' &&
      location.dungeon_id === dungeonId &&
      location.level_number === levelNumber &&
      sameCell(location.position, cell)
    );
  }

  carries(itemId) {
    return this.view.party.some((member) => JSON.stringify(member.inventory).includes(`"${itemId}"`));
  }
}

let weaponNoted = false;
async function newSession(adventureId, adventure, party) {
  const info = await mustRequest('POST', '/v1/sessions', { adventure_id: adventureId, party_document: party, seed }, 201);
  const session = new Session(adventure, info.id);
  created.sessions.push(session.id);
  await session.refresh();
  // Local change 6: give the fighter a magic weapon, so the party can defeat a monster that only
  // magic harms. The engine attacks with the first wielded weapon, so the mundane sword goes first.
  // A server that has no such item leaves the party as it is, and the run says so once.
  const fighter = session.view.party[0];
  const granted = await session.command({ command_type: 'grant_item', character_id: fighter.id, item_id: weapon });
  const instanceId = granted.accepted ? granted.events.flatMap((event) => event.item_ids ?? [])[0] : null;
  if (instanceId) {
    await session.must({ command_type: 'unequip_item', character_id: fighter.id, item_id: 'sword' });
    await session.must({ command_type: 'equip_item', character_id: fighter.id, item_id: instanceId });
  }
  // Local change 12: oil for a monster that only fire harms.
  for (const member of session.view.party) {
    await session.command({ command_type: 'grant_item', character_id: member.id, item_id: 'oil_flask', quantity: 10 });
  }
  if (!instanceId && !weaponNoted) {
    weaponNoted = true;
    report.note(`the server would not give the test party the weapon ${weapon}, so a monster that only magic harms can't be defeated. Set CHECK_WEAPON to a magic weapon's id from ref/catalogs/magic-items.json.`);
  }
  return session;
}

// A party of generated first-level characters, raised to level 8 with many hit points, so that the
// checks can walk into every trap and fight every monster without the party dying.
async function generateParty(meta) {
  const kits = [
    ['fighter', ['sword', 'chainmail', 'shield'], ['sword', 'chainmail', 'shield']],
    ['cleric', ['mace', 'chainmail', 'shield', 'holy_symbol'], ['mace', 'chainmail', 'shield']],
    ['thief', ['sword', 'leather', 'thieves_tools'], ['sword', 'leather']],
    ['dwarf', ['war_hammer', 'chainmail', 'shield'], ['war_hammer', 'chainmail', 'shield']],
  ];
  const characters = [];
  for (const [classId, purchases, equip] of kits) {
    const generated = await mustRequest(
      'POST',
      '/v1/generate/character',
      {
        name: `Checker ${classId}`,
        class_id: classId,
        alignment: 'lawful',
        purchases: purchases.map((item_id) => ({ item_id })),
        equip_item_ids: equip,
        seed: 7,
      },
      200,
    );
    const character = generated.character;
    character.level = 8;
    // Local change 6: 600 hit points by default, not 150, so the party outlasts a dragon.
    character.max_hp = hitPoints;
    character.current_hp = hitPoints;
    characters.push(character);
  }
  return {
    kind: 'party',
    schema_version: meta.schema_version,
    engine_version: meta.engine_version,
    payload: { characters },
  };
}

// Fight the open encounter until it ends.
async function fight(session) {
  if (session.mode === 'encounter') await session.must({ command_type: 'engage_battle' });
  for (let round = 0; round < 80 && session.mode === 'battle'; round += 1) {
    const encounter = session.view.encounter;
    const enemy = encounter.groups.find((group) => group.count > 0 && !group.fled) ?? encounter.groups[0];
    const rates = Object.fromEntries(session.view.party.map((m) => [m.id, m.encounter_rate_feet]));
    const declare = (id) => {
      if (enemy.front_rank.includes(id))
        return { character_id: id, action: 'attack', target_group_id: enemy.id };
      const distance = enemy.member_distance_feet[id] ?? 999;
      if (distance <= rates[id] + 5) {
        return { character_id: id, action: 'attack', target_group_id: enemy.id, move: 'close' };
      }
      return { character_id: id, action: 'move', move: 'close', target_group_id: enemy.id };
    };
    // Local change 12: a monster only fire harms takes thrown oil from everyone.
    // The group view names the family, not the template.
    const template = session.adventure.monsters.find((m) => m.id === enemy.template_id || (enemy.family_id && m.family_id === enemy.family_id));
    const harmedBy = template?.defenses?.harmed_only_by ?? [];
    const fireOnly = harmedBy.includes('fire') && !harmedBy.includes('magic');
    const burn = (id) => ({ character_id: id, action: 'use_item', item_id: 'oil_flask', target_group_id: enemy.id });
    let declarations = encounter.declarers.map(fireOnly ? burn : declare);
    let outcome = await session.command({ command_type: 'resolve_battle_round', declarations });
    if (!outcome.accepted) {
      const refused = new Set(outcome.rejections.map((r) => r.params?.character).filter(Boolean));
      declarations = declarations.map((d) =>
        refused.size === 0 || refused.has(d.character_id)
          ? { character_id: d.character_id, action: 'hold' }
          : d,
      );
      outcome = await session.command({ command_type: 'resolve_battle_round', declarations });
      if (!outcome.accepted)
        throw new Error(`a battle round was refused: ${JSON.stringify(outcome.rejections)}`);
    }
  }
  if (session.mode === 'battle') throw new Error('the battle did not end in 80 rounds');
  if (session.mode === 'game_over') throw new Error('the party died in battle. Set CHECK_HP higher if the fight is meant to be winnable.');
}

// Find a way into an area from a cell outside it: [outside cell, direction into the area, edge].
function approaches(level, area) {
  const out = [];
  for (const cell of area.cells) {
    for (const direction of DIRECTIONS) {
      const outside = step(cell, direction);
      if (!inBounds(level, outside) || areaAt(level, outside) === area) continue;
      const edge = edgeOf(level, cell, direction);
      if (edge.kind === 'open' || edge.kind === 'door') out.push([outside, opposite(direction), edge]);
    }
  }
  return out.sort(([, , a], [, , b]) => (a.kind === 'open' ? 0 : 1) - (b.kind === 'open' ? 0 : 1));
}

// Walk the party into an area from outside, so the engine runs its arrival checks.
// `conditions` are the flag conditions the caller made hold for a trigger on the area's entry.
async function enterArea(session, dungeonId, level, area, conditions = []) {
  const [way] = approaches(level, area);
  if (way) {
    const [outside, direction, edge] = way;
    await session.place(dungeonId, level.number, outside, direction);
    if (edge.kind === 'door') await session.openDoor(dungeonId, level.number, outside, direction);
    // From osrlib 2.18.0 the placement fires the triggers of the area beside this one, and one of
    // them can change a flag the caller set (a prowling monster met next door). Set it back.
    const flags = conditions.length > 0 ? (await session.referee()).flags : {};
    for (const condition of conditions) {
      if (condition.condition_type !== 'flag_equals' || condition.negate || flags[condition.key] === condition.value) continue;
      session.notes.push(
        `flag ${condition.key} no longer held after the party was placed beside ${area.id}: the checker set it to ${JSON.stringify(condition.value)} again`,
      );
      await session.must({ command_type: 'set_flag', key: condition.key, value: condition.value });
    }
    return session.must({ command_type: 'move_party', direction }, `the move into ${area.id}`);
  }
  // No neighbouring cell: arrive by a transition that lands in the area.
  for (const dungeon of session.adventure.dungeons) {
    for (const from of dungeon.levels) {
      for (const transition of from.transitions) {
        if (
          transition.to_dungeon_id === dungeonId &&
          transition.to_level_number === level.number &&
          area.cells.some((cell) => sameCell(cell, transition.to_position))
        ) {
          return takeTransition(session, dungeon.id, from, transition);
        }
      }
    }
  }
  throw new Error(`no way into area ${area.id}`);
}

async function satisfyGate(session, gate) {
  if (!gate) return;
  const condition = gate.condition;
  if (condition.condition_type === 'has_item') {
    await session.must({
      command_type: 'grant_item',
      character_id: session.first.id,
      item_id: condition.item_id,
    });
  } else if (condition.condition_type === 'flag_equals') {
    await satisfyFlag(session, condition.key, condition.value);
  }
}

async function takeTransition(session, dungeonId, level, transition) {
  await session.place(dungeonId, level.number, transition.position, transition.side ?? 'north');
  await satisfyGate(session, transition.requires);
  await session.place(dungeonId, level.number, transition.position, transition.side ?? 'north');
  if (transition.kind === 'passage') {
    return session.must({ command_type: 'move_party', direction: transition.side }, 'the passage');
  }
  return session.must({ command_type: 'use_stairs' }, `the ${transition.kind}`);
}

function findArea(adventure, dungeonId, levelNumber, areaId) {
  const level = levelOf(adventure, dungeonId, levelNumber);
  const area = level?.areas.find((a) => a.id === areaId);
  if (!area) throw new Error(`the adventure has no area ${dungeonId}/${levelNumber}/${areaId}`);
  return [level, area];
}

// Local change 3, the loop guard: flags can set each other in a ring, such as a counter that wraps
// from its last value to its first. `settersInProgress` holds the triggers this function is already
// trying to fire, so a ring is followed once and then another setter is tried.
const settersInProgress = new Set();

// Local change 11: the triggers that add to a count.
function incrementers(adventure, key) {
  return adventure.triggers.filter((t) => t.consequences.some((c) => c.command_type === 'increment_flag' && c.key === key));
}

// Local change 11: make a count reach `target`, exactly when `exact` is set, by making the triggers
// that increment it fire. A setter whose event no longer adds to the count is dropped.
async function satisfyCount(session, key, target, exact) {
  const read = async () => {
    const value = (await session.referee()).flags[key];
    return Number.isInteger(value) ? value : 0;
  };
  let count = await read();
  if (exact && count > target) throw new Error(`the count ${key} is already ${count}, past ${target}`);
  const setters = incrementers(session.adventure, key);
  const spent = new Set();
  while (count < target) {
    const setter = setters.find((t) => !spent.has(t.id) && !settersInProgress.has(t.id));
    if (!setter) throw new Error(`the count ${key} stopped at ${count}: no trigger can add to it again`);
    settersInProgress.add(setter.id);
    try {
      await satisfy(session, setter.when, setter.conditions);
    } catch (error) {
      spent.add(setter.id);
    } finally {
      settersInProgress.delete(setter.id);
    }
    await session.calm();
    const now = await read();
    if (now === count || !setter.repeatable) spent.add(setter.id);
    count = now;
  }
}

async function satisfyFlag(session, key, wantedValue) {
  if (incrementers(session.adventure, key).length > 0) {
    // A write of any value is one more increment. A whole number is a count to reach exactly.
    if (wantedValue === null || wantedValue === undefined) {
      const value = (await session.referee()).flags[key];
      return satisfyCount(session, key, (Number.isInteger(value) ? value : 0) + 1, false);
    }
    if (Number.isInteger(wantedValue)) return satisfyCount(session, key, wantedValue, true);
  }
  const referee = await session.referee();
  let value = wantedValue;
  // Local change 9: a pattern with no value matches any write. Use a value a trigger sets, or one
  // of the checker's own.
  if (value === null || value === undefined) {
    const anySetter = session.adventure.triggers.flatMap((t) => t.consequences).find((c) => c.command_type === 'set_flag' && c.key === key);
    value = anySetter?.value ?? 'checked';
  } else if (referee.flags[key] === value) {
    return;
  }
  const setters = session.adventure.triggers.filter((trigger) =>
    trigger.consequences.some((c) => c.command_type === 'set_flag' && c.key === key && c.value === value),
  );
  // Local change 4: try the simplest setter first. One that answers something the party does
  // (arriving, entering an area) comes before one that answers another flag, and one with no
  // conditions before one with some.
  const cost = (trigger) => (trigger.when.pattern_type === 'flag_set' ? 10 : 0) + trigger.conditions.length;
  const setter = setters
    .filter((trigger) => !settersInProgress.has(trigger.id))
    .sort((a, b) => cost(a) - cost(b))[0];
  // Local change 2: some flags are the referee's to set. When no trigger sets a flag, or every
  // trigger that sets it is already being tried, set it as the referee would, and say so.
  // A pattern with no value is answered by any write, so a trigger that sets the flag serves it
  // too. The checker acts as the referee only when no trigger can.
  if (!setter) {
    session.actedAsReferee(
      setters.length === 0
        ? `flag ${key} is the referee's to set: the checker set it to ${JSON.stringify(value)}`
        : `flag ${key} is set to ${JSON.stringify(value)} only by triggers that need it set first: the checker set it as the referee`,
    );
    await session.must({ command_type: 'set_flag', key, value });
    return;
  }
  settersInProgress.add(setter.id);
  try {
    await satisfy(session, setter.when, setter.conditions);
  } finally {
    settersInProgress.delete(setter.id);
  }
}

// Local change 7: the site a spawned monster belongs to. The build's record says which part bundled
// the monster. Without a record, a dungeon whose id starts the monster's id is used.
let record = null;
function homeDungeon(adventure, templateId) {
  const part = record?.parts.find((p) => p.monsters.includes(templateId) && p.dungeons.length);
  return (
    adventure.dungeons.find((d) => d.id === part?.dungeons[0]) ??
    adventure.dungeons.find((d) => templateId.startsWith(d.id)) ??
    adventure.dungeons[0]
  );
}

// Make the event a pattern matches happen, after making its conditions hold.
async function satisfy(session, pattern, conditions = []) {
  const adventure = session.adventure;
  // Local change 11: counts this call moved to meet a condition. The last increment was itself a
  // write of the count, so a pattern on any write of it has already matched.
  const countsMoved = new Set();
  for (const condition of conditions) {
    if (condition.condition_type === 'has_item' && !session.carries(condition.item_id)) {
      await satisfy(session, { pattern_type: 'item_acquired', item_id: condition.item_id });
    } else if (condition.condition_type === 'flag_equals' && !condition.negate) {
      await satisfyFlag(session, condition.key, condition.value);
    } else if (condition.condition_type === 'flag_at_least' && !condition.negate) {
      const before = (await session.referee()).flags[condition.key];
      await satisfyCount(session, condition.key, condition.value, false);
      if ((await session.referee()).flags[condition.key] !== before) countsMoved.add(condition.key);
    }
  }
  switch (pattern.pattern_type) {
    case 'dungeon_entered': {
      if (session.mode !== 'town') await session.toTown();
      return session.must({ command_type: 'enter_dungeon', dungeon_id: pattern.dungeon_id });
    }
    case 'town_entered': {
      const outcome = await session.toTown();
      if (outcome.events.some((event) => event.code === 'exploration.location.entered')) return outcome;
      // From osrlib 2.18.0 placing a party that is in town in town changes nothing, so nothing
      // enters the town. Leave for the first site and come back.
      await session.must({ command_type: 'enter_dungeon', dungeon_id: adventure.dungeons[0].id });
      return session.toTown();
    }
    case 'level_entered': {
      for (const dungeon of adventure.dungeons) {
        for (const level of dungeon.levels) {
          if (dungeon.id === pattern.dungeon_id && level.number === pattern.level_number) continue;
          const transition = level.transitions.find(
            (t) => t.to_dungeon_id === pattern.dungeon_id && t.to_level_number === pattern.level_number,
          );
          if (transition) return takeTransition(session, dungeon.id, level, transition);
        }
      }
      return satisfy(session, { pattern_type: 'dungeon_entered', dungeon_id: pattern.dungeon_id });
    }
    case 'area_entered': {
      const [level, area] = findArea(adventure, pattern.dungeon_id, pattern.level_number, pattern.area_id);
      return enterArea(session, pattern.dungeon_id, level, area, conditions);
    }
    case 'item_acquired': {
      for (const dungeon of adventure.dungeons) {
        for (const level of dungeon.levels) {
          const holders = [
            ...level.areas.flatMap((area) => area.features.map((feature) => [area, feature])),
            ...level.features.map((feature) => [null, feature]),
          ];
          for (const [area, feature] of holders) {
            const held = [...feature.item_ids, ...feature.magic_item_ids, ...(feature.magic_items ?? []).map((item) => item.template_id)];
            if (!held.includes(pattern.item_id)) continue;
            if (area) {
              await enterArea(session, dungeon.id, level, area);
              // From osrlib 2.17.0 the area's monsters guard its caches while they stand. Send
              // them away for good, as a party that won the fight would have.
              if (area.encounter && (session.mode === 'encounter' || session.mode === 'battle')) {
                await session.must({ command_type: 'end_encounter', outcome: 'departed', resolve_area: true });
              }
              await session.calm();
            }
            await session.place(dungeon.id, level.number, feature.cell ?? area.cells[0]);
            // From osrlib 2.18.0 a cache with `hidden: true` can't be taken until it is found. Fire the
            // trigger that reveals it, if one does. Otherwise reveal it, which stands for a search
            // that succeeds: a player's act, so it is not counted as the referee's.
            if (feature.hidden) {
              const reveals = (c) => c.command_type === 'set_hidden_state' && c.feature_id === feature.id && c.found !== false;
              const revealer = adventure.triggers.find((trigger) => trigger.consequences.some(reveals));
              if (revealer) await satisfy(session, revealer.when, revealer.conditions);
              else {
                session.notes.push(`${feature.id} is a hidden cache that no trigger reveals: the checker revealed it, as a search that succeeds would`);
                await session.must({ command_type: 'set_hidden_state', source: null, dungeon_id: dungeon.id, level_number: level.number, feature_id: feature.id, x: null, y: null, side: null, found: true });
              }
              await session.calm();
              await session.place(dungeon.id, level.number, feature.cell ?? area.cells[0]);
            }
            return session.must(
              { command_type: 'take_treasure', feature_id: feature.id, recipient_id: session.first.id },
              `taking ${feature.id}`,
            );
          }
        }
      }
      // Local change 5: an item may come from a trigger and not from a cache. Make that trigger
      // fire. When nothing in the adventure gives the item, give it as the referee would, and say so.
      const giver = adventure.triggers.find((trigger) =>
        trigger.consequences.some((c) => c.command_type === 'grant_item' && c.item_id === pattern.item_id),
      );
      if (giver) return satisfy(session, giver.when, giver.conditions);
      session.actedAsReferee(`item ${pattern.item_id} is in no cache and no trigger gives it: the checker gave it as the referee`);
      return session.must({
        command_type: 'grant_item',
        character_id: session.first.id,
        item_id: pattern.item_id,
      });
    }
    case 'monster_defeated': {
      for (const dungeon of adventure.dungeons) {
        for (const level of dungeon.levels) {
          // Local change 11: a template keyed in several areas is fought where it hasn't been yet.
          const area = level.areas.find(
            (a) => a.encounter?.monsters.some((m) => m.template_id === pattern.template_id) && !session.fought.has(`${dungeon.id}:${level.number}:${a.id}`),
          );
          if (!area) continue;
          const outcome = await enterArea(session, dungeon.id, level, area);
          if (session.mode !== 'encounter' && session.mode !== 'battle') {
            throw new Error(`entering ${area.id} started no encounter`);
          }
          await fight(session);
          session.fought.add(`${dungeon.id}:${level.number}:${area.id}`);
          return outcome;
        }
      }
      if (adventure.dungeons.some((d) => d.levels.some((l) => l.areas.some((a) => a.encounter?.monsters.some((m) => m.template_id === pattern.template_id))))) {
        throw new Error(`every keyed area that holds a ${pattern.template_id} has been fought in this game`);
      }
      session.actedAsReferee(`no keyed area holds a ${pattern.template_id}, so the checker spawned one to fight`);
      // Local change 7: monsters can't be spawned in town, so go to the monster's site first.
      if (session.mode === 'town') {
        await session.must({ command_type: 'enter_dungeon', dungeon_id: homeDungeon(adventure, pattern.template_id).id });
      }
      await session.calm();
      await session.must({
        command_type: 'spawn_monsters',
        template_id: pattern.template_id,
        count_fixed: 1,
        distance_feet: 10,
      });
      return fight(session);
    }
    case 'flag_set':
      if ((pattern.value === null || pattern.value === undefined) && countsMoved.has(pattern.key)) return undefined;
      return satisfyFlag(session, pattern.key, pattern.value);
    default:
      throw new Error(`the checker can't make a ${pattern.pattern_type} event happen`);
  }
}

async function playTransitions(session, wanted) {
  const since = Date.now();
  report.section('Play: every transition');
  const adventure = session.adventure;
  for (const dungeon of adventure.dungeons.filter((d) => wanted.dungeon(d.id))) {
    for (const level of dungeon.levels) {
      for (const transition of level.transitions) {
        const label = `${dungeon.id} level ${level.number}: ${transition.kind} at (${transition.position})`;
        try {
          await takeTransition(session, dungeon.id, level, transition);
          if (session.at(transition.to_dungeon_id, transition.to_level_number, transition.to_position)) {
            report.pass(
              `${label} took the party to level ${transition.to_level_number} (${transition.to_position})`,
            );
          } else {
            report.fail(`${label} left the party at ${JSON.stringify(session.location())}`);
          }
        } catch (error) {
          report.fail(`${label}: ${error.message}`);
        }
      }
    }
  }
  console.log(`  (${elapsed(since)})`);
}

async function playEncounters(session, wanted) {
  const since = Date.now();
  report.section('Play: every keyed encounter');
  const adventure = session.adventure;
  for (const dungeon of adventure.dungeons.filter((d) => wanted.dungeon(d.id))) {
    for (const level of dungeon.levels) {
      for (const area of level.areas.filter((a) => a.encounter)) {
        const label = `${dungeon.id} level ${level.number}: ${area.id}`;
        try {
          let begun = false;
          for (let attempt = 0; attempt < 3 && !begun; attempt += 1) {
            await enterArea(session, dungeon.id, level, area);
            if (session.mode === 'encounter' || session.mode === 'battle') {
              const referee = await session.referee();
              begun = referee.encounter?.area_ref?.endsWith(`:${area.id}`) ?? false;
            }
            await session.calm();
          }
          const monsters = area.encounter.monsters
            .map((m) => `${m.count_fixed ?? m.count_dice} ${m.template_id}`)
            .join(', ');
          if (begun) report.pass(`${label} starts its encounter (${monsters})`);
          else report.fail(`${label}: walking in started no encounter (${monsters})`);
        } catch (error) {
          report.fail(`${label}: ${error.message}`);
        }
      }
    }
  }
  console.log(`  (${elapsed(since)})`);
}

async function playTriggers(adventure, open, wanted) {
  const since = Date.now();
  report.section('Play: every trigger');
  for (const trigger of adventure.triggers.filter((t) => wanted.trigger(t.id))) {
    const one = Date.now();
    let session;
    try {
      session = await open();
      await withLimit(session, async () => {
        await satisfy(session, trigger.when, trigger.conditions);
        await session.calm();
      });
      const referee = await session.referee();
      if (!referee.fired_triggers.includes(trigger.id)) {
        report.fail(`${trigger.id}: the trigger did not fire`);
        continue;
      }
      const did = trigger.consequences.map((c) => c.command_type).join(', ') || 'no consequence, text only';
      report.pass(`${trigger.id}: fires (${did}) in ${elapsed(one)}`);
      for (const note of session.notes) report.note(`${trigger.id}: ${note}`);
      if (refereeActsFail(trigger.id, session)) report.fail(`${trigger.id}: nobody referees this adventure, and the checker had to act as the referee ${session.refereeActs.length} time${session.refereeActs.length === 1 ? '' : 's'} (the notes above)`);
    } catch (error) {
      report.fail(`${trigger.id}: ${error.message}`);
    }
  }
  console.log(`  (${elapsed(since)})`);
}

async function playQuest(session, quest) {
  const state = async () => (await session.referee()).quests[quest.id];
  await satisfy(session, { pattern_type: 'dungeon_entered', dungeon_id: session.adventure.dungeons[0].id });
  if (quest.activation) {
    await satisfy(session, quest.activation.pattern, quest.activation.conditions);
  } else if ((await state())?.status !== 'active') {
    // Local change 9: a quest with no activation is the referee's to start. From osrlib 2.18.0 the
    // session starts such a quest active, and then nobody needs to (local change 11).
    session.actedAsReferee('the quest has no activation, so the checker started it as the referee');
    await session.must({ command_type: 'activate_quest', quest_id: quest.id });
  }
  if ((await state()).status !== 'active') throw new Error(`the quest did not activate`);
  const done = [];
  for (const objective of quest.objectives) {
    if (objective.hidden && objective.reveal_when) {
      await satisfy(session, objective.reveal_when.pattern, objective.reveal_when.conditions);
      const revealed = (await state()).objectives[objective.id];
      if (!revealed?.revealed) throw new Error(`hidden objective ${objective.id} was not revealed`);
    }
    await satisfy(session, objective.when.pattern, objective.when.conditions);
    const after = (await state()).objectives[objective.id];
    if (!after?.complete) {
      throw new Error(`objective ${objective.id} did not complete (${JSON.stringify(after)})`);
    }
    done.push(objective.id);
    if ((await state()).status === 'completed') break;
  }
  const final = await state();
  if (final.status !== 'completed') throw new Error(`the quest ended ${final.status}`);
  if (quest.concludes_adventure && session.mode !== 'victory') {
    throw new Error(`the adventure did not end in victory (mode ${session.mode})`);
  }
  return done;
}

// ---------------------------------------------------------------------------------------------
// Main.

async function checkFile(path, meta) {
  const text = readFileSync(path, 'utf8');
  const document = JSON.parse(text);
  const adventure = document.payload;
  console.log(`\n#### ${basename(path)} (hash ${shortHash(text)}, built for engine ${document.engine_version})`);

  // The build's record names the parts, for --site and for spawning a monster at its own site.
  const recordFile = at('.build', `${basename(path, '.json')}.manifest.json`);
  const saved = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) : null;
  record = saved && resolve(ROOT, saved.document) === path ? saved : null;
  if (record && record.hash !== shortHash(text)) report.note(`the file has changed since the build recorded in ${shown(recordFile)}`);
  let part = null;
  if (options.site) {
    part = record?.parts.find((p) => p.name === options.site);
    if (!part) {
      throw new Error(
        record
          ? `the document has no part named ${options.site}. Its parts are: ${record.parts.map((p) => p.name).join(', ')}.`
          : `--site needs the build's record ${shown(recordFile)}. Rebuild the document with tools/build.mjs, or use --only.`,
      );
    }
  }
  const prefixed = (id) => !onlyPrefixes || onlyPrefixes.some((prefix) => id.startsWith(prefix));
  const wanted = {
    dungeon: (id) => !part || part.dungeons.includes(id),
    trigger: (id) => prefixed(id) && (!part || part.triggers.includes(id)),
    quest: (id) => prefixed(id) && (!part || part.quests.includes(id)),
  };
  if (onlyPrefixes && !adventure.triggers.some((t) => wanted.trigger(t.id)) && !adventure.quests.some((q) => wanted.quest(q.id))) {
    throw new Error(`no trigger or quest id starts with ${onlyPrefixes.join(' or ')}. Run \`node tools/dump-text.mjs ${shown(path)} referee\` to see the ids.`);
  }

  report.section('Validation');
  const validation = await mustRequest('POST', '/v1/adventures/validate', document, 200);
  if (!validation.valid) {
    report.fail(`bxapi refused the document: ${validation.code}: ${validation.detail}`);
    return;
  }
  report.pass(`bxapi accepts "${adventure.name}"`);

  if (showMaps && !onlyPrefixes) {
    for (const dungeon of adventure.dungeons.filter((d) => wanted.dungeon(d.id))) {
      for (const level of dungeon.levels) {
        console.log('\n' + renderLevel(level, { title: `${dungeon.id} level ${level.number}` }));
      }
    }
  }

  if (!onlyPrefixes) staticChecks(adventure, wanted);

  const uploaded = await mustRequest('POST', '/v1/adventures', document, 201);
  created.adventures.push(uploaded.id);
  const party = await generateParty(meta);
  const first = adventure.dungeons[0].id;
  report.note(`each game starts with the party entering ${first}, so that dungeon's arrival triggers have fired before a check begins`);
  const open = async () => {
    const session = await newSession(uploaded.id, adventure, party);
    await session.must({ command_type: 'enter_dungeon', dungeon_id: first });
    return session;
  };

  if (!onlyPrefixes) {
    await playTransitions(await open(), wanted);
    await playEncounters(await open(), wanted);
  }
  await playTriggers(adventure, open, wanted);

  const since = Date.now();
  report.section('Play: every quest');
  for (const quest of adventure.quests.filter((q) => wanted.quest(q.id))) {
    try {
      const session = await open();
      const done = await withLimit(session, () => playQuest(session, quest));
      for (const note of session.notes) report.note(`${quest.id}: ${note}`);
      if (refereeActsFail(quest.id, session)) report.fail(`${quest.id}: nobody referees this adventure, and the checker had to act as the referee ${session.refereeActs.length} time${session.refereeActs.length === 1 ? '' : 's'} (the notes above)`);
      // Local change 10: a quest that completes on any one objective says which one completed it.
      const how = done.length === quest.objectives.length ? `all ${done.length} objectives complete` : `complete after ${done.length} of ${quest.objectives.length} objectives (${done.join(', ')})`;
      report.pass(`${quest.id}: ${how}${quest.concludes_adventure ? ', and the adventure ends in victory' : ''}`);
    } catch (error) {
      report.fail(`${quest.id}: ${error.message}`);
    }
  }
  console.log(`  (${elapsed(since)})`);
  if (onlyPrefixes || part) {
    report.note(`this was a partial run (${[onlyPrefixes && `--only ${onlyPrefixes.join(',')}`, part && `--site ${part.name}`].filter(Boolean).join(', ')}). Run the whole check before you report the document as passing.`);
  }
}

try {
  let meta;
  try {
    meta = await mustRequest('GET', '/v1/meta', undefined, 200);
  } catch (error) {
    fail(`${error.message}\nStart a server with tools/start-bxapi.sh <port>, then pass --url http://127.0.0.1:<port> or set BXAPI_URL.`);
  }
  console.log(`bxapi at ${baseUrl}: engine ${meta.engine_version}, API ${meta.api_version ?? 'unknown'}, schema ${meta.schema_version}, role ${meta.role}`);
  if (meta.role !== 'referee') throw new Error('the checks need a referee key or an anonymous server. tools/start-bxapi.sh starts an anonymous one.');
  try {
    await checkFile(target, meta);
  } catch (error) {
    report.fail(`${basename(target)}: ${error.message}`);
  }
} finally {
  if (!stopping) await cleanUp();
}

console.log(`Checked in ${elapsed(started)}.`);
console.log(failures ? `\n${failures} check(s) failed.` : '\nEvery check passed.');
process.exitCode = failures ? 1 : 0;
