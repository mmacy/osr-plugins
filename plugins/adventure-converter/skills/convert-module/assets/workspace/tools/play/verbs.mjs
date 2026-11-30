// The player's verbs: new, look, map, do, go, battle, light, sheet, journal, help, log, ledger, slots, end, brief, fork.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { ApiError, describeProblem } from './api.mjs';
import { createHelp, nearestNames } from './help.mjs';
import { clockParts, currentLevel, drawPlayerMap, edgeKey, edgeState, formatClock, parseDirection, routeOverWalked } from './geometry.mjs';
import { buildRound, describeDeclarations, OrderError, substituteRefused } from './orders.mjs';
import { createRuntime, takeNewText, TOOL_VERSION, UserError } from './runtime.mjs';
import { castersWithNothingMemorized, conditionChanges, hpChanges as sceneHpChanges, inTheDark, mapText, planSpells, prepareHint, spellLines, travelLines } from './scene.mjs';
import { computeCounts, computeLedger, formatCounts, formatLedger, occasionCount } from './stats.mjs';
import { agentName, listSlots, openSlot, ownSlots, SLOT_NAME } from './slot.mjs';

// ---------------------------------------------------------------- shared helpers

/** Open a slot that exists and, unless `readOnly`, still has a game on the server. */
export function useSlot(ctx, slot, { readOnly = false } = {}) {
  const store = openSlot(ctx.root, slot);
  const meta = store.meta();
  if (!meta) {
    const others = ownSlots(ctx.root).map((s) => s.slot);
    throw new UserError(
      `No game in slot "${slot}". Start one with: node tools/play.mjs ${slot} new '<party json>' <seed>` +
        (others.length ? `\nSlots that exist: ${others.join(', ')}.` : ''),
    );
  }
  if (!readOnly && meta.status === 'ended') {
    throw new UserError(`The game in slot "${slot}" has ended and was deleted from the server. Its log is still readable: log, ledger, ref notes. Start a new game in another slot with new.`);
  }
  return { store, meta, rt: readOnly ? null : createRuntime(ctx, store, meta) };
}

let commandKinds = null;
async function isRefereeCommand(ctx, type) {
  if (!commandKinds) {
    const page = await ctx.client.get('/v1/rules/commands?limit=200');
    commandKinds = new Map(page.items.map((c) => [c.command_type, c.kind]));
  }
  return commandKinds.get(type) === 'referee';
}

export function parseJsonArg(text, what) {
  if (text === undefined) throw new UserError(`${what} needs a JSON argument. Example: do '{"command_type":"move_party","direction":"north"}'`);
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new UserError(`${what} is not valid JSON (${error.message}). Quote the whole JSON in single quotes.`);
  }
}

const hashOf = (text) => createHash('sha256').update(text).digest('hex');

// ---------------------------------------------------------------- new

/** The adventure file: --adventure, then $PLAY_ADVENTURE, then the file workspace.json names, then the only other .json file at the workspace root. */
export function findAdventureFile(ctx) {
  const given = ctx.options.adventure ?? process.env.PLAY_ADVENTURE;
  if (given) {
    if (!existsSync(given)) throw new UserError(`The adventure file ${given} does not exist.`);
    return given;
  }
  // A workspace records its adventure's file name in workspace.json, which is not itself an adventure.
  const record = join(ctx.root, 'workspace.json');
  if (existsSync(record)) {
    try {
      const built = join(ctx.root, `${JSON.parse(readFileSync(record, 'utf8')).slug}.json`);
      if (existsSync(built)) return built;
    } catch {
      // An unreadable record is the same as none: fall back to the files at the root.
    }
  }
  const files = existsSync(ctx.root) ? readdirSync(ctx.root).filter((f) => f.endsWith('.json') && f !== 'workspace.json') : [];
  if (files.length === 1) return join(ctx.root, files[0]);
  throw new UserError(
    files.length
      ? `More than one .json file sits at the workspace root (${files.join(', ')}). Say which to play with --adventure <file> or $PLAY_ADVENTURE.`
      : `No adventure to play. Build one, or pass --adventure <file> or set $PLAY_ADVENTURE. The workspace root has no .json file.`,
  );
}

function readParty(ctx, rest) {
  let source = ctx.options.party;
  let seedArg = rest[0];
  if (source === undefined) {
    source = rest[0];
    seedArg = rest[1];
  }
  if (!source) throw new UserError(`new needs a party. Example: new '[{"name":"Wren","class_id":"fighter","purchases":["sword"],"equip":["sword"]}]' 4\nOr give a file: new --party party.json 4`);
  let text = source;
  if (source.startsWith('@') || (!source.trim().startsWith('[') && existsSync(source))) text = readFileSync(source.replace(/^@/, ''), 'utf8');
  let party;
  try {
    party = JSON.parse(text);
  } catch (error) {
    throw new UserError(`The party is not valid JSON (${error.message}).`);
  }
  if (!Array.isArray(party) || party.length === 0) throw new UserError('The party must be a JSON list with one entry for each character.');
  const seed = Number(ctx.options.seed ?? seedArg ?? 1);
  if (!Number.isInteger(seed) || seed < 0) throw new UserError(`The game seed "${seedArg}" is not a whole number.`);
  return { party, seed };
}

function creationRequest(spec, seedFallback, seed) {
  const classId = spec.class_id ?? spec.class;
  return {
    name: spec.name,
    class_id: classId,
    alignment: spec.alignment ?? 'lawful',
    purchases: (spec.purchases ?? []).map((item) => (typeof item === 'string' ? { item_id: item } : item)),
    equip_item_ids: spec.equip ?? spec.equip_item_ids ?? [],
    starting_spell_ids: spec.spells ?? spec.starting_spell_ids ?? [],
    ...(spec.adjustment ? { adjustment: spec.adjustment } : {}),
    ...(spec.extra_languages ? { extra_languages: spec.extra_languages } : {}),
    seed: seed ?? spec.seed ?? seedFallback,
  };
}

