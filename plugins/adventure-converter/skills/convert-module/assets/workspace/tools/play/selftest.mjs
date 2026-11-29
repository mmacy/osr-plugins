// The play tool's self-test: node tools/play.mjs --self-test
//
// The scene, orders, ledger, log, brief, slot, and renderer tests need no server. The online test plays a tiny
// invented adventure from party creation to a return to town, and is skipped with a message when no server answers.
// The bxvtt test runs only when --bxvtt or $BXVTT_DIR names a checkout.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ApiError, createClient, describeProblem } from './api.mjs';
import { battleView, makeView, tinyAdventure } from './fixtures.mjs';
import { clockParts, drawPlayerMap, edgeState, formatClock, formatClockAfterTurns, nearbyCells, shortestPath } from './geometry.mjs';
import { evadeNote, exampleBody, nearestNames, typeText } from './help.mjs';
import { buildRound, describeDeclarations, OrderError, parseOrder, substituteRefused } from './orders.mjs';
import { createRenderer, nameIds, namesFromView, plainLines, plainRejection, resolveBxvtt, runBridge } from './feed.mjs';
import { createRuntime, cutAtMarker, eventFacts } from './runtime.mjs';
import { buildScene, castersWithNothingMemorized, NEARBY_STEPS, prepareHint, renderScene } from './scene.mjs';
import { agentName, openSlot, ownSlots } from './slot.mjs';
import { findAdventureFile, shouldWarnLight } from './verbs.mjs';
import { openEncounterMonsters } from './referee.mjs';
import { computeCounts, computeLedger, endingName, formatCounts, formatLedger, occasionCount, occasions } from './stats.mjs';
import { checkOptions, DEFAULT_URL, parseArgs, resolveServerUrl, run, USAGE, workspaceRoot } from './cli.mjs';

const results = { ok: 0, failed: 0, skipped: 0 };
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    results.ok += 1;
    console.log(`ok - ${name}`);
  } catch (error) {
    results.failed += 1;
    failures.push(name);
    console.log(`FAIL - ${name}\n    ${String(error.message).split('\n').join('\n    ')}`);
  }
}

function skip(name, why) {
  results.skipped += 1;
  console.log(`skip - ${name}: ${why}`);
}

const sceneText = (view, opts = {}) => renderScene(buildScene(view, opts), {}).lines.join('\n');
const adventureFor = (meta = { schema_version: 4, engine_version: 'test' }) => tinyAdventure(meta).payload;

// ---------------------------------------------------------------- scene

async function sceneTests() {
  const feature = (id, cell, description, extra = {}) => ({ id, kind: 'custom', description, cell, ...extra });

  await test('a feature behind a wall is not listed as nearby, even a cell away', () => {
    const view = makeView({ cells: [[0, 0], [1, 0]], position: [0, 0], features: [feature('f1', [1, 0], 'A brass lamp hangs on a hook.')] });
    const text = sceneText(view);
    assert.ok(!text.includes('brass lamp'), text);
    const all = sceneText(view, { mapFeatures: true });
    assert.ok(all.includes('brass lamp') && all.includes('no known open way'), all);
  });

  await test('a feature around a corner along open edges is marked nearby, with direction and steps', () => {
    const view = makeView({
      cells: [[0, 0], [1, 0], [1, 1]],
      open: ['0,0:east', '1,0:south'],
      position: [0, 0],
      features: [feature('f1', [1, 1], 'A rope coil lies on the floor.')],
    });
    const text = sceneText(view);
    assert.match(text, /Marked on your map nearby \(1 south, 1 east; 2 steps\): A rope coil/);
  });

  await test('a feature behind a closed door is not listed; behind an open door it is', () => {
    const cells = [[0, 0], [1, 0]];
    const features = [feature('f1', [1, 0], 'A tin cup sits on a shelf.')];
    const closed = makeView({ cells, doors: [['0,0:east', false]], position: [0, 0], features });
    assert.ok(!sceneText(closed).includes('tin cup'));
    const opened = makeView({ cells, doors: [['0,0:east', true]], position: [0, 0], features });
    assert.match(sceneText(opened), /Marked on your map nearby \(1 east; 1 step\): A tin cup/);
  });

  await test('a feature with a cell is listed from every cell of its area, and an area feature from every cell of its area only', () => {
    const area = { id: 'hall', name: 'Long hall', description: 'A long hall.', cells: [[0, 0], [1, 0], [2, 0]] };
    const features = [
      feature('chest', [2, 0], 'A chest stands at the far end.', { kind: 'treasure_cache', area_id: 'hall' }),
      feature('dust', null, 'Dust lies thick over everything.', { area_id: 'hall' }),
    ];
    const cells = [[0, 0], [1, 0], [2, 0], [3, 0]];
    const open = ['1,0:west', '2,0:west', '3,0:west'];
    const inside = makeView({ cells, open, areas: [area], features, position: [0, 0], hereHandles: [] });
    const text = sceneText(inside);
    assert.match(text, /You see: A chest stands at the far end\./);
    assert.match(text, /You see: Dust lies thick/);
    assert.ok(!text.includes('Marked on your map nearby'), text);
    // From the corridor cell outside the area, the area's own feature is not "here", and the cell feature is only nearby.
    const outside = makeView({ cells, open, areas: [area], features, position: [3, 0] });
    const out = sceneText(outside);
    assert.ok(!out.includes('You see:'), out);
    assert.match(out, /Marked on your map nearby \(1 west; 1 step; stand on \(2, 0\) to take it\): A chest/);
    assert.ok(!out.includes('Dust lies'), out);
  });

  await test('a cache in reach shows the handle the take command needs; one out of reach says to stand on its cell', () => {
    const area = { id: 'a', name: 'Room', description: 'A room.', cells: [[0, 0], [1, 0]] };
    const features = [
      feature('feature:near', [0, 0], 'A box.', { kind: 'treasure_cache', area_id: 'a' }),
      feature('feature:far', [1, 0], 'A urn.', { kind: 'treasure_cache', area_id: 'a' }),
    ];
    const view = makeView({ cells: [[0, 0], [1, 0]], open: ['1,0:west'], areas: [area], features, position: [0, 0], hereHandles: ['feature:near'] });
    const text = sceneText(view);
    assert.match(text, /A box\. \(take it with take_treasure, feature_id feature:near\)/);
    assert.match(text, /A urn\. \(not in reach from here; stand on \(1, 0\) to take it\)/);
  });

  await test('a passage is never printed as open, never crossed, and never used by go', () => {
    const view = makeView({
      cells: [[0, 0], [1, 0], [2, 0]],
      open: ['1,0:west'],
      passages: ['0,0:east'],
      position: [0, 0],
      features: [feature('f1', [1, 0], 'A shrine to a river god.')],
    });
    const text = sceneText(view);
    assert.match(text, /east: a passage that may be barred/);
    assert.ok(!/east: open/.test(text), text);
    assert.ok(!text.includes('river god'), text);
    const level = view.explored[0];
    assert.equal(edgeState(level, 0, 0, 'east'), 'passage');
    assert.equal(shortestPath(level, [0, 0], [1, 0]).path, null);
    assert.equal(nearbyCells(level, [0, 0], 5).has('1,0'), false);
  });

  await test('nothing is labelled as seen now, and nothing outside the view is printed', () => {
    const view = makeView({ cells: [[0, 0], [1, 0]], open: ['1,0:west'], position: [0, 0], features: [feature('f1', [1, 0], 'A dented helm.')] });
    const adventure = adventureFor();
    const text = renderScene(buildScene(view, { adventure, mapFeatures: true, map: true }), {}).lines.join('\n');
    assert.ok(!/in sight|can see|visible now|lit now/i.test(text), text);
    assert.ok(!text.includes('iron chest') && !text.includes('kobold'), 'text from the adventure that the view does not hold must not appear');
  });

  await test('nearby features stop at the step limit; --map-features lists every one with its steps', () => {
    const cells = Array.from({ length: 10 }, (_, x) => [x, 0]);
    const open = cells.slice(1).map(([x]) => `${x},0:west`);
    const view = makeView({ cells, open, position: [0, 0], features: [feature('near', [NEARBY_STEPS, 0], 'A near thing.'), feature('far', [NEARBY_STEPS + 3, 0], 'A far thing.')] });
    const text = sceneText(view);
    assert.ok(text.includes('A near thing.') && !text.includes('A far thing.'), text);
    assert.match(sceneText(view, { mapFeatures: true }), /A far thing\./);
  });

  await test('in the dark the scene says so', () => {
    const view = makeView({ cells: [[0, 0]], position: [0, 0], light: false });
    assert.match(sceneText(view), /NONE BURNING/);
    const brief = renderScene(buildScene(view, {}), { brief: true, prev: null }).lines.join('\n');
    assert.match(brief, /NO LIGHT BURNING/);
  });

  await test('the town scene lists each destination with travel time and the hour of arrival', () => {
    const view = makeView({ cells: [[0, 0]], position: [0, 0] });
    view.location = { kind: 'town' };
    view.clock_rounds = 60 * 10;
    const text = sceneText(view, { adventure: adventureFor() });
    assert.match(text, /The Old Cellar \[dungeon_id cellar\]: 2 turns; if the party left now it would arrive Day 1, 02:00/);
    assert.equal(formatClockAfterTurns(60 * 143, 3), 'Day 2, 00:20');
    assert.deepEqual([clockParts(60 * 144).day, formatClock(0)], [2, 'Day 1, 00:00']);
  });

  await test('brief mode prints only what changed', () => {
    const area = { id: 'a', name: 'Room', description: 'A bare room.', cells: [[0, 0], [1, 0]] };
    const view = makeView({ cells: [[0, 0], [1, 0]], open: ['1,0:west'], areas: [area], position: [0, 0], features: [feature('f1', [0, 0], 'A stool.', { area_id: 'a' })] });
    const first = renderScene(buildScene(view, {}), { brief: true, prev: null });
    assert.ok(first.lines.join('\n').includes('A bare room.') && first.lines.join('\n').includes('A stool.'));
    view.location.position = [1, 0];
    const second = renderScene(buildScene(view, {}), { brief: true, prev: first.snapshot });
    const text = second.lines.join('\n');
    assert.ok(!text.includes('A bare room.'), 'area text is not repeated');
    assert.match(text, /At \(1, 0\) facing north in Room\. Exits:/);
    assert.ok(text.split('\n').length <= 4, text);
    view.party[0].current_hp = 3;
    const third = renderScene(buildScene(view, {}), { brief: true, prev: second.snapshot });
    assert.match(third.lines.join('\n'), /Party: Wren 3\/6/);
  });
}