/** Create one character, naming the character in any refusal. Returns { character, rolls, seed }. */
export async function createCharacter(ctx, spec, seedFallback) {
  const tries = ctx.options.autoSeed ? 25 : 1;
  const start = spec.seed ?? seedFallback;
  let last;
  for (let i = 0; i < tries; i += 1) {
    const request = creationRequest(spec, seedFallback, start + i);
    try {
      const made = await ctx.client.post('/v1/generate/character', request);
      return { character: made.character, rolls: made.rolls, seed: request.seed };
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 422) throw error;
      last = { error, request };
      const codes = (error.problem?.rejections ?? []).map((r) => r.code);
      if (!codes.some((c) => c.includes('requirements_not_met')) || i === tries - 1) break;
    }
  }
  const { error, request } = last;
  const rej = error.problem?.rejections ?? [];
  const reason = rej.map((r) => `${r.code} ${JSON.stringify(r.params ?? {})}`).join('; ') || error.problem?.detail || error.message;
  const lines = [`Could not create ${spec.name} (${request.class_id}, seed ${request.seed}): ${error.problem?.detail ?? ''}`.trim(), `  Server reason: ${reason}`];
  if (rej.some((r) => r.code.includes('requirements_not_met'))) {
    lines.push(`  Next: this seed does not meet the class minimum. Give ${spec.name} another "seed" in the party file, or pass --auto-seed to try the next seeds.`);
  } else if (rej.some((r) => r.code.includes('insufficient_funds'))) {
    try {
      const bare = await ctx.client.post('/v1/generate/character', { ...request, purchases: [], equip_item_ids: [] });
      lines.push(`  ${spec.name} has ${JSON.stringify(bare.character.inventory?.purse ?? {})} at seed ${request.seed}. Remove something from the purchases, or buy it in town after pooling coins with give_items.`);
    } catch {
      lines.push('  Next: remove something from the purchases, or buy it in town.');
    }
  } else if (rej.some((r) => r.code.includes('equip'))) {
    lines.push('  Next: that class cannot use the item. Change the equip list.');
  } else if (rej.some((r) => r.code.includes('capacity_mismatch'))) {
    lines.push('  Next: a magic-user or an elf needs exactly one first-level spell in "spells", such as "sleep".');
  }
  throw new UserError(lines.join('\n'));
}

/** The level a party file asks for: a whole number from 1 up, or 1 when it names none. */
function levelOf(spec) {
  if (spec.level === undefined || spec.level === null) return 1;
  const level = Number(spec.level);
  if (!Number.isInteger(level) || level < 1) throw new UserError(`${spec.name}: "level" must be a whole number from 1 up. It is ${JSON.stringify(spec.level)}.`);
  return level;
}