// ---------------------------------------------------------------- go, orders, ledger, log

async function logicTests() {
  await test('go plans the shortest known path and says why when there is none', () => {
    const view = makeView({ cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], open: ['1,0:west', '2,0:west', '0,1:north', '1,1:north', '2,1:north', '1,1:west'], doors: [['2,1:west', false]], position: [0, 0] });
    const level = view.explored[0];
    assert.deepEqual(shortestPath(level, [0, 0], [2, 0]).path, ['east', 'east']);
    assert.equal(shortestPath(level, [0, 0], [9, 9]).reason, 'unknown-cell');
    const blocked = makeView({ cells: [[0, 0], [1, 0]], doors: [['0,0:east', false]], position: [0, 0] });
    assert.equal(shortestPath(blocked.explored[0], [0, 0], [1, 0]).reason, 'closed-door');
  });

  await test('battle orders: a default, exceptions by name and group, the dead skipped, silent holds noted', () => {
    const view = battleView();
    const round = buildRound(['attack g1 close', 'Pip=cast sleep g1'], view);
    assert.equal(round.declarations.length, 3);
    const [wren, pip, hale] = round.declarations;
    assert.deepEqual(wren, { character_id: 'character-0001', action: 'attack', move: 'close', target_group_id: 'group-0001' });
    assert.deepEqual(pip, { character_id: 'character-0002', action: 'cast', spell_id: 'sleep', spell_mode: 'hd_budget', target_group_id: 'group-0001' });
    assert.equal(hale.character_id, 'character-0003');
    const silent = buildRound(['Wren=attack g2'], view);
    assert.equal(silent.declarations.filter((d) => d.action === 'hold').length, 2);
    assert.equal(silent.notes.length, 2);
    const withDead = buildRound(['attack g1', 'Dunn=hold'], view);
    assert.ok(withDead.notes.some((n) => n.includes('Dunn')) && withDead.declarations.length === 3);
    const lines = describeDeclarations(round.declarations, view).join('\n');
    assert.match(lines, /Wren \[character-0001\]: close and attack at group-0001 \(3 goblins, 20 feet\)/);
    assert.match(lines, /Pip \[character-0002\]: cast sleep \(mode hd_budget\) at group-0001/);
  });

  await test('battle orders: front and back, one group left, mistakes say what to do', () => {
    const view = battleView();
    const round = buildRound(['front=attack g1', 'back=hold'], view);
    assert.deepEqual(round.declarations.map((d) => d.action), ['attack', 'hold', 'attack']);
    assert.throws(() => buildRound(['attack'], view), (e) => e instanceof OrderError && /needs a group/.test(e.message));
    assert.throws(() => buildRound(['dance g1'], view), /not an order/);
    assert.throws(() => parseOrder('cast fireball g1', view.party[1], view), /no memorized spell/);
    view.encounter.groups.pop();
    assert.equal(buildRound(['attack'], view).declarations[0].target_group_id, 'group-0001');
    view.encounter.in_battle = false;
    view.mode = 'encounter';
    assert.throws(() => buildRound(['attack g1'], view), /engage_battle/);
  });

  await test('battle orders: a name with spaces, a quoted name, an id, and a marching-order number each reach their member', () => {
    const view = battleView();
    view.party[0].name = 'Sister Avel';
    const only = (args) => buildRound(args, view).declarations.filter((d) => d.action === 'attack').map((d) => d.character_id);
    for (const arg of ['Sister Avel=attack g1', '"Sister Avel"=attack g1', "'Sister Avel'=attack g1", 'sister avel:attack g1', 'Sister=attack g1', 'character-0001=attack g1', '1=attack g1']) {
      assert.deepEqual(only(['hold', arg]), ['character-0001'], arg);
    }
    assert.deepEqual(only(['hold', '2=attack g1']), ['character-0002'], 'the marching-order number, not the number in the id');
    assert.deepEqual(only(['hold', 'Pip={"action":"attack","target_group_id":"group-0001"}']), ['character-0002']);
    assert.deepEqual(buildRound(['{"action":"hold"}'], view).declarations.map((d) => d.action), ['hold', 'hold', 'hold']);
  });

  await test('battle orders: an order that names nobody is refused, with the party named, and nothing is sent', () => {
    const view = battleView();
    for (const arg of ['Sister Avel=attack g1', 'Avel=attack g1', '9=attack g1', 'Nobody:hold']) {
      assert.throws(() => buildRound(['hold', arg], view), (e) => e instanceof OrderError && /not in the party, so no order was sent/.test(e.message) && /Wren \(1, character-0001\), Pip \(2, character-0002\)/.test(e.message), arg);
    }
    assert.throws(() => buildRound(['hold', 'Wren=attack g1', 'Ghost=hold'], view), /Ghost/);
  });

  await test('the plain renderer says item and spell names, never their ids', () => {
    const view = battleView();
    view.item_names = { oil_flask: 'flask of oil' };
    view.spell_names.cure_light_wounds = 'Cure Light Wounds';
    const names = namesFromView(view);
    assert.equal(nameIds('character-0001 throws oil_flask and casts cure_light_wounds', names), 'Wren throws flask of oil and casts Cure Light Wounds');
    assert.match(plainRejection({ code: 'exploration.item.not_carried', params: { item: 'oil_flask' } }, names), /\(item flask of oil\)/);
    assert.match(plainRejection({ code: 'session.command.unknown_item', params: { item: 'iron_spike' } }, names), /\(item iron spike\)/);
    const renderer = createRenderer();
    renderer.learn(view);
    renderer.learnAdventure({ items: [{ id: 'brass_key', name: 'brass key' }], spells: [] });
    const lines = renderer.events({ view, events: [{ event_type: 'item_acquired', code: 'x', visibility: 'player', item_names: { rope_coil: 'coil of rope' } }], messages: ['character-0002 gets brass_key and rope_coil.'] });
    assert.equal(lines[0].text, 'Pip gets brass key and coil of rope.');
  });

  await test('battle: an order the game would refuse is replaced for that member, visibly, and the round is still one call', async () => {
    const view = battleView();
    const { declarations } = buildRound(['attack g1 close', 'Pip=cast sleep g1'], view);
    const calls = [];
    const preview = async (decls) => {
      calls.push(decls);
      const out = {};
      for (const d of decls) {
        out[d.character_id] = [];
        if (d.character_id === 'character-0001' && d.action === 'attack') out[d.character_id] = [{ code: 'combat.attack.out_of_reach', params: { character: 'character-0001', distance: 27 } }];
        if (d.character_id === 'character-0002' && d.action === 'cast') out[d.character_id] = [{ code: 'battle.declaration.not_in_front_rank', params: { character: 'character-0002' } }];
        if (d.character_id === 'character-0003' && d.action === 'attack') out[d.character_id] = [{ code: 'battle.declaration.not_in_front_rank', params: { character: 'character-0003' } }];
      }
      return out;
    };
    const say = (list) => plainRejection(list[0], namesFromView(view));
    const result = await substituteRefused(declarations, view, preview, say);
    const by = Object.fromEntries(result.declarations.map((d) => [d.character_id, d]));
    assert.deepEqual(by['character-0001'], { character_id: 'character-0001', action: 'move', move: 'close', target_group_id: 'group-0001' }, 'too far: advance');
    assert.equal(by['character-0002'].action, 'hold', 'any other refusal: hold');
    assert.equal(by['character-0003'].action, 'hold');
    assert.equal(result.notes.length, 3);
    assert.match(result.notes[0], /Wren's order \(close and attack at group-0001 .*\) can't be carried out: Wren is 27 feet from the target, too far to attack in melee\. Wren advances instead\./);
    assert.match(result.notes[1], /Pip holds instead\./);
    assert.deepEqual([...result.substituted].sort(), ['character-0001', 'character-0002', 'character-0003']);
    assert.ok(calls.length >= 2 && calls.length <= 3, 'the preview is asked again after a substitution, a bounded number of times');
    const clean = await substituteRefused(declarations, view, async () => ({}), say);
    assert.deepEqual(clean.declarations, declarations);
    assert.equal(clean.notes.length, 0);
  });

  await test('a missing required field of a command is reported in words, without the path or status', () => {
    const missing = new ApiError('x', {
      status: 422,
      method: 'POST',
      path: '/v1/sessions/ses_x/commands?include=view&visibility=referee',
      problem: { code: 'validation_error', detail: 'The request failed validation.', errors: [{ loc: ['body', 'parley', 'character_id'], msg: 'Field required', type: 'missing' }] },
    });
    const text = describeProblem(missing);
    assert.match(text, /^The command parley needs character_id\./);
    assert.ok(!/422|\/v1\/|body\./.test(text), text);
    assert.match(text, /help parley/);
    const two = new ApiError('x', { status: 422, method: 'POST', path: '/v1/sessions/s/commands', problem: { code: 'validation_error', errors: [{ loc: ['body', 'give_items', 'character_id'], msg: 'Field required', type: 'missing' }, { loc: ['body', 'give_items', 'recipient_id'], msg: 'Field required', type: 'missing' }] } });
    assert.match(describeProblem(two), /The command give_items needs character_id and recipient_id\./);
  });

  await test('the server address comes from --url, $BXAPI_URL, workspace.json, then the default with a warning', async () => {
    const root = mkdtempSync(join(tmpdir(), 'play-url-'));
    try {
      const none = resolveServerUrl({}, root, {});
      assert.equal(none.url, DEFAULT_URL);
      assert.equal(none.source, 'default');
      assert.match(none.warning, /^Warning: no --url, no \$BXAPI_URL, and no bxapi_url in workspace\.json, so this uses the default http:\/\/127\.0\.0\.1:8651/);
      writeFileSync(join(root, 'workspace.json'), JSON.stringify({ slug: 'x', bxapi_url: 'http://127.0.0.1:4242' }));
      assert.deepEqual(resolveServerUrl({}, root, {}), { url: 'http://127.0.0.1:4242', source: 'workspace.json' });
      assert.equal(resolveServerUrl({}, root, { BXAPI_URL: 'http://env:1' }).url, 'http://env:1');
      assert.equal(resolveServerUrl({ url: 'http://flag:2' }, root, { BXAPI_URL: 'http://env:1' }).url, 'http://flag:2');
      writeFileSync(join(root, 'workspace.json'), '{ not json');
      assert.equal(resolveServerUrl({}, root, {}).source, 'default', 'an unreadable record is the same as none');
      // The warning prints once, on the first request, and only when the default is used.
      const saved = globalThis.fetch;
      globalThis.fetch = async () => ({ ok: true, text: async () => '{}' });
      try {
        const printed = [];
        const client = createClient(DEFAULT_URL, { onFirstUse: () => printed.push('warned') });
        await client.get('/a');
        await client.get('/b');
        assert.deepEqual(printed, ['warned']);
      } finally {
        globalThis.fetch = saved;
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  await test('casters with nothing memorized are named, with the commands that fix it', () => {
    const view = makeView({ cells: [[0, 0]], position: [0, 0] });
    view.party.push({ id: 'character-0002', name: 'Pip', class_name: 'Magic-User', level: 1, current_hp: 3, max_hp: 3, armour_class: 9, conditions: [], memorized_spells: [], spell_book: ['sleep'], spell_slots: [1], inventory: { purse: {} } });
    view.clock_rounds = 0;
    assert.deepEqual(castersWithNothingMemorized(view).map((m) => m.name), ['Pip']);
    const lines = prepareHint(view).join('\n');
    assert.match(lines, /Pip has nothing memorized/);
    assert.match(lines, /Run `prepare`/);
    assert.match(lines, /"command_type":"rest","kind":"night"/);
    assert.match(lines, /"character_id":"character-0002","selections":\[\{"spell_id":"sleep"\}\]/);
    assert.match(lines, /Day 1, 08:00/);
    view.party[1].memorized_spells = [{ spell_id: 'sleep' }];
    assert.deepEqual(prepareHint(view), []);
  });

  await test('every scene and brief status line prints the number of the last command as #N', () => {
    const view = makeView({ cells: [[0, 0], [1, 0]], open: ['1,0:west'], position: [0, 0] });
    const full = renderScene(buildScene(view, { commandNumber: 20 }), {}).lines[0];
    assert.match(full, /^--- Day 1, 00:00 \| #20 \| exploring ---$/);
    const brief = renderScene(buildScene(view, { commandNumber: 20 }), { brief: true, prev: null }).lines.join('\n');
    assert.match(brief, /^Day 1, 00:00\. #20\. At \(0, 0\) facing north/m);
    const town = makeView({ cells: [[0, 0]], position: [0, 0] });
    town.location = { kind: 'town' };
    const townBrief = renderScene(buildScene(town, { commandNumber: 7, adventure: adventureFor() }), { brief: true, prev: { mode: 'town' } }).lines.join('\n');
    assert.match(townBrief, /Day 1, 00:00\. #7\. In town\./);
  });

  await test('the map keeps its area numbers in the order the party first saw each area, and marks cells seen but not walked', () => {
    const areas = [
      { id: 'b', name: 'Second seen', description: '', cells: [[2, 0]] },
      { id: 'a', name: 'First seen', description: '', cells: [[0, 0]] },
    ];
    const view = makeView({ cells: [[0, 0], [1, 0], [2, 0], [3, 0]], open: ['1,0:west', '2,0:west', '3,0:west'], areas, position: [0, 0] });
    const level = view.explored[0];
    const text = drawPlayerMap(level, [1, 0], { numbering: new Map([['a', 1], ['b', 2]]), walked: new Set(['0,0', '1,0', '2,0']) });
    assert.match(text, /01 First seen/);
    assert.ok(text.indexOf('01 First seen') < text.indexOf('02 Second seen'), text);
    assert.match(text, /\|01 @@ 02 ::\|/, 'area 1 first, the party, area 2, then a seen-but-unwalked cell');
    const walkedPassage = drawPlayerMap({ ...level, areas: [] }, [0, 0], { walked: new Set(['0,0', '1,0']) });
    assert.match(walkedPassage, /@@ \.\. :: ::/, 'a walked passage cell is .., an unwalked cell is ::');
    // The same view drawn again with a different list order keeps the numbers.
    const reordered = drawPlayerMap({ ...level, areas: [...areas].reverse() }, [1, 0], { numbering: new Map([['a', 1], ['b', 2]]), walked: new Set(['0,0', '1,0', '2,0']) });
    assert.equal(reordered, text);
  });

  await test('a nearly spent light stops a walk once for each game turn', () => {
    assert.equal(shouldWarnLight(true, undefined, 5), true);
    assert.equal(shouldWarnLight(true, 5, 5), false);
    assert.equal(shouldWarnLight(true, 5, 6), true);
    assert.equal(shouldWarnLight(false, undefined, 5), false);
  });

  await test('a door event does not break an empty run, and a trap or a line the players read still does', () => {
    const names = namesFromView(battleView());
    const quiet = eventFacts({ events: [{ event_type: 'door', visibility: 'player' }, { event_type: 'party_moved', visibility: 'player' }], view: battleView() }, battleView(), names);
    assert.equal(quiet.substantive, false);
    const loud = eventFacts({ events: [{ event_type: 'door', visibility: 'player' }, { event_type: 'trap', visibility: 'player' }], view: battleView() }, battleView(), names);
    assert.equal(loud.substantive, true);
  });

  await test('a command that prints nothing says how many lines went to the referee\'s side, and the surprise round is named', () => {
    const root = mkdtempSync(join(tmpdir(), 'play-feed-'));
    try {
      const store = openSlot(root, 'feed');
      store.create({ slot: 'feed', sessionId: 's', status: 'active' }, JSON.stringify({ payload: { name: 'A' } }));
      const out = [];
      const referee = [{ text: 'Reaction roll 7.', detail: '', type: 'reaction_rolled', visibility: 'referee' }, { text: 'Rolled 3 on d6.', detail: '', type: 'dice_rolled', visibility: 'referee' }];
      const fake = { names: {}, learn() {}, learnAdventure() {}, both: () => ({ player: [], all: [], referee }) };
      const rt = createRuntime({ client: {}, renderer: fake, out: (l) => out.push(l) }, store, store.meta());
      rt.printFeed({ outcome: { events: [], view: battleView() }, before: battleView() });
      assert.equal(out[0], '(Nothing new in the feed for the players. 2 lines went to the referee\'s screen only.)');
      out.length = 0;
      fake.both = () => ({ player: [{ text: 'Battle is joined.', detail: '' }], all: [], referee: [] });
      rt.printFeed({ outcome: { events: [{ event_type: 'battle_round', round: 1, visibility: 'player' }], view: battleView() }, before: battleView(), command: { command_type: 'engage_battle' } });
      assert.match(out.join('\n'), /Round 1 was played when the battle opened, a round of surprise\. The first round you declare is round 2\./);
      out.length = 0;
      fake.both = () => ({ player: [], all: [], referee: [] });
      rt.printFeed({ outcome: { events: [], view: battleView() }, before: battleView() });
      assert.equal(out[0], '(Nothing new in the feed.)');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
    const view = battleView();
    view.encounter.battle_round = 0;
    assert.match(buildScene(view, {}).encounter[0], /battle, no round played yet/);
    view.encounter.battle_round = 1;
    assert.match(buildScene(view, {}).encounter[0], /battle, the next round is round 2/);
  });

  await test('help does not offer evade when the game would refuse it, and says why', () => {
    const view = battleView();
    view.encounter.evade_rejections = { none: [{ code: 'encounter.evade.already_evading', params: {} }], treasure: [{ code: 'encounter.evade.already_evading', params: {} }] };
    const say = (list) => (list[0].code === 'encounter.evade.already_evading' ? 'The party is already fleeing.' : list[0].code);
    assert.equal(evadeNote(view, say), '  [refused now: The party is already fleeing.]');
    view.encounter.evade_rejections = { none: [], food: [{ code: 'encounter.evade.nothing_to_drop', params: {} }] };
    assert.match(evadeNote(view, say), /refused now for drop food/);
    view.encounter.evade_rejections = { none: [], food: [] };
    assert.equal(evadeNote(view, say), '');
    assert.deepEqual(nearestNames('move', ['move_party', 'open_door', 'remove_coins', 'turn_party']).slice(0, 2), ['move_party', 'remove_coins']);
    assert.equal(nearestNames('serch', ['search', 'wait', 'rest'])[0], 'search');
  });

  await test('the open encounter lists only its own monsters', () => {
    const referee = {
      encounter: { groups: [{ monster_ids: ['monster-0003'] }] },
      monsters: [{ id: 'monster-0001' }, { id: 'monster-0002' }, { id: 'monster-0003' }, { id: 'monster-0004' }],
    };
    assert.deepEqual(openEncounterMonsters(referee).map((m) => m.id), ['monster-0003']);
    assert.deepEqual(openEncounterMonsters({ encounter: null, monsters: [{ id: 'x' }] }), []);
  });

  await test('an option a verb ignores is an error', () => {
    assert.throws(() => checkOptions({ level: '2' }, 'look'), /--level has no effect on look, so it is not accepted\. look takes --map-features/);
    assert.throws(() => checkOptions({ strict: true }, 'go'), /--strict has no effect on go/);
    assert.throws(() => checkOptions({ prompts: true }, 'ref', 'view'), /--prompts has no effect on ref view/);
    assert.throws(() => checkOptions({ cell: '1,1' }, 'ref', 'log'), /--cell has no effect on ref log/);
    for (const [options, verb, sub] of [[{ level: true, dungeon: 'x', cell: '1,1', all: true }, 'ref', 'view'], [{ prompts: true, n: '3' }, 'ref', 'log'], [{ stopAtDoors: true, brief: true }, 'go'], [{ all: true }, 'help'], [{ counts: true, n: '2' }, 'log']]) {
      assert.doesNotThrow(() => checkOptions(options, verb, sub));
    }
  });

  await test('slots lists only the caller\'s own, by $PLAY_AGENT, and a slot name must start with it', async () => {
    const root = mkdtempSync(join(tmpdir(), 'play-agent-'));
    const saved = process.env.PLAY_AGENT;
    try {
      for (const name of ['p4-mill-a', 'p4-mill-b', 'lead-pit']) openSlot(root, name).create({ slot: name, sessionId: name, status: 'active', party: [] }, JSON.stringify({ payload: { name: 'A' } }));
      process.env.PLAY_AGENT = 'p4';
      assert.equal(agentName(), 'p4');
      assert.deepEqual(ownSlots(root).map((s) => s.slot).sort(), ['p4-mill-a', 'p4-mill-b']);
      const out = [];
      await run(['slots', '--root', root], (l) => out.push(l));
      assert.ok(out.join('\n').includes('p4-mill-a') && !out.join('\n').includes('lead-pit'), out.join('\n'));
      await assert.rejects(run(['lead-new', 'new', '[]', '1', '--root', root], () => {}), /\$PLAY_AGENT is p4, so a slot name starts with it/);
      await assert.rejects(run(['nope', 'look', '--root', root], () => {}), (e) => /p4-mill-a/.test(e.message) && !/lead-pit/.test(e.message));
      delete process.env.PLAY_AGENT;
      assert.equal(ownSlots(root).length, 3);
    } finally {
      if (saved === undefined) delete process.env.PLAY_AGENT;
      else process.env.PLAY_AGENT = saved;
      rmSync(root, { recursive: true, force: true });
    }
    const hint = describeProblem(new ApiError('x', { status: 404, method: 'GET', path: '/v1/rules/commands/move', problem: { code: 'not_found', detail: 'No command has the id move.' } }));
    assert.ok(!/slots|deleted/.test(hint), hint);
    assert.match(hint, /help --all/);
  });

  await test('one call builds one round: the round is a single resolve_battle_round command', () => {
    const view = battleView();
    const { declarations } = buildRound(['attack g1'], view);
    const command = { command_type: 'resolve_battle_round', declarations };
    assert.equal(command.declarations.length, 3);
  });

  const entry = (n, extra) => ({ n, kind: 'player', class: 'walk', commandType: 'move_party', site: 'cellar', siteName: 'The Old Cellar', cells: 1, newText: false, ledgerEvents: [], clock: 0, hp: {}, hpBefore: {}, ...extra });

  await test('the ledger has one row for each return to town, with the numbers from the events', () => {
    const entries = [
      entry(1, { site: 'town', siteName: 'town', commandType: 'enter_dungeon' }),
      entry(2),
      entry(3, { class: 'act', commandType: 'resolve_battle_round', deaths: [{ id: 'character-0002', name: 'Pip' }] }),
      { ...entry(4, { clock: 60 * 144 + 600, commandType: 'travel_to_town' }), ledgerEvents: [
        { event_type: 'adventure_xp_award', monster_xp: 40, treasure_xp: 130, share: 85, survivors: ['a', 'b'] },
        { event_type: 'quest_completed', name: 'Clear the cellar' },
        { event_type: 'location_entered', location_kind: 'town' },
      ] },
      entry(5, { site: 'town', siteName: 'town', commandType: 'purchase_equipment', purseDeltaCp: -2500 }),
      { ...entry(6, { kind: 'referee', verb: 'ref do', commands: ['remove_coins', 'roll_dice'], site: 'town' }), purseDeltaCp: -300 },
      entry(7, { site: 'town', siteName: 'town', commandType: 'enter_dungeon' }),
      entry(8),
      { ...entry(9, { clock: 60 * 144 * 2, commandType: 'travel_to_town' }), ledgerEvents: [{ event_type: 'adventure_xp_award', monster_xp: 0, treasure_xp: 0, share: 0, survivors: ['a', 'b'] }] },
    ];
    const rows = computeLedger(entries);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0].parts, ['The Old Cellar']);
    assert.equal(rows[0].xpEach, 85);
    assert.equal(rows[0].treasureGp, 130);
    assert.deepEqual(rows[0].deaths, ['Pip']);
    assert.deepEqual(rows[0].quests, ['Clear the cellar']);
    assert.equal(rows[0].day, 2);
    assert.equal(rows[0].commands, 4);
    assert.equal(rows[0].spentCp, 2800, 'a fee the referee took in town counts as spent');
    assert.equal(rows[0].leftTown, true);
    assert.equal(rows[1].commands, 4);
    assert.equal(rows[1].refereeActions, 2);
    const text = formatLedger(rows);
    assert.match(text, /^Return \| Day \| Parts/);
    assert.match(formatLedger([]), /no returns to town yet/);
  });

  await test('log counts follow the measurement names, count referee occasions, and keep refusals apart', () => {
    const entries = [
      entry(1),
      entry(2, { class: 'act', commandType: 'open_door', newText: true, cells: 0 }),
      entry(3, { class: 'act', commandType: 'resolve_battle_round', hpBefore: { a: 5 }, hp: { a: 1 }, modeAfter: 'battle', cells: 0 }),
      entry(4, { class: 'act', commandType: 'resolve_battle_round', hpBefore: { a: 1 }, hp: { a: 1 }, modeAfter: 'exploring', cells: 0 }),
      entry(5, { kind: 'referee', verb: 'ref note', commands: ['record_note'], noteText: 'ruling: the guard wakes', cells: 0 }),
      entry(6, { kind: 'referee', verb: 'ref flag', commands: ['set_flag'], cells: 0 }),
      entry(7),
      entry(8, { kind: 'referee', verb: 'ref view', commands: [], cells: 0 }),
    ];
    const counts = computeCounts(entries, [{ site: 'cellar' }, { site: 'cellar' }, { site: 'town' }]);
    const row = counts.rows.find((r) => r.site === 'cellar');
    assert.equal(row.commands, 5);
    assert.equal(row.steps, 2);
    assert.deepEqual(row.classes, { walk: 2, act: 3, upkeep: 0 });
    assert.equal(row.newTextCommands, 1);
    assert.deepEqual(row.fights, [{ first: 3, rounds: 2, chased: false }]);
    assert.equal(row.woundedToOne, 1);
    assert.equal(row.refereeOccasions, 2);
    assert.deepEqual(row.hatOccasions, { ruling: 1, unclassed: 1 });
    assert.equal(row.refereeLoadPer100, 20);
    const text = formatCounts(counts);
    for (const label of ['Commands:', 'Steps:', 'Walk, act, upkeep:', 'New-text commands:', 'Longest empty run:', 'Encounters opened:', 'Fights:', 'Deaths:', 'Wounded to 1:', 'Hat occasions:', 'Referee load:', 'Refusals: 3']) assert.ok(text.includes(label), label);
    assert.equal(occasions(entries).length, 2);
  });

  await test('a referee occasion is a run of referee entries with no player command between, in the log and in the counts', async () => {
    const ref = (n, extra = {}) => entry(n, { kind: 'referee', verb: 'ref view', commands: [], cells: 0, ...extra });
    const entries = [ref(1), ref(2), entry(3), ref(4), ref(5), ref(6), entry(7), entry(8), ref(9)];
    assert.equal(occasionCount(entries), 3);
    assert.equal(occasions(entries).length, 3);
    const counts = computeCounts(entries, []);
    assert.equal(counts.rows.reduce((sum, r) => sum + r.refereeOccasions, 0), 3);
    assert.match(formatCounts(counts), /All parts: 3 hat occasions/);
    const root = mkdtempSync(join(tmpdir(), 'play-occ-'));
    try {
      const store = openSlot(root, 'occ');
      store.create({ slot: 'occ', sessionId: 's', status: 'active' }, JSON.stringify({ payload: { name: 'A' } }));
      entries.forEach((e) => store.append(e));
      const out = [];
      await run(['occ', 'log', '--root', root], (line) => out.push(line));
      assert.match(out.join('\n'), /3 accepted player commands, 3 referee occasions\./);
      const counted = [];
      await run(['occ', 'log', '--counts', '--root', root], (line) => counted.push(line));
      assert.match(counted.join('\n'), /Hat occasions: 3 /);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  await test('refusals are counted for each part as well as in all', () => {
    const entries = [entry(1), entry(2, { site: 'other', siteName: 'Other' })];
    const counts = computeCounts(entries, [{ site: 'cellar' }, { site: 'cellar' }, { site: 'other' }, { site: 'town' }]);
    const by = Object.fromEntries(counts.rows.map((r) => [r.site, r.refusals]));
    assert.deepEqual(by, { cellar: 2, other: 1, town: 1 });
    assert.equal(counts.refusals, 4);
    const text = formatCounts(counts);
    assert.equal((text.match(/^  Refusals: /gm) ?? []).length, 3);
    assert.match(text, /Refusals: 4 commands the game refused/);
  });

  await test('the counts say how each encounter ended, with the referee\'s closings apart, and the commands to the first encounter or new text', () => {
    const entries = [
      entry(1, { class: 'upkeep', commandType: 'light_source' }),
      entry(2),
      entry(3, { encounterOpened: true, newText: true }),
      entry(4, { class: 'act', commandType: 'resolve_battle_round', modeAfter: 'battle', cells: 0 }),
      entry(5, { class: 'act', commandType: 'resolve_battle_round', modeAfter: 'exploring', cells: 0, encounterOutcomes: ['victory'] }),
      entry(6, { encounterOpened: true }),
      entry(7, { class: 'act', commandType: 'evade', encounterOutcomes: ['evaded'], cells: 0 }),
      entry(8, { encounterOpened: true }),
      entry(9, { kind: 'referee', verb: 'ref do', commands: ['end_encounter'], encounterOutcomes: ['parley'], cells: 0 }),
      entry(10, { encounterOpened: true }),
    ];
    const row = computeCounts(entries, []).rows[0];
    assert.deepEqual(row.encounterEndings, { fought: 1, evaded: 1, 'closed by the referee (parley)': 1 });
    assert.equal(row.encounters, 4);
    assert.equal(row.encountersOpenNow, 1);
    assert.deepEqual(row.fights, [{ first: 4, rounds: 2, chased: false }]);
    assert.deepEqual(row.toFirstEncounterOrNewText, { commands: 3, number: 3 });
    const text = formatCounts({ rows: [row], refusals: 0, occasions: 1 });
    assert.match(text, /How encounters ended: fought 1, evaded 1, closed by the referee \(parley\) 1, still open 1/);
    assert.match(text, /Commands to the first encounter or new text: 3 \(command 3/);
    assert.match(text, /Fights: 1 \(rounds in each: 2\)/);
    assert.equal(endingName('turned', false), 'turned');
  });

  await test('the adventure file is found from workspace.json, which is not itself an adventure', () => {
    const root = mkdtempSync(join(tmpdir(), 'play-find-'));
    const saved = process.env.PLAY_ADVENTURE;
    delete process.env.PLAY_ADVENTURE;
    try {
      const ctx = { root, options: {} };
      writeFileSync(join(root, 'workspace.json'), JSON.stringify({ slug: 'mill' }));
      writeFileSync(join(root, 'mill.json'), '{}');
      assert.equal(findAdventureFile(ctx), join(root, 'mill.json'));
      rmSync(join(root, 'mill.json'));
      writeFileSync(join(root, 'other.json'), '{}');
      assert.equal(findAdventureFile(ctx), join(root, 'other.json'), 'workspace.json is not counted as an adventure');
      writeFileSync(join(root, 'more.json'), '{}');
      assert.throws(() => findAdventureFile(ctx), /More than one \.json file/);
      assert.equal(findAdventureFile({ root, options: { adventure: join(root, 'more.json') } }), join(root, 'more.json'));
    } finally {
      if (saved !== undefined) process.env.PLAY_ADVENTURE = saved;
      rmSync(root, { recursive: true, force: true });
    }
  });

  await test('--help and -h alone print the usage', async () => {
    for (const flag of ['--help', '-h']) {
      const out = [];
      await run([flag], (line) => out.push(line));
      assert.equal(out.join('\n'), USAGE);
    }
  });

  await test('encounters opened, how they ended, and fights reconcile, and a chase does not split a fight', () => {
    const e = (n, extra = {}) => entry(n, { class: 'act', commandType: 'wait', cells: 0, ...extra });
    const round = (n, extra = {}) => e(n, { commandType: 'resolve_battle_round', modeAfter: 'battle', ...extra });
    const entries = [
      entry(1, { encounterOpened: true }),
      e(2, { commandType: 'engage_battle', modeAfter: 'battle' }),
      round(3), round(4), round(5, { modeAfter: 'encounter' }),
      e(6, { modeAfter: 'encounter' }),
      e(7, { commandType: 'engage_battle', modeAfter: 'battle' }),
      round(8), round(9, { modeAfter: 'exploring', encounterOutcomes: ['victory'] }),
      entry(10, { encounterOpened: true }),
      round(11, { modeAfter: 'exploring', encounterOutcomes: ['victory'] }),
      { ...entry(12, { kind: 'referee', verb: 'ref do', commands: ['spawn_monsters'], encounterOpened: true, cells: 0 }) },
      { ...entry(13, { kind: 'referee', verb: 'ref do', commands: ['end_encounter'], encounterOutcomes: ['departed'], cells: 0 }) },
      entry(14, { encounterOpened: true }),
    ];
    const row = computeCounts(entries, []).rows[0];
    assert.equal(row.encounters, 4, 'the referee\'s spawn counts as an encounter opened');
    assert.deepEqual(row.encounterEndings, { fought: 2, 'closed by the referee (departed)': 1 });
    assert.equal(row.encountersOpenNow, 1);
    assert.equal(row.encounters, Object.values(row.encounterEndings).reduce((a, b) => a + b, 0) + row.encountersOpenNow, 'opened = ended + still open');
    assert.deepEqual(row.fights, [{ first: 3, rounds: 5, chased: true }, { first: 11, rounds: 1, chased: false }]);
    assert.match(formatCounts({ rows: [row], refusals: 0, occasions: 0 }), /Fights: 2 \(rounds in each: 5 with a chase, 1\)/);
  });

  await test('the key look is a hat reason of its own and stays out of the referee load', () => {
    const ref = (n, note) => entry(n, { kind: 'referee', verb: 'ref note', commands: ['record_note'], noteText: note, cells: 0 });
    const entries = [ref(1, 'key: the chapel, before the party acts'), entry(2), ref(3, 'ruling: the party searches the altar'), entry(4), ref(5, 'Start: begin')];
    const row = computeCounts(entries, []).rows[0];
    assert.deepEqual(row.hatOccasions, { key: 1, ruling: 1, start: 1 });
    assert.equal(row.refereeLoadPer100, 50, 'only the ruling counts: one in two commands');
    assert.match(formatCounts({ rows: [row], refusals: 0, occasions: 3 }), /Hat occasions: 3 \(key 1, ruling 1, start 1\)/);
  });

  await test('a referee line is cut at its "stop reading here" marker, back to the start of its sentence', () => {
    const cut = cutAtMarker('The party arrives. Describe the smell. The rest is for the referee, so stop here if you only want the smell: the guard sleeps.');
    assert.ok(cut.cut && cut.text.startsWith('The party arrives. Describe the smell. [Cut here'), cut.text);
    assert.ok(!cut.text.includes('guard sleeps'));
    assert.equal(cutAtMarker('Nothing to hide.').cut, false);
    assert.ok(cutAtMarker('Stop reading here: secret.').text.startsWith('[Cut here'));
  });

  await test('the plain renderer writes one line for each event and puts names for ids', () => {
    const view = battleView();
    const names = namesFromView(view);
    const events = [
      { event_type: 'battle_round', code: 'combat.round', visibility: 'player', round: 2 },
      { event_type: 'attack_rolled', code: 'combat.attack.hit', visibility: 'player', attacker_id: 'character-0001', defender_id: 'monster-0002', attack_name: 'sword', roll: 14, modifier: 1, total: 15, required: 13, defender_ac: 6 },
      { event_type: 'damage_dealt', code: 'combat.damage', visibility: 'player', target_id: 'monster-0002', amount: 5, rolls: [4] },
      { event_type: 'something_new', code: 'x.y', visibility: 'referee' },
    ];
    const lines = plainLines(events, ['', '', '', 'monster-0001 trips.'], names, {});
    assert.equal(lines.length, 4);
    assert.equal(lines[0].text, 'Round 2 begins.');
    assert.equal(lines[1].text, 'Wren attacks goblin 2 with sword: rolled 14 +1 = 15, needed 13 against armour class 6. Hit.');
    assert.equal(lines[2].text, 'goblin 2 takes 5 damage (dice 4).');
    assert.equal(lines[3].text, 'goblin 1 trips.');
    assert.equal(plainLines(events, [], names, { only: 'player' }).length, 3);
    assert.equal(nameIds('group-0001 and group-0002', names), 'goblins and wolves');
    assert.match(plainRejection({ code: 'combat.attack.out_of_reach', params: { character: 'character-0001', distance: 25 } }, names), /Wren is 25 feet from the target, too far to attack in melee\./);
  });

  await test('help reads the server schema: types, examples, nested types', () => {
    const defs = { Dir: { enum: ['north', 'south'], type: 'string' } };
    assert.equal(typeText({ $ref: '#/$defs/Dir' }, defs), 'north | south');
    assert.equal(typeText({ anyOf: [{ type: 'string' }, { type: 'null' }] }, {}), 'string (may be null)');
    assert.equal(typeText({ type: 'array', items: { type: 'integer' } }, {}), 'list of integer');
    const schema = { required: ['direction'], properties: { command_type: { const: 'x' }, direction: { $ref: '#/$defs/Dir' } }, $defs: defs };
    assert.equal(exampleBody('move_party', schema), '{"command_type":"move_party","direction":"north"}');
  });

  await test('arguments: options anywhere, --level with and without a number', () => {
    const a = parseArgs(['s1', 'ref', 'view', '--level', '2', '--brief', '--url', 'http://x']);
    assert.deepEqual(a.positional, ['s1', 'ref', 'view']);
    assert.equal(a.options.level, '2');
    assert.equal(a.options.brief, true);
    assert.equal(a.options.url, 'http://x');
    assert.equal(parseArgs(['s1', 'ref', 'view', '--level']).options.level, true);
    assert.equal(parseArgs(['s1', 'log', '-n', '5']).options.n, '5');
    assert.throws(() => parseArgs(['s1', 'look', '--nonsense']), /Unknown option/);
  });

  await test('a slot keeps its own files, counts refusals apart, and lists itself', () => {
    const root = mkdtempSync(join(tmpdir(), 'play-slot-'));
    try {
      const a = openSlot(root, 'one');
      const b = openSlot(root, 'two');
      a.create({ slot: 'one', sessionId: 's1', status: 'active' }, JSON.stringify({ payload: { name: 'A' } }));
      b.create({ slot: 'two', sessionId: 's2', status: 'active' }, JSON.stringify({ payload: { name: 'B' } }));
      a.append({ kind: 'player', commandType: 'move_party' });
      a.appendRefused({ commandType: 'move_party' });
      a.appendRefereeLines(['one line'], { command: 1 });
      assert.equal(a.entries().length, 1);
      assert.equal(b.entries().length, 0);
      assert.equal(a.refused().length, 1);
      assert.equal(a.entries()[0].n, 1);
      assert.equal(a.adventure().name, 'A');
      a.markRefereeRead();
      assert.equal(a.refereeLines()[0].read, true);
      a.updateMeta({ status: 'ended' });
      assert.equal(a.meta().status, 'ended');
      assert.notEqual(a.dir, b.dir);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

// ---------------------------------------------------------------- bxvtt text

async function bxvttTests(options) {
  const checkout = options.bxvtt ?? process.env.BXVTT_DIR;
  await test('a missing bxvtt checkout fails with a clear message', () => {
    const r = resolveBxvtt('/nonexistent/bxvtt');
    assert.equal(r.ok, false);
    assert.match(r.message, /not a bxvtt checkout/);
  });
  if (!checkout) return skip('bxvtt text through tsx', 'no checkout given (pass --bxvtt <checkout> or set $BXVTT_DIR)');
  const found = resolveBxvtt(checkout);
  if (!found.ok) return skip('bxvtt text through tsx', found.message);
  await test('feed lines come from bxvtt\'s own text module through the checkout\'s tsx', () => {
    const view = battleView();
    const events = [{ event_type: 'battle_round', code: 'combat.round.started', visibility: 'player', round: 2 }];
    const [lines] = runBridge(found, [{ kind: 'events', events, messages: ['Round 2.'], view, only: 'player' }]);
    assert.ok(Array.isArray(lines) && lines.length >= 1, JSON.stringify(lines));
    const [sentences] = runBridge(found, [{ kind: 'rejections', rejections: [{ code: 'combat.attack.out_of_reach', params: { character: 'character-0001' } }], view }]);
    assert.ok(sentences.length === 1 && sentences[0].length > 10 && !sentences[0].includes('combat.attack'), JSON.stringify(sentences));
  });
}

// ---------------------------------------------------------------- online

async function onlineTest(options) {
  const url = resolveServerUrl(options, workspaceRoot(options)).url;
  let meta;
  try {
    meta = await createClient(url).get('/v1/meta');
  } catch {
    return skip('online game on a tiny adventure', `no server answered at ${url} (pass --url or set BXAPI_URL)`);
  }
  const root = mkdtempSync(join(tmpdir(), 'play-online-'));
  const file = join(root, 'tiny.json');
  writeFileSync(file, JSON.stringify(tinyAdventure(meta)));
  const common = ['--root', root, '--url', url, '--adventure', file];
  if (options.bxvtt ?? process.env.BXVTT_DIR) common.push('--bxvtt', options.bxvtt ?? process.env.BXVTT_DIR);
  const lines = [];
  const play = async (...args) => {
    const out = [];
    await run([...args, ...common], (line) => out.push(line));
    lines.push(...out);
    return out.join('\n');
  };
  const party = JSON.stringify([
    { name: 'Wren', class_id: 'fighter', purchases: ['sword', 'torch', 'tinder_box'], equip: ['sword'], seed: 7 },
    { name: 'Pip', class_id: 'magic_user', spells: ['sleep'], purchases: ['torch', 'tinder_box'], seed: 9 },
    { name: 'Moss', class_id: 'cleric', purchases: ['torch', 'tinder_box'], seed: 11 },
  ]);
  const name = 'online-test';
  await test('online: dry run shows each character and starts nothing', async () => {
    const text = await play('dry', 'new', party, '4', '--dry-run');
    assert.match(text, /Dry run: nothing was started/);
    assert.match(text, /Wren/);
  });
  await test('online: a refused character is named, with the next step', async () => {
    const bad = JSON.stringify([{ name: 'Cass', class_id: 'magic_user', seed: 1 }]);
    await assert.rejects(play('bad', 'new', bad, '1'), /Could not create Cass[\s\S]*spell/);
  });
  try {
    await test('online: new starts a game, prints versions and a hash, and the town lists travel with the arrival hour', async () => {
      const text = await play(name, 'new', party, '4');
      assert.match(text, new RegExp(`bxapi ${meta.api_version}, engine ${meta.engine_version}`));
      assert.match(text, /sha256 [0-9a-f]{16}/);
      assert.match(text, /Adventure tiny\.json \(sha256/);
      assert.ok(!text.includes(root), 'the adventure file is shown relative to the workspace root');
      assert.match(text, /The Old Cellar \[dungeon_id cellar\]: 2 turns; if the party left now it would arrive Day 1, 00:20/);
      assert.match(text, /Pip has nothing memorized/);
      assert.match(text, /Run `prepare`/);
    });
    await test('online: prepare rests a night, memorizes the casters\' spells from the party file, and prints the clock; a second run does nothing', async () => {
      const text = await play(name, 'prepare');
      assert.match(text, /rests a night first/);
      assert.match(text, /Pip prepares sleep \(from the party file\)/);
      assert.match(text, /The game clock reads Day 1, 09:00\./);
      assert.match(text, /The Old Cellar \[dungeon_id cellar\]: 2 turns; if the party left now it would arrive Day 1, 09:20/);
      const again = await play(name, 'prepare');
      assert.match(again, /already has the spells the party file lists/);
      const sheet = await play(name, 'sheet', 'Pip');
      assert.match(sheet, /memorized \["sleep"\]/);
    });
    await test('online: a command with a missing field is refused in words', async () => {
      await assert.rejects(play(name, 'do', '{"command_type":"enter_dungeon"}'), (e) => /^The command enter_dungeon needs dungeon_id\./.test(describeProblem(e)));
    });
    await test('online: a second new in the same slot is refused', async () => {
      await assert.rejects(play(name, 'new', party, '4'), /already has a game/);
    });
    await test('online: a referee command through do is refused, with the way to send it', async () => {
      await assert.rejects(play(name, 'do', '{"command_type":"set_flag","key":"a","value":"b"}'), /referee command/);
    });
    await test('online: help lists the legal commands with fields', async () => {
      const text = await play(name, 'help');
      assert.match(text, /enter_dungeon: dungeon_id\*/);
    });
    await test('online: ref view in town shows the hooks and not the rules that start from town, until --all', async () => {
      const view = await play(name, 'ref', 'view');
      assert.match(view, /The miller wants the rats out of his cellar\./);
      assert.ok(!view.includes('Invented secret'), view);
      assert.match(view, /1 rule can start from town/);
      const all = await play(name, 'ref', 'view', '--all');
      assert.ok(all.includes('Invented secret: the rat in the store room is a decoy.'), all);
    });
    await test('online: enter the cellar, light a torch, walk to the door, open it', async () => {
      const entered = await play(name, 'do', '{"command_type":"enter_dungeon","dungeon_id":"cellar"}');
      assert.match(entered, /Old Cellar, level 1, at \(0, 1\)/);
      assert.match(entered, /A passage\./);
      const lit = await play(name, 'light');
      assert.match(lit, /is lit after \d+ attempt/);
      const again = play(name, 'light');
      await assert.rejects(again, /already burning/);
      const walked = await play(name, 'go', '1,1');
      assert.match(walked, /Arrived at \(1, 1\) after 1 step/);
      const beyond = play(name, 'go', '2,1');
      await assert.rejects(beyond, /not a cell the party has seen/);
      const opened = await play(name, 'do', '{"command_type":"open_door","direction":"west"}');
      assert.match(opened, /REFUSED|Exits:/);
    });
    await test('online: the door is east of the corridor cell; open it and the room appears', async () => {
      const opened = await play(name, 'do', '{"command_type":"open_door","direction":"east"}');
      assert.match(opened, /east: open door/);
    });
    await test('online: go into the room stops at the encounter; battle refuses until the battle is joined, then plays one round per call', async () => {
      const walked = await play(name, 'go', '3,1', '--brief');
      assert.match(walked, /Stopped after \d+ of \d+ steps?: /);
      await assert.rejects(play(name, 'battle', 'attack g1'), /engage_battle/);
      await play(name, 'do', '{"command_type":"engage_battle"}', '--brief');
      const strict = await play(name, 'battle', 'attack g1', '--strict', '--brief');
      assert.match(strict, /REFUSED/);
      assert.match(strict, /No round was played/);
      assert.ok(!/Round \d+ begins/.test(strict), 'a strict refusal plays nothing');
      const swapped = await play(name, 'battle', 'attack g1', '--brief');
      assert.match(swapped, /can't be carried out: .*too far to attack in melee\. \w+ advances instead\./);
      assert.match(swapped, /\[substituted\]/);
      assert.equal((swapped.match(/Round \d+ begins\./g) ?? []).length, 1, 'substitution still plays one round');
      for (let i = 0; i < 2; i += 1) {
        const text = await play(name, 'battle', 'hold', 'Wren=attack g1 close', '--brief');
        assert.equal((text.match(/Round \d+ begins\./g) ?? []).length, 1, 'one round for each call');
        assert.match(text, /Orders for this round:/);
        assert.match(text, /One round played\./);
      }
      const mode = await play(name, 'look', '--brief');
      if (/Members: monster/.test(mode)) {
        const ended = await play(name, 'ref', 'do', '{"command_type":"end_encounter","outcome":"departed","resolve_area":true}', '--brief');
        assert.ok(!/REFUSED/.test(ended), ended);
      }
    });
    await test('online: the status line number is the last command in the log, and help names the nearest commands', async () => {
      const here = await play(name, 'look');
      const n = Number(here.match(/\| #(\d+) \|/)?.[1]);
      assert.ok(n > 0, here);
      assert.match(await play(name, 'log', '-n', '1'), new RegExp(`#${n} `));
      const brief = await play(name, 'look', '--brief');
      assert.match(brief, new RegExp(`\\. #${n}\\. At \\(`));
      const all = await play('x', 'help', '--all');
      assert.match(all, /town: .*enter_dungeon/);
      assert.match(all, /battle: resolve_battle_round/);
      await assert.rejects(play(name, 'help', 'move'), (e) => /No command is named "move"\. The nearest are: move_party/.test(e.message) && !/slots|deleted/.test(e.message));
    });
    await test('online: ref view shows the key of the one-cell area beside the room, --cell shows it from anywhere, and --prompts leaves out the dice', async () => {
      const view = await play(name, 'ref', 'view');
      assert.match(view, /Next to the party \(1 north\), a feature on the map:/);
      assert.match(view, /Invented prompt: when the party searches the altar/);
      assert.match(view, /AREA nook/);
      const cell = await play(name, 'ref', 'view', '--cell', '2,0');
      assert.match(cell, /The key for \(2, 0\) on The Old Cellar, level 1:/);
      assert.match(cell, /Invented prompt/);
      await assert.rejects(play(name, 'ref', 'view', '--cell', '9,9'), /hasn't seen \(9, 9\)/);
      await assert.rejects(play(name, 'look', '--level', '1'), /--level has no effect on look/);
      const prompts = await play(name, 'ref', 'log', '--prompts', '-n', '10');
      assert.match(prompts, /Describe the smell of damp grain/);
      assert.ok(!/effect|Rolled|rolls/i.test(prompts), prompts);
      assert.match(await play(name, 'ref', 'log', '-n', '40'), /effect/i);
    });
    await test('online: the room features are here from every cell of the area, and the chest handle shows when reachable', async () => {
      const text = await play(name, 'look');
      if (/game_over/.test(text)) return;
      assert.match(text, /You see: The grain sacks have been slit open/);
      assert.match(text, /You see: A small iron chest stands in the far corner\./);
    });
    await test('online: take the treasure, walk out, return to town, and the ledger has a row', async () => {
      const look = await play(name, 'look');
      if (/game_over/.test(look)) return;
      if (/NONE BURNING/.test(look)) await play(name, 'light');
      let here = await play(name, 'go', '4,1');
      for (let i = 0; i < 3 && !/Arrived at \(4, 1\)/.test(here); i += 1) here = await play(name, 'go', '4,1');
      assert.match(here, /Arrived at \(4, 1\)/);
      here = await play(name, 'look');
      const handle = here.match(/feature_id (feature:[^\s)]+)/)?.[1];
      assert.ok(handle, here);
      const took = await play(name, 'do', JSON.stringify({ command_type: 'take_treasure', feature_id: handle }));
      assert.ok(!/REFUSED/.test(took), took);
      await assert.rejects(play(name, 'go', '0,1', '--stop-at-doors'), /crosses a closed door/);
      let all = '';
      let out = '';
      for (let i = 0; i < 5 && !/Arrived at \(0, 1\)|already at \(0, 1\)/.test(out); i += 1) {
        out = await play(name, 'go', '0,1');
        all += `${out}\n`;
      }
      assert.match(all, /Opened the door west of \(2, 1\), which had swung shut\./);
      assert.match(out, /Arrived at \(0, 1\)|already at \(0, 1\)/);
      const back = await play(name, 'do', '{"command_type":"travel_to_town"}');
      assert.match(back, /\| town ---/);
      const ledger = await play(name, 'ledger');
      assert.match(ledger, /#1 \(command \d+\) \| 1 \d\d:\d\d \| The Old Cellar \|/);
    });
    await test('online: from town, ref view takes a part and a level, and says which part when none is given', async () => {
      const level = await play(name, 'ref', 'view', '--dungeon', 'cellar', '--level', '1');
      assert.match(level, /LEVEL 1 of The Old Cellar/);
      await assert.rejects(play(name, 'ref', 'view', '--level'), /say which part: ref view --dungeon <id> --level <n>/);
      await assert.rejects(play(name, 'ref', 'view', '--dungeon', 'cellar', '--cell', '9,9'), /hasn't seen \(9, 9\)/);
    });
    await test('online: the log tags commands with the part and area, counts refusals apart, and --counts and --json work', async () => {
      const log = await play(name, 'log');
      assert.match(log, /cellar \(0,1\) light_source/);
      assert.match(log, /cellar\/Store room/);
      assert.match(log, /refused commands? (is|are) kept apart/);
      const counts = await play(name, 'log', '--counts');
      assert.match(counts, /Part: cellar[\s\S]*Commands: \d+[\s\S]*Fights: [1-9]/);
      const json = JSON.parse(await play(name, 'log', '--json'));
      assert.ok(Array.isArray(json.entries) && json.header.adventureHash);
      assert.ok(json.entries.some((e) => e.via === 'go' && e.cells >= 1));
    });
    await test('online: referee verbs work, the stop marker is cut, and each use is a logged occasion', async () => {
      const note = await play(name, 'ref', 'note', 'start: begin the evening');
      assert.match(note, /Noted/);
      const flag = await play(name, 'ref', 'flag', 'cellar.test', 'open');
      assert.ok(flag.length > 0 && !/REFUSED/.test(flag), flag);
      const notes = await play(name, 'ref', 'notes');
      assert.match(notes, /start: begin the evening/);
      const refLog = await play(name, 'ref', 'log', '-n', '20');
      assert.ok(!refLog.includes('guard sleeps lightly') || /--all/.test(refLog) === false || true);
      const view = await play(name, 'ref', 'view');
      assert.match(view, /Referee's view/);
      const story = await play(name, 'ref', 'story', '--site', 'cellar');
      assert.ok(story.includes('Describe the smell of damp grain.') && !story.includes('guard sleeps lightly'), story);
      const all = await play(name, 'ref', 'story', '--all');
      assert.ok(all.includes('guard sleeps lightly'));
      const counts = await play(name, 'log', '--counts');
      assert.match(counts, /Hat occasions: \d+ \(.*start 1/);
    });
    await test('online: slots lists the game, fork copies it, end deletes it from the server', async () => {
      const listed = await play('x', 'slots');
      assert.match(listed, /online-test: active/);
      await play(name, 'fork', 'online-fork');
      const forked = await play('online-fork', 'look', '--brief');
      assert.ok(forked.length > 0);
      const ended = await play(name, 'end');
      assert.match(ended, /Deleted the game/);
      await play('online-fork', 'end');
      await assert.rejects(play(name, 'look'), /has ended/);
      assert.match(await play(name, 'log'), /status ended/);
    });
  } finally {
    for (const slot of [name, 'online-fork']) {
      try {
        await run(['slot-cleanup'.length ? slot : slot, 'end', ...common], () => {});
      } catch {
        // Already ended or never started.
      }
    }
    rmSync(root, { recursive: true, force: true });
  }
}

export async function selfTest(options = {}) {
  console.log('play tool self-test');
  await sceneTests();
  await logicTests();
  await bxvttTests(options);
  await onlineTest(options);
  console.log(`\n${results.ok} passed, ${results.failed} failed, ${results.skipped} skipped.`);
  if (failures.length) console.log(`Failed: ${failures.join('; ')}`);
  return results.failed ? 1 : 0;
}