/** A class from the server's rules, for its experience thresholds and top level. Null when the server doesn't know it. */
async function classRules(ctx, classId) {
  try {
    return await ctx.client.get(`/v1/rules/classes/${classId}`);
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** Refuse a level the class doesn't reach, naming the top level. Returns the experience a level needs, or null when unknown. */
async function checkLevel(ctx, spec) {
  const level = levelOf(spec);
  if (level === 1) return { level, xp: 0 };
  const rules = await classRules(ctx, spec.class_id ?? spec.class);
  const top = rules?.progression?.length;
  if (top && level > top) throw new UserError(`${spec.name}: level ${level} is above the top level of a ${rules.name ?? spec.class_id} in this game, which is ${top}.`);
  return { level, xp: rules?.progression?.[level - 1]?.xp ?? null };
}

/**
 * Raise one character to a level with referee experience awards, one level at a time. The server scales an award by
 * the character's prime requisite, so an award of exactly the threshold can fall short; the next award is sized by the
 * ratio the server just applied, and the loop goes on until the server reports the level. Every award is written to
 * the slot's setup log, which the command log and its counts leave out. Returns { awards, xp, level, hp }.
 */
export async function raiseToLevel(ctx, store, sessionId, member, target) {
  const path = `/v1/sessions/${sessionId}/commands?include=view`;
  const viewPath = `/v1/sessions/${sessionId}/view`;
  let current = member;
  let awards = 0;
  let given = 0;
  let ratio = 1;
  for (let tries = 0; current.level < target; tries += 1) {
    if (tries >= 40) throw new UserError(`${member.name} did not reach level ${target} after ${awards} experience awards (level ${current.level}, XP ${current.xp}/${current.xp_next_level}).`);
    if (current.xp_next_level == null) throw new UserError(`${member.name} is at the top level (${current.level}) and cannot reach level ${target}.`);
    const need = Math.max(1, current.xp_next_level - current.xp);
    const amount = Math.max(1, Math.ceil(need / ratio));
    const command = { command_type: 'award_xp', character_id: member.id, amount };
    const outcome = await ctx.client.post(path, command);
    if (!outcome.accepted) {
      throw new UserError(`The server refused an experience award for ${member.name}: ${(outcome.rejections ?? []).map((r) => `${r.code} ${JSON.stringify(r.params ?? {})}`).join('; ')}`);
    }
    awards += 1;
    given += amount;
    const award = (outcome.events ?? []).find((e) => e.event_type === 'xp_awarded');
    if (award?.award) ratio = (award.modified_award ?? award.award) / award.award || 1;
    store.appendSetup({
      step: 'raise-level',
      character: member.name,
      command,
      gained: award?.modified_award ?? null,
      events: (outcome.events ?? []).map((e) => e.event_type),
      levelAfter: award?.level_after ?? null,
    });
    const view = outcome.view ?? (await ctx.client.get(viewPath));
    current = (view.party ?? []).find((m) => m.id === member.id) ?? current;
  }
  return { awards, given, xp: current.xp, level: current.level, hp: current.max_hp };
}

export async function verbNew(ctx, slot, rest) {
  if (!SLOT_NAME.test(slot)) throw new UserError(`"${slot}" is not a usable slot name. Use letters, digits, dots, dashes, and underscores.`);
  const agent = agentName();
  if (agent && !slot.startsWith(agent)) throw new UserError(`$PLAY_AGENT is ${agent}, so a slot name starts with it, for example ${agent}-<part>-<seed>. "${slot}" doesn't.`);
  const store = openSlot(ctx.root, slot);
  if (store.exists() && !ctx.options.replace && !ctx.options.dryRun) {
    throw new UserError(`Slot "${slot}" already has a game (${store.meta().status}). Pick another name, or end it first with: node tools/play.mjs ${slot} end, or pass --replace.`);
  }
  const { party, seed } = readParty(ctx, rest);
  const file = findAdventureFile(ctx);
  const adventureText = readFileSync(file, 'utf8');
  let doc;
  try {
    doc = JSON.parse(adventureText);
  } catch (error) {
    throw new UserError(`The adventure file ${file} is not valid JSON (${error.message}).`);
  }
  const meta = await ctx.client.get('/v1/meta');
  const made = [];
  for (const spec of party) {
    const wanted = await checkLevel(ctx, spec);
    made.push({ spec, wanted, ...(await createCharacter(ctx, spec, seed)) });
  }

  if (ctx.options.dryRun) {
    ctx.out('Dry run: nothing was started. Each character as the seeds roll it:');
    for (const m of made) {
      const c = m.character;
      ctx.out(`  ${c.name}, ${m.spec.class_id ?? m.spec.class}, seed ${m.seed}: ${c.current_hp ?? c.hit_points ?? '?'} hit points; scores ${JSON.stringify(c.scores ?? c.ability_scores ?? {})}; purse after purchases ${JSON.stringify(c.inventory?.purse ?? {})}`);
      const hp = m.rolls?.hit_point_roll?.hit_points;
      const gold = m.rolls?.gold_roll;
      if (hp !== undefined || gold) ctx.out(`    hit point roll ${hp ?? '?'}, starting gold roll ${JSON.stringify(gold?.rolls ?? '?')} (${gold?.gold ?? gold?.total ?? '?'})`);
      if (m.wanted.level > 1) ctx.out(`    would raise ${c.name} to level ${m.wanted.level} after the game starts, with referee experience awards one level at a time${m.wanted.xp ? ` (${m.wanted.xp} XP in all, more where the prime requisite scales an award down)` : ''}, logged as setup. The hit points above are level 1's; the level-up hit points are rolled then.`);
    }
    return;
  }

  if (store.exists() && ctx.options.replace) {
    await endGame(ctx, slot, { quiet: true });
    store.remove();
  }
  let uploaded;
  try {
    uploaded = await ctx.client.post('/v1/adventures', doc);
  } catch (error) {
    if (error instanceof ApiError) throw new UserError(`The server did not accept the adventure ${file}.\n${describeProblem(error)}\nNext: run the build's validation to see which part it dislikes.`);
    throw error;
  }
  let session;
  try {
    session = await ctx.client.post('/v1/sessions', {
      adventure_id: uploaded.id,
      party_document: { kind: 'party', schema_version: meta.schema_version, engine_version: meta.engine_version, payload: { characters: made.map((m) => m.character) } },
      seed,
    });
  } catch (error) {
    await ctx.client.del(`/v1/adventures/${uploaded.id}`).catch(() => {});
    if (error instanceof ApiError) throw new UserError(`The server did not start a game.\n${describeProblem(error)}`);
    throw error;
  }
  const hash = hashOf(adventureText);
  const shownFile = relative(ctx.root, resolve(file)) || file;
  store.create(
    {
      slot,
      sessionId: session.id,
      adventureId: uploaded.id,
      adventureFile: shownFile,
      adventureHash: hash,
      adventureName: doc.payload?.name,
      tool: TOOL_VERSION,
      apiVersion: meta.api_version,
      engineVersion: meta.engine_version,
      schemaVersion: meta.schema_version,
      url: ctx.client.base,
      seed,
      characterSeeds: made.map((m) => m.seed),
      party: made.map((m) => ({ name: m.character.name, class_id: m.spec.class_id ?? m.spec.class, level: m.wanted.level, spells: m.spec.spells ?? m.spec.starting_spell_ids ?? [] })),
      feedText: ctx.bxvtt?.ok ? `bxvtt ${ctx.bxvtt.root}` : 'plain',
      created: new Date().toISOString(),
      status: 'active',
      brief: Boolean(ctx.options.brief),
    },
    adventureText,
  );
  const raised = [];
  if (made.some((m) => m.wanted.level > 1)) {
    try {
      const start = await ctx.client.get(`/v1/sessions/${session.id}/view`);
      for (const m of made.filter((x) => x.wanted.level > 1)) {
        const member = (start.party ?? []).find((p) => p.name === m.character.name);
        raised.push({ name: member.name, ...(await raiseToLevel(ctx, store, session.id, member, m.wanted.level)) });
      }
    } catch (error) {
      // A game with half its characters raised is not one to play: end it and say why.
      await endGame(ctx, slot, { quiet: true }).catch(() => {});
      store.remove();
      throw error;
    }
  }
  const view = await ctx.client.get(`/v1/sessions/${session.id}/view`);
  const rt = createRuntime(ctx, store, store.meta());
  ctx.renderer.learn(view);
  ctx.out(`Game "${slot}" started.`);
  ctx.out(`Tool play ${TOOL_VERSION}; bxapi ${meta.api_version}, engine ${meta.engine_version}, schema ${meta.schema_version}; game seed ${seed}; character seeds ${made.map((m) => m.seed).join(', ')}.`);
  ctx.out(`Adventure ${shownFile} (sha256 ${hash.slice(0, 16)}); feed text: ${ctx.bxvtt?.ok ? 'bxvtt' : 'plain'}.`);
  ctx.out(`${view.adventure_name}. ${view.adventure_description}`);
  for (const r of raised) {
    const m = (view.party ?? []).find((p) => p.name === r.name);
    ctx.out(`Setup: ${r.name} is level ${m?.level ?? r.level} with ${m?.max_hp ?? r.hp} hit points, raised with ${r.awards} referee experience award${r.awards === 1 ? '' : 's'} (${r.given} XP given; XP now ${m?.xp ?? r.xp}). Logged as setup, not as a referee occasion.`);
  }
  ctx.out('');
  takeNewText(store, rt.sceneFor(view));
  rt.printScene(view, { brief: false });
}

// ---------------------------------------------------------------- look, map

export async function verbLook(ctx, slot) {
  const { rt } = useSlot(ctx, slot);
  const view = await rt.getView();
  ctx.renderer.learn(view);
  const scene = rt.printScene(view, { map: true, mapFeatures: Boolean(ctx.options.mapFeatures), brief: Boolean(ctx.options.brief) });
  takeNewText(rt.store, scene);
}

export async function verbMap(ctx, slot) {
  const { rt, store } = useSlot(ctx, slot);
  const view = await rt.getView();
  const level = currentLevel(view);
  if (!level) return ctx.out('The party is in town, so there is no map. Travel to a place first.');
  // The same numbering and the same walked cells as look, from the slot's map memory.
  rt.observe(view);
  ctx.out(mapText(view, level, store.memory()));
}

// ---------------------------------------------------------------- do

export async function verbDo(ctx, slot, rest) {
  const { rt, store } = useSlot(ctx, slot);
  const command = parseJsonArg(rest[0], 'do');
  if (!command.command_type) throw new UserError('The command needs a "command_type". Run `help` to list the commands legal now.');
  if (await isRefereeCommand(ctx, command.command_type)) {
    throw new UserError(`${command.command_type} is a referee command. Send it under the referee's hat with: ref do '<json>'`);
  }
  const { accepted, outcome, before } = await rt.send(command);
  if (!accepted) return rt.printRefusal(command, outcome, before);
  const scene = rt.sceneFor(outcome.view);
  const fresh = takeNewText(store, scene);
  rt.logPlayer({ command, before, outcome, newText: fresh });
  rt.printFeed({ outcome, before });
  rt.printHp(before, outcome.view);
  rt.printScene(outcome.view, { hpLine: false });
}

// ---------------------------------------------------------------- go

// A door swinging shut behind the party is a door event that go lists at the end, so it doesn't stop the walk.
/** True when a nearly spent light should stop a walk: once for each game turn, not for each step. */
export function shouldWarnLight(lightLow, warnedTurn, turn) {
  return Boolean(lightLow) && warnedTurn !== turn;
}

const GO_QUIET = new Set(['party_moved', 'location_entered', 'wandering_check', 'hit_points_reported', 'detection_rolled', 'door']);

function parseGoTarget(args) {
  const joined = args.join(' ').trim();
  const cell = joined.match(/^\(?\s*(-?\d+)\s*[, ]\s*(-?\d+)\s*\)?$/);
  if (cell) return { cell: [Number(cell[1]), Number(cell[2])] };
  const dirs = [];
  for (const word of args.flatMap((a) => a.split(/[\s,]+/)).filter(Boolean)) {
    const counted = word.match(/^(\d+)([nesw]|north|east|south|west)$/i);
    const d = parseDirection(counted ? counted[2] : word);
    if (!d) throw new UserError(`go takes a cell, such as go 4,7, or directions, such as go n n e. "${word}" is neither.`);
    for (let i = 0; i < (counted ? Number(counted[1]) : 1); i += 1) dirs.push(d);
  }
  if (!dirs.length) throw new UserError('go takes a cell, such as go 4,7, or directions, such as go n n e.');
  return { dirs };
}

export async function verbGo(ctx, slot, rest) {
  const { rt, store } = useSlot(ctx, slot);
  const target = parseGoTarget(rest);
  let view = await rt.getView();
  ctx.renderer.learn(view);
  if (view.location?.kind !== 'dungeon' || view.mode !== 'exploring') {
    throw new UserError(`The party can't walk now: it is ${view.mode === 'exploring' ? 'in town' : view.mode}. Run \`help\` to see what is legal.`);
  }
  const level = currentLevel(view);
  // A shut door is reopened only if the party has opened it (or walked through it) before: see rt.openedDoors. Any other is a stop.
  const levelKey = `${view.location.dungeon_id}:${view.location.level_number}`;
  const knownDoor = (x, y, direction) => (rt.openedDoors()[levelKey] ?? []).includes(edgeKey(x, y, direction));
  let directions = target.dirs;
  let plannedStop = null;
  if (target.cell) {
    // A route over cells the party has walked; a cell it has only seen is crossed only as the last leg (see routeOverWalked).
    rt.observe(view);
    const key = `${view.location.dungeon_id}:${view.location.level_number}`;
    const walked = new Set(store.memory().walked?.[key] ?? []);
    // Shut doors the party has opened are part of the route. When only a door it never opened leads on, the route goes through
    // it and the walk stops there, saying so.
    const through = ctx.options.stopAtDoors ? false : knownDoor;
    let found = routeOverWalked(level, view.location.position, target.cell, { walked, throughDoors: through });
    if (!found.path && found.reason === 'closed-door' && !ctx.options.stopAtDoors) found = routeOverWalked(level, view.location.position, target.cell, { walked, throughDoors: true });
    if (!found.path) {
      const why = {
        'unknown-cell': `(${target.cell}) is not a cell the party has seen. go only walks over cells on the party's map. Use do with move_party to explore.`,
        'closed-door': `The way to (${target.cell}) crosses a closed door. Open it first (open_door), then go again.`,
        'no-path': `No path of open edges and open doors on the party's map leads to (${target.cell}). A passage may be barred, and go never tries one. Use do with move_party.`,
      }[found.reason];
      throw new UserError(why);
    }
    if (found.stop) {
      const cell = `(${found.stop.cell.join(', ')})`;
      const reasonText = `no route over cells the party has walked leads to (${target.cell.join(', ')}), and the way on goes over ${cell}, a cell the party has seen and never walked. go does not walk the party onto such a cell unless it is the last leg of the route`;
      if (found.path.length === 0) throw new UserError(`The party stays where it is: ${reasonText}. Step onto ${cell} yourself (go with a direction, or do with move_party) if the party means to.`);
      plannedStop = { cell, reasonText };
    }
    if (found.path.length === 0) return ctx.out(`The party is already at (${target.cell[0]}, ${target.cell[1]}).`);
    if (found.legCells) ctx.out(`Route: the last leg crosses ${found.legCells === 1 ? '1 cell' : `${found.legCells} cells`} the party has seen and never walked, ending at (${target.cell.join(', ')}).`);
    directions = found.path;
  }

  const first = view;
  const seenNow = store.seen();
  const events = [];
  const keys = new Set();
  const doorLines = [];
  const shut = [];
  let steps = 0;
  let last = null;
  let reason = null;
  let before = view;
  let cur = view;
  for (const direction of directions) {
    // A door the party passed through swings shut behind it. When the way on is through a shut door the party has opened before,
    // open it and say so. A shut door it has never opened is a stop, as is any shut door with --stop-at-doors.
    const from = cur.location.position;
    if (edgeState(currentLevel(cur), from[0], from[1], direction) === 'door-closed' && (ctx.options.stopAtDoors || !knownDoor(from[0], from[1], direction))) {
      const at = `the door ${direction} of (${from.join(', ')})`;
      const how = `listen at it (do '{"command_type":"listen_at_door","direction":"${direction}","character_id":"<id>"}') or open it (do '{"command_type":"open_door","direction":"${direction}"}'), then go again`;
      const why = ctx.options.stopAtDoors ? `${at} is shut (--stop-at-doors)` : `${at} has never been opened by the party, so go doesn't open it`;
      if (!last) return ctx.out(`The party stays where it is: ${why}. To pass: ${how}.`);
      reason = `${why}. To pass: ${how}`;
      break;
    }
    if (edgeState(currentLevel(cur), from[0], from[1], direction) === 'door-closed') {
      const open = { command_type: 'open_door', direction };
      const opened = await rt.send(open);
      if (!opened.accepted) {
        if (!last) return rt.printRefusal(open, opened.outcome, opened.before);
        ctx.out(`Stopped after ${steps} step${steps === 1 ? '' : 's'}: the door ${direction} of (${cur.location.position.join(', ')}) would not open.`);
        rt.printRefusal(open, opened.outcome, opened.before);
        reason = 'door';
        break;
      }
      events.push(...(opened.outcome.events ?? []));
      doorLines.push(`Opened the door ${direction} of (${cur.location.position.join(', ')}), which had swung shut.`);
      last = opened;
      before = opened.before;
      cur = opened.outcome.view;
    }
    const command = { command_type: 'move_party', direction };
    const sent = await rt.send(command);
    if (!sent.accepted) {
      if (steps === 0 && !last) return rt.printRefusal(command, sent.outcome, sent.before);
      ctx.out(`Stopped after ${steps} step${steps === 1 ? '' : 's'}: the next step was refused.`);
      rt.printRefusal(command, sent.outcome, sent.before);
      reason = 'refused';
      break;
    }
    steps += 1;
    before = sent.before;
    last = sent;
    cur = sent.outcome.view;
    events.push(...(sent.outcome.events ?? []));
    for (const e of sent.outcome.events ?? []) {
      if (e.event_type === 'door' && String(e.code).includes('swung_shut')) shut.push({ step: steps, line: `The door ${e.direction} of (${e.x}, ${e.y}) swung shut behind the party.` });
    }
    const after = sent.outcome.view;
    const scene = rt.sceneFor(after);
    const fresh = scene.textKeys.filter((k) => !seenNow.has(k));
    fresh.forEach((k) => {
      seenNow.add(k);
      keys.add(k);
    });
    const loud = (sent.outcome.events ?? []).filter((e) => e.visibility !== 'referee' && !GO_QUIET.has(e.event_type));
    const hidden = (sent.outcome.events ?? []).some((e) => e.visibility === 'referee' && !GO_QUIET.has(e.event_type) && e.event_type !== 'detection_rolled');
    const level2 = currentLevel(after);
    const here = after.location.position;
    const onTransition = (level2?.transitions ?? []).some((t) => t.kind !== 'passage' && t.position[0] === here[0] && t.position[1] === here[1]);
    const hpMoved = JSON.stringify((sent.before.party ?? []).map((m) => m.current_hp)) !== JSON.stringify((after.party ?? []).map((m) => m.current_hp));
    const wasDark = inTheDark(sent.before);
    // One light warning for each game turn, so a torch with a turn left doesn't stop every walk after one step.
    const turn = clockParts(after.clock_rounds ?? 0).turns;
    const warnNow = shouldWarnLight(scene.lightLow, store.meta().lightWarnTurn, turn);
    if (after.mode !== 'exploring') reason = `the party is now in ${after.mode} mode`;
    else if (loud.length) reason = `something happened (${[...new Set(loud.map((e) => e.event_type.replace(/_/g, ' ')))].join(', ')})`;
    else if (hidden) reason = 'a line went to the referee\'s screen';
    else if (fresh.length) reason = `something new: ${[...new Set(fresh.map((k) => ({ a: 'an area description', f: 'a feature', j: 'a journal entry' })[k[0]]))].join(', ')}`;
    else if (inTheDark(after) && !wasDark) reason = 'the light went out';
    else if (warnNow) {
      store.updateMeta({ lightWarnTurn: turn });
      reason = 'the light is nearly spent';
    } else if (hpMoved) reason = 'hit points changed';
    else if (onTransition && steps < directions.length) reason = 'there is a way up, down, or through here';
    if (reason) break;
  }
  const finalView = last.outcome.view;
  const facts = { events, view: finalView, messages: [] };
  const logged = rt.logPlayer({ command: { command_type: 'move_party', direction: directions[0] }, before: first, outcome: facts, via: 'go', cells: steps, newText: [...keys] });
  store.saveSeen(seenNow);
  rt.printFeed({ outcome: last.outcome, before, quietIfEmpty: true });
  // The last step's own feed already says a door swung shut, so only the earlier ones are listed here.
  [...doorLines, ...shut.filter((s) => s.step !== steps || last.outcome.events.every((e) => e.event_type !== 'door')).map((s) => s.line)].forEach((l) => ctx.out(`  ${l}`));
  rt.printHp(first, finalView);
  if (reason) ctx.out(`Stopped after ${steps} of ${directions.length} step${directions.length === 1 ? '' : 's'}: ${reason}.`);
  else if (plannedStop) ctx.out(`Stopped before ${plannedStop.cell} after ${steps} step${steps === 1 ? '' : 's'}: ${plannedStop.reasonText}. Step onto it yourself if the party means to.`);
  else ctx.out(`Arrived at (${finalView.location.position[0]}, ${finalView.location.position[1]}) after ${steps} step${steps === 1 ? '' : 's'}.`);
  rt.printScene(finalView, { hpLine: false });
  void logged;
}

// ---------------------------------------------------------------- battle

export async function verbBattle(ctx, slot, rest) {
  const { rt, store } = useSlot(ctx, slot);
  const view = await rt.getView();
  ctx.renderer.learn(view);
  if (!rest.length) {
    ctx.out('battle plays one round for the party from short orders, and never more than one.');
    ctx.out('  battle "attack g1"                            everyone who has to declare attacks group 1');
    ctx.out('  battle "attack g1" Bo="cast sleep g1" Cy=hold   a default order and exceptions, by name, id, or number');
    ctx.out('  battle front="attack g1 close" back="throw oil_flask g1"');
    ctx.out('Orders: attack [group] [close] [with <weapon>] [backstab] | close [group] | advance [group] | hold | retreat | withdraw [swap <member>] | turn | throw <item> [group] | use <item> [target...] | cast <spell> [mode] [target...] [reversed] | hide | {raw json}');
    ctx.out('Add --dry to check the orders with the server without playing the round.');
    ctx.out('An order the game would refuse is replaced for that member, so one member never sinks the round: an attack that is too far becomes an advance, and anything else becomes a hold. Each replacement is printed. Add --strict to refuse the round instead.');
    return;
  }
  let round;
  try {
    round = buildRound(rest, view);
  } catch (error) {
    if (error instanceof OrderError) throw new UserError(error.message);
    throw error;
  }
  const previewPath = `/v1/sessions/${rt.meta.sessionId}/battle-round/preview`;
  const previewRounds = async (declarations) => (await ctx.client.post(previewPath, { declarations })).rejections ?? {};
  let substituted = new Set();
  if (!ctx.options.strict && !ctx.options.dry) {
    try {
      const checked = await substituteRefused(round.declarations, view, previewRounds, (list) => ctx.renderer.refusal({ rejections: list }, view).join(' '));
      round.declarations = checked.declarations;
      round.notes.push(...checked.notes);
      substituted = checked.substituted;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      round.notes.push('The server could not check the orders first, so they go as given.');
    }
  }
  ctx.out('Orders for this round:');
  describeDeclarations(round.declarations, view).forEach((l, i) => ctx.out(substituted.has(round.declarations[i].character_id) ? `${l}  [substituted]` : l));
  round.notes.forEach((n) => ctx.out(`  Note: ${n}`));
  if (ctx.options.dry) {
    const preview = await ctx.client.post(`/v1/sessions/${rt.meta.sessionId}/battle-round/preview`, { declarations: round.declarations });
    const bad = Object.entries(preview.rejections ?? {}).filter(([, list]) => list.length);
    if (!bad.length) return ctx.out('The server would accept these orders. Nothing was played.');
    for (const [id, list] of bad) {
      const name = view.party.find((m) => m.id === id)?.name ?? id;
      ctx.out(`  ${name}: ${ctx.renderer.refusal({ rejections: list }, view).join(' ')} (${list.map((r) => r.code).join(', ')})`);
    }
    return ctx.out('Nothing was played. Fix the orders and run battle again.');
  }
  const command = { command_type: 'resolve_battle_round', declarations: round.declarations };
  const { accepted, outcome, before } = await rt.send(command);
  if (!accepted) {
    rt.printRefusal(command, outcome, before);
    return ctx.out('  No round was played. Change the orders and run battle again.');
  }
  const fresh = takeNewText(store, rt.sceneFor(outcome.view));
  rt.logPlayer({ command, before, outcome, newText: fresh });
  rt.printFeed({ outcome, before });
  const changes = sceneHpChanges(before, outcome.view);
  ctx.out(changes.length ? 'Hit point changes:' : 'No hit point changed.');
  changes.forEach((c) => ctx.out(`  ${c}.`));
  const conditions = conditionChanges(before, outcome.view);
  if (conditions.length) {
    ctx.out('Condition changes:');
    conditions.forEach((c) => ctx.out(`  ${c}.`));
  }
  const mode = outcome.view.mode;
  ctx.out(
    {
      battle: 'One round played. The battle goes on: decide again, then run battle with new orders.',
      encounter: 'One round played. The party is in an encounter again (a chase or a standoff). Run `help` to see what is legal.',
      exploring: 'One round played. The battle is over and the party is exploring.',
      game_over: 'One round played. Every member of the party is down or dead.',
      victory: 'One round played. The adventure is won.',
    }[mode] ?? `One round played. The party is ${mode}.`,
  );
  rt.printScene(outcome.view, { hpLine: false });
}

// ---------------------------------------------------------------- light

export async function verbLight(ctx, slot, rest) {
  const { rt, store } = useSlot(ctx, slot);
  let view = await rt.getView();
  ctx.renderer.learn(view);
  const s = view.supplies;
  if (s && (s.light_burning_rounds > 0 || s.light_permanent) && !ctx.options.force) {
    throw new UserError(`A light is already burning (${s.light_permanent ? 'with no end' : `${Math.floor(s.light_burning_rounds / 60)} turns left`}). Lighting another would use up a second torch or oil flask. Pass --force to light one anyway.`);
  }
  const has = (m, id) => (m.inventory?.items ?? []).some((i) => (i.template?.id ?? i.item_id ?? i.id) === id && (i.quantity ?? 1) > 0);
  const living = (view.party ?? []).filter((m) => !(m.conditions ?? []).includes('dead'));
  const named = rest.find((w) => living.some((m) => m.name.toLowerCase() === w.toLowerCase() || m.id === w));
  const itemWord = rest.find((w) => ['torch', 'lantern'].includes(w));
  const member = named ? living.find((m) => m.name.toLowerCase() === named.toLowerCase() || m.id === named) : living.find((m) => has(m, 'tinder_box')) ?? living.find((m) => has(m, 'torch') || has(m, 'lantern')) ?? living[0];
  if (!member) throw new UserError('Nobody in the party can light anything.');
  const item = itemWord ?? (has(member, 'lantern') && has(member, 'oil_flask') ? 'lantern' : 'torch');
  const tries = Number(ctx.options.tries ?? 10);
  const first = view;
  const events = [];
  let attempts = 0;
  let last = null;
  let before = view;
  while (attempts < tries) {
    const command = { command_type: 'light_source', character_id: member.id, item_id: item };
    const sent = await rt.send(command);
    if (!sent.accepted) {
      if (attempts === 0) return rt.printRefusal(command, sent.outcome, sent.before);
      rt.printRefusal(command, sent.outcome, sent.before);
      break;
    }
    attempts += 1;
    before = sent.before;
    last = sent;
    events.push(...(sent.outcome.events ?? []));
    const v = sent.outcome.view;
    if (!((v.supplies?.light_burning_rounds ?? 0) > 0 || v.supplies?.light_permanent) && attempts < tries) rt.printFeed({ outcome: sent.outcome, before: sent.before, quietIfEmpty: true });
    if ((v.supplies?.light_burning_rounds ?? 0) > 0 || v.supplies?.light_permanent) break;
  }
  if (!last) return;
  const finalView = last.outcome.view;
  const fresh = takeNewText(store, rt.sceneFor(finalView));
  rt.logPlayer({ command: { command_type: 'light_source', character_id: member.id, item_id: item }, before: first, outcome: { events, view: finalView }, via: 'light', attempts, newText: fresh });
  rt.printFeed({ outcome: last.outcome, before });
  const lit = (finalView.supplies?.light_burning_rounds ?? 0) > 0 || finalView.supplies?.light_permanent;
  ctx.out(lit ? `${member.name}'s ${item} is lit after ${attempts} attempt${attempts === 1 ? '' : 's'}.` : `No light after ${attempts} attempt${attempts === 1 ? '' : 's'}. Run light again to keep trying, or check the pack with sheet.`);
  // --force lights a second source while one burns. The events say nothing of the first, but the view's effects list every
  // light with its time left, so say what became of each one that was burning.
  if (lit) earlierLightLines(first, finalView).forEach((l) => ctx.out(`  ${l}`));
  rt.printScene(finalView);
}

/** The time left on a light, in words. */
const lightTime = (rounds) => (rounds < 60 ? 'less than one turn left' : `${Math.floor(rounds / 60)} turn${Math.floor(rounds / 60) === 1 ? '' : 's'} left`);

/** What became of each light that burned before a new one was lit: it burns on, or it went out. Empty when none burned. */
export function earlierLightLines(before, after) {
  const names = new Map((after.party ?? before.party ?? []).map((m) => [m.id, m.name]));
  const now = (after.effects ?? []).filter((e) => e.kind === 'light');
  const lines = [];
  for (const old of (before.effects ?? []).filter((e) => e.kind === 'light')) {
    const same = now.find((e) => e.character_id === old.character_id && (e.remaining_rounds ?? Infinity) <= (old.remaining_rounds ?? Infinity));
    const who = names.get(old.character_id) ?? old.character_id;
    lines.push(same
      ? `The light ${who} already carried still burns (${same.remaining_rounds == null ? 'no end' : lightTime(same.remaining_rounds)}), so two lights burn together and the supplies line counts the longer one.`
      : `The light ${who} already carried is no longer burning.`);
  }
  return lines;
}

// ---------------------------------------------------------------- prepare

/** Send one command from a helper verb: print a refusal, or log it, print its feed, and return the outcome. */
async function sendLogged(rt, store, command, ctx) {
  const sent = await rt.send(command);
  if (!sent.accepted) {
    rt.printRefusal(command, sent.outcome, sent.before);
    return null;
  }
  const fresh = takeNewText(store, rt.sceneFor(sent.outcome.view));
  rt.logPlayer({ command, before: sent.before, outcome: sent.outcome, via: 'prepare', newText: fresh });
  rt.printFeed({ outcome: sent.outcome, before: sent.before, quietIfEmpty: true });
  void ctx;
  return sent.outcome;
}

export async function verbPrepare(ctx, slot) {
  const { rt, store, meta } = useSlot(ctx, slot);
  let view = await rt.getView();
  ctx.renderer.learn(view);
  if (!['town', 'exploring'].includes(view.mode)) throw new UserError(`The party is ${view.mode}, and spells are prepared in town or while exploring. Run \`help\` to see what is legal.`);
  const spec = new Map((meta.party ?? []).map((p) => [p.name, p.spells ?? []]));
  const casters = (view.party ?? []).filter((m) => !(m.conditions ?? []).includes('dead') && ((m.spell_book ?? []).length > 0 || (m.spell_slots ?? []).some((n) => n > 0)));
  if (!casters.length) return ctx.out('Nobody in the party casts spells, so there is nothing to prepare.');
  const picks = casters.map((m) => ({ member: m, ...planSpells(m, spec.get(m.name) ?? [], view.spell_levels) }));
  const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
  const filling = picks.filter((p) => p.ids.length);
  if (filling.length && filling.every((p) => same((p.member.memorized_spells ?? []).map((s) => s.spell_id ?? s), p.ids)) && !ctx.options.force) {
    return ctx.out('Every caster already has every slot filled as prepare would fill it, so there is nothing to prepare. Pass --force to prepare again.');
  }
  if (filling.some((p) => p.member.needs_sleep_to_prepare) && !ctx.options.noRest) {
    ctx.out('A caster needs a night\'s rest before preparing spells, so the party rests a night first (48 turns). Pass --no-rest to skip it.');
    if (!(await sendLogged(rt, store, { command_type: 'rest', kind: 'night' }, ctx))) return;
  }
  let outcome = null;
  for (const pick of picks) {
    if (!pick.ids.length) {
      ctx.out(`${pick.member.name} has no spell slot the server offers a spell for${pick.skipped.length ? ` (spell level ${pick.skipped.join(', ')})` : ''}, so there is nothing to prepare.`);
      continue;
    }
    if (pick.skipped.length) ctx.out(`${pick.member.name} has a slot at spell level ${pick.skipped.join(', ')} and the server offers no spell for it, so that slot stays empty.`);
    ctx.out(`${pick.member.name} prepares ${pick.ids.join(', ')} (from ${pick.from}).`);
    outcome = (await sendLogged(rt, store, { command_type: 'prepare_spells', character_id: pick.member.id, selections: pick.ids.map((spell_id) => ({ spell_id })) }, ctx)) ?? outcome;
  }
  view = await rt.getView();
  ctx.out(`The game clock reads ${formatClock(view.clock_rounds)}. A night's rest and each caster's preparing take game time, so a trip that assumes daylight should leave when the arrival hour suits it.`);
  if (view.location?.kind === 'town') travelLines(view, store.adventure()).forEach((l) => ctx.out(l));
  const stillNone = castersWithNothingMemorized(view);
  if (stillNone.length) ctx.out(`${stillNone.map((m) => m.name).join(' and ')} still ${stillNone.length === 1 ? 'has' : 'have'} nothing memorized. Run \`help prepare_spells\` and send it by hand.`);
  void outcome;
  void prepareHint;
}

// ---------------------------------------------------------------- sheet, journal, help

const compactItem = (i) => `${i.quantity ?? 1} ${i.template?.id ?? i.display ?? i.item_id ?? i.id ?? '?'}${i.instance_id ? ` [${i.instance_id}]` : ''}`;

export async function verbSheet(ctx, slot, rest) {
  const { rt } = useSlot(ctx, slot);
  const view = await rt.getView();
  const wanted = rest[0]?.toLowerCase();
  const members = (view.party ?? []).filter((m) => !wanted || m.name.toLowerCase().startsWith(wanted) || m.id === wanted);
  if (!members.length) throw new UserError(`No party member matches "${rest[0]}". The party: ${view.party.map((m) => `${m.name} [${m.id}]`).join(', ')}.`);
  for (const m of members) {
    const inv = m.inventory ?? {};
    ctx.out(`${m.id} ${m.name}, ${m.class_name} ${m.level} (${m.alignment}), ${m.current_hp}/${m.max_hp} hp, AC ${m.armour_class}, THAC0 ${m.thac0}, XP ${m.xp}/${m.xp_next_level ?? 'top level'}${(m.conditions ?? []).length ? `, ${m.conditions.join(', ')}` : ''}`);
    ctx.out(`  scores ${JSON.stringify(m.scores)}; saves ${JSON.stringify(m.saves)}; moves ${m.encounter_rate_feet} ft a round in a fight`);
    if (Object.keys(m.thief_skills ?? {}).length) ctx.out(`  thief skills ${JSON.stringify(m.thief_skills)}`);
    ctx.out(`  wielding ${JSON.stringify((inv.wielded ?? []).map((w) => w.template?.id ?? w.display ?? w.instance_id))}, armour ${inv.worn_armour?.template?.id ?? 'none'}, shield ${inv.shield ? 'yes' : 'no'}`);
    ctx.out(`  pack: ${(inv.items ?? []).map(compactItem).join('; ') || 'empty'}`);
    // A valuable by the name the sheet gives it and the phrase the feed uses for it, so the two can be matched.
    const valuables = (inv.valuables ?? []).map((v) => `${v.name || v.kind}${v.phrase ? ` (the feed says "${v.phrase}")` : ''}, ${v.value_gp} gp [${v.instance_id}]`);
    ctx.out(`  purse ${JSON.stringify(inv.purse ?? {})}; valuables: ${valuables.join('; ') || 'none'}`);
    if ((m.spell_book ?? []).length || (m.memorized_spells ?? []).length) {
      ctx.out(`  spell book ${JSON.stringify(m.spell_book)}; memorized ${JSON.stringify((m.memorized_spells ?? []).map((s) => s.spell_id ?? s))}; preparable ${JSON.stringify(m.preparable_spells ?? [])}${m.needs_sleep_to_prepare ? ' (needs a night\'s rest before preparing)' : ''}`);
    }
  }
  const lines = spellLines({ ...view, party: members });
  if (lines.length) {
    ctx.out('Spell modes:');
    lines.forEach((l) => ctx.out(l));
  }
}

export async function verbJournal(ctx, slot) {
  const { rt } = useSlot(ctx, slot);
  const view = await rt.getView();
  if (!(view.journal ?? []).length) return ctx.out('The journal is empty.');
  for (const entry of view.journal) ctx.out(`[${formatClock(entry.rounds)}] ${entry.text}`);
}

export async function verbHelp(ctx, slot, rest) {
  const help = createHelp(ctx.client);
  if (ctx.options.all) return (await help.all()).forEach((l) => ctx.out(l));
  if (rest[0]) {
    try {
      return (await help.command(rest[0], rest[1])).forEach((l) => ctx.out(l));
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 404) throw error;
      const near = nearestNames(rest[0], await help.names());
      throw new UserError(`No command is named "${rest[0]}". The nearest are: ${near.join(', ')}. \`help --all\` lists every command by mode.`);
    }
  }
  const { rt, meta } = useSlot(ctx, slot);
  const view = await rt.getView();
  ctx.renderer.learn(view);
  (await help.legal(meta.sessionId, view, (list) => ctx.renderer.refusal({ rejections: list }, view).join(' '))).forEach((l) => ctx.out(l));
}

// ---------------------------------------------------------------- log, ledger

function entryLine(e) {
  const when = formatClock(e.clock ?? 0);
  if (e.kind === 'referee') {
    return `#${e.n} ${when} ${e.site}${e.areaName ? `/${e.areaName}` : ''} REFEREE ${e.verb}${(e.commands ?? []).length ? ` [${e.commands.join(', ')}]` : ''}${e.noteText ? ` "${e.noteText.slice(0, 80)}"` : ''}`;
  }
  const pos = e.position ? ` (${e.position[0]},${e.position[1]})` : '';
  const tags = [e.via ? `via ${e.via}${e.attempts > 1 ? ` x${e.attempts}` : ''}` : '', e.cells ? `${e.cells} cell${e.cells === 1 ? '' : 's'}` : '', e.newText ? 'new text' : '', e.encounterOpened ? 'encounter' : '', (e.deaths ?? []).length ? `died: ${e.deaths.map((d) => d.name).join(', ')}` : ''].filter(Boolean);
  return `#${e.n} ${when} ${e.site}${e.areaName ? `/${e.areaName}` : ''}${pos} ${e.commandType}${tags.length ? ` [${tags.join('; ')}]` : ''}`;
}

export async function verbLog(ctx, slot) {
  const { store, meta } = useSlot(ctx, slot, { readOnly: true });
  const entries = store.entries();
  const refused = store.refused();
  const setup = store.setup();
  if (ctx.options.json) {
    return ctx.out(JSON.stringify({ header: meta, setup, entries, refused }, null, 2));
  }
  ctx.out(`Slot ${slot}: tool ${meta.tool}; bxapi ${meta.apiVersion}, engine ${meta.engineVersion}; adventure ${meta.adventureFile} (sha256 ${String(meta.adventureHash).slice(0, 16)}); game seed ${meta.seed}; character seeds ${(meta.characterSeeds ?? []).join(', ')}; feed text ${meta.feedText}; status ${meta.status}.`);
  if (setup.length) ctx.out(`Setup before play, not counted as commands or referee occasions: ${setup.map((e) => `${e.character} ${e.step} (award ${e.command?.amount})`).join('; ')}.`);
  if (ctx.options.counts) {
    ctx.out(formatCounts(computeCounts(entries, refused)));
    return;
  }
  const shown = ctx.options.n ? entries.slice(-Number(ctx.options.n)) : entries;
  shown.forEach((e) => ctx.out(entryLine(e)));
  ctx.out(`${entries.filter((e) => e.kind !== 'referee').length} accepted player commands, ${occasionCount(entries)} referee occasions. ${refused.length} refused command${refused.length === 1 ? ' is' : 's are'} kept apart and not shown.`);
  if (shown.length < entries.length) ctx.out(`(Showing the last ${shown.length} of ${entries.length} entries. Leave off -n to see all.)`);
}

export async function verbLedger(ctx, slot) {
  const { store } = useSlot(ctx, slot, { readOnly: true });
  ctx.out(formatLedger(computeLedger(store.entries())));
}

// ---------------------------------------------------------------- slots, end, brief, fork

export async function verbSlots(ctx) {
  const agent = agentName();
  const slots = ownSlots(ctx.root);
  if (!slots.length) return ctx.out(agent ? `You have no slots yet (slot names start with ${agent}). Start one with: node tools/play.mjs ${agent}-<part>-<seed> new '<party json>' <seed>` : 'No slots yet. Start one with: node tools/play.mjs <slot> new \'<party json>\' <seed>');
  if (agent) ctx.out(`Slots that start with ${agent}:`);
  for (const s of slots) {
    const m = s.meta;
    ctx.out(`${s.slot}: ${m.status}${m.brief ? ', brief' : ''}; ${m.adventureName ?? m.adventureFile}; seed ${m.seed}; ${s.commands} commands${s.last ? `; last at ${formatClock(s.last.clock ?? 0)} in ${s.last.siteName ?? s.last.site}` : ''}; party ${(m.party ?? []).map((p) => p.name).join(', ')}`);
  }
}

async function endGame(ctx, slot, { quiet = false } = {}) {
  const store = openSlot(ctx.root, slot);
  const meta = store.meta();
  if (!meta) throw new UserError(`No game in slot "${slot}".`);
  if (meta.status === 'ended') return quiet ? undefined : ctx.out(`The game in slot "${slot}" had already ended.`);
  try {
    await ctx.client.del(`/v1/sessions/${meta.sessionId}`);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
  }
  const shared = listSlots(ctx.root).some((s) => s.slot !== slot && s.meta.status === 'active' && s.meta.adventureId === meta.adventureId);
  if (!shared) await ctx.client.del(`/v1/adventures/${meta.adventureId}`).catch(() => {});
  store.updateMeta({ status: 'ended', endedAt: new Date().toISOString() });
  if (!quiet) ctx.out(`Deleted the game in slot "${slot}" from the server and marked the slot ended. Its log stays: log, ledger.`);
}

export async function verbEnd(ctx, slot) {
  await endGame(ctx, slot);
}

export async function verbBrief(ctx, slot, rest) {
  const { store } = useSlot(ctx, slot, { readOnly: true });
  const word = (rest[0] ?? '').toLowerCase();
  if (!['on', 'off'].includes(word)) return ctx.out(`Brief is ${store.meta().brief ? 'on' : 'off'} for slot "${slot}". Set it with: brief on | brief off. Any verb also takes --brief or --full for one call.`);
  store.updateMeta({ brief: word === 'on' });
  ctx.out(`Brief output is ${word} by default for slot "${slot}".`);
}

export async function verbFork(ctx, slot, rest) {
  const target = rest[0];
  if (!target || !SLOT_NAME.test(target)) throw new UserError('fork needs a new slot name: fork <slot> <new-slot>');
  if (agentName() && !target.startsWith(agentName())) throw new UserError(`$PLAY_AGENT is ${agentName()}, so a slot name starts with it. "${target}" doesn't.`);
  const { store, meta } = useSlot(ctx, slot);
  const next = openSlot(ctx.root, target);
  if (next.exists()) throw new UserError(`Slot "${target}" already exists. Pick another name.`);
  const save = await ctx.client.post(`/v1/sessions/${meta.sessionId}/saves`, { label: `fork to ${target}` });
  const restored = await ctx.client.post(`/v1/saves/${save.id}/restore`, { name: target });
  await ctx.client.del(`/v1/saves/${save.id}`).catch(() => {});
  mkdirSync(next.dir, { recursive: true });
  for (const name of ['adventure.json', 'log.jsonl', 'refused.jsonl', 'referee-log.jsonl', 'setup.jsonl', 'notes.jsonl', 'seen.json', 'last-scene.json', 'map-memory.json']) {
    if (existsSync(join(store.dir, name))) copyFileSync(join(store.dir, name), join(next.dir, name));
  }
  next.saveMeta({ ...meta, slot: target, sessionId: restored.id, forkedFrom: slot, created: new Date().toISOString(), status: 'active' });
  ctx.out(`Copied slot "${slot}" to "${target}" at this moment, with its log. The dice continue from the same state, so the same commands give the same rolls.`);
}

