// Feed text: the lines a player reads after a command.
//
// With a bxvtt checkout, the lines come from bxvtt's own text module, so the playtester reads what a bxvtt player
// reads. That module is TypeScript with extensionless imports, which plain Node can't load, so this file runs a
// small bridge under the checkout's own `tsx` (already a dependency there; nothing is installed in the workspace).
// Without a checkout, `plainLines` writes one line per event from the event's own fields.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** The bxvtt text module could not run. The message says what to do. */
export class BridgeError extends Error {}
const ID_PATTERN = /\b(character|monster|npc|group)-\d+\b/g;

/** Find what a checkout offers: ok with a tsx command, or a message that says what to do. */
export function resolveBxvtt(checkout) {
  if (!checkout) return { ok: false, off: true };
  const root = resolve(checkout);
  if (!existsSync(join(root, 'packages/shared/src/text/index.ts'))) {
    return { ok: false, message: `--bxvtt ${root} is not a bxvtt checkout: packages/shared/src/text/index.ts is missing. Point --bxvtt (or $BXVTT_DIR) at the checkout's root, or leave it out to read the plain feed.` };
  }
  const tsx = join(root, 'node_modules/.bin/tsx');
  if (!existsSync(tsx)) {
    return { ok: false, message: `The bxvtt checkout at ${root} has no node_modules/.bin/tsx. Run \`npm install\` inside that checkout (the play tool installs nothing itself), or leave --bxvtt out to read the plain feed.` };
  }
  return { ok: true, root, tsx };
}

/** Run jobs through the bridge. Returns the results array, or throws an Error with a clear message. */
export function runBridge(bxvtt, jobs) {
  const run = spawnSync(bxvtt.tsx, [join(here, 'bxvtt-bridge.mjs'), bxvtt.root], {
    cwd: bxvtt.root,
    input: JSON.stringify(jobs),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (run.error || run.status !== 0) {
    const why = run.error ? run.error.message : (run.stderr || '').trim().split('\n').slice(-6).join('\n');
    throw new BridgeError(`The bxvtt text module could not run from ${bxvtt.root}. ${why}\nLeave --bxvtt out to read the plain feed.`);
  }
  return JSON.parse(run.stdout);
}

/** Check that the bridge works before any command is sent. Throws with a clear message when it can't. */
export function preflightBxvtt(bxvtt) {
  runBridge(bxvtt, [{ kind: 'ping' }]);
}

// Names that stand in for ids.

export function emptyNames() {
  return { members: {}, monsters: {}, groups: {}, items: {}, itemsPlural: {}, valuablePhrases: {}, areas: {}, spells: {} };
}

/** Add the names a player view states to a names object, keeping earlier names for things that have gone. */
export function namesFromView(view, base = emptyNames()) {
  const names = {
    members: { ...base.members },
    monsters: { ...base.monsters },
    groups: { ...base.groups },
    items: { ...base.items },
    itemsPlural: { ...base.itemsPlural },
    valuablePhrases: { ...base.valuablePhrases },
    areas: { ...base.areas },
    spells: { ...base.spells },
  };
  for (const m of view?.party ?? []) names.members[m.id] = m.name;
  Object.assign(names.items, view?.item_names ?? {});
  Object.assign(names.itemsPlural, view?.item_names_plural ?? {});
  Object.assign(names.valuablePhrases, view?.valuable_phrases ?? {});
  Object.assign(names.spells, view?.spell_names ?? {});
  // The areas the party has entered, by the id a trap's reference ends in: "dungeon:level:area".
  for (const level of view?.explored ?? []) {
    for (const area of level.areas ?? []) names.areas[`${level.dungeon_id}:${level.level_number}:${area.id}`] = area.name;
  }
  for (const g of view?.encounter?.groups ?? []) {
    names.groups[g.id] = { label: g.label, plural: g.label_plural ?? `${g.label}s` };
    const members = g.members ?? [];
    members.forEach((member, index) => {
      names.monsters[member.id] = members.length > 1 ? `${g.label} ${index + 1}` : g.label;
    });
  }
  return names;
}

const SNAKE = /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g;

/** An item or spell id in words: its name from the view, the adventure, or an event, else the id with spaces for underscores. */
export function nameOfThing(id, names) {
  return names.items[id] ?? names.spells[id] ?? String(id).replace(/_/g, ' ');
}

/** Add the item names that events state, such as the ones in an item_acquired event. */
function withEventNames(names, events) {
  const items = { ...names.items };
  const itemsPlural = { ...names.itemsPlural };
  const valuablePhrases = { ...names.valuablePhrases };
  for (const e of events ?? []) {
    Object.assign(items, e.item_names ?? {});
    Object.assign(itemsPlural, e.item_names_plural ?? {});
    Object.assign(valuablePhrases, e.valuable_phrases ?? {});
  }
  return { ...names, items, itemsPlural, valuablePhrases };
}

/** Replace character, monster, and group ids in a sentence with names, and item and spell ids with item and spell names. */
export function nameIds(text, names) {
  return String(text ?? '')
    .replace(ID_PATTERN, (id) => {
      if (names.members[id]) return names.members[id];
      if (names.monsters[id]) return names.monsters[id];
      if (names.groups[id]) return names.groups[id].plural;
      return id;
    })
    .replace(/\b(?:valuable|magic-item)-\d+\b/g, (id) => names.valuablePhrases?.[id] ?? (names.items[id] ? withArticle(names.items[id]) : 'something'))
    .replace(SNAKE, (token) => (names.items[token] ?? names.spells[token] ?? token.replace(/_/g, ' ')));
}

const who = (id, names) => nameIds(id ?? 'something', names);
const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);

// Wording for the refusals a battle meets most. Every other code falls back to its code and params.
const PLAIN_REFUSALS = {
  'combat.attack.out_of_reach': (p, who) => `${who} is ${p.distance ?? p.distance_feet ?? 'too many'} feet from the target, too far to attack in melee.`,
  'battle.declaration.not_in_front_rank': (p, who) => `${who} isn't in the front rank, so ${who} can't attack in melee.`,
  'battle.declaration.roster_mismatch': () => 'The round needs one order for each member who has to declare, and no one else.',
  'magic.cast.unknown_mode': (p, who) => `${who}'s spell has no such mode.`,
  'magic.cast.target_count': (p, who) => `${who}'s spell has the wrong number of targets.`,
};

/** One line for a refusal, in words, from its code and params, with ids replaced by names. */
export function plainRejection(rejection, names) {
  const known = PLAIN_REFUSALS[rejection.code];
  if (known) return known(rejection.params ?? {}, nameIds(rejection.params?.character ?? 'The character', names));
  const params = Object.entries(rejection.params ?? {})
    .map(([k, v]) => `${k.replace(/_/g, ' ')} ${typeof v === 'string' ? nameIds(v.includes('_') && !/-\d/.test(v) ? nameOfThing(v, names) : v, names) : JSON.stringify(v)}`)
    .join(', ');
  return `${rejection.code.replace(/[._]/g, ' ')}${params ? ` (${params})` : ''}`;
}

// Wording that follows bxvtt 0.9.0 (packages/shared/src/text): events.ts for the lines, labels.ts for conditions, format.ts for lists and coins.

/** What a creature does on gaining or losing a condition: [gained, removed]. From bxvtt's labels.ts. */
const CONDITION_WORDS = {
  paralysed: ['is paralysed', 'is no longer paralysed'],
  asleep: ['falls asleep', 'wakes up'],
  blind: ['is struck blind', 'can see again'],
  charmed: ['is charmed', 'is no longer charmed'],
  petrified: ['is turned to stone', 'turns back to flesh'],
  diseased: ['falls ill with disease', 'is cured of disease'],
  exhausted: ['is exhausted', 'is no longer exhausted'],
  lycanthropy_incubation: ['is infected with lycanthropy', 'is no longer infected with lycanthropy'],
  averted_eyes: ['looks away', 'looks up again'],
  poisoned: ['is poisoned', 'is no longer poisoned'],
  dead: ['dies', 'returns to life'],
  silenced: ['is silenced', 'can speak again'],
  entangled: ['is entangled', 'breaks free'],
  afraid: ['is afraid', 'is no longer afraid'],
  feebleminded: ['is feebleminded', 'is no longer feebleminded'],
  invisible: ['turns invisible', 'becomes visible'],
  turned: ['is turned and flees', 'is no longer turned'],
  confused: ['is confused', 'is no longer confused'],
  weakened: ['is weakened', 'is no longer weakened'],
};

const lowerFirst = (text) => (text ? text[0].toLowerCase() + text.slice(1) : text);
const prettify = (id) => String(id).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
const conditionKey = (c) => (c === 'paralyzed' ? 'paralysed' : c);

/** What a creature does on gaining a condition, as a verb phrase: "falls ill with disease". */
export function conditionGained(condition) {
  return CONDITION_WORDS[conditionKey(condition)]?.[0] ?? `is ${lowerFirst(prettify(conditionKey(condition)))}`;
}

/** What a creature does on losing a condition, as a verb phrase: "is cured of disease". */
export function conditionRemoved(condition) {
  return CONDITION_WORDS[conditionKey(condition)]?.[1] ?? `is no longer ${lowerFirst(prettify(conditionKey(condition)))}`;
}

/** A list of conditions with each shown once and its count: ["diseased", "diseased", "asleep"] becomes "diseased x2, asleep". */
export function conditionList(conditions) {
  const counts = new Map();
  for (const c of conditions ?? []) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts].map(([c, n]) => (n > 1 ? `${c} x${n}` : c)).join(', ');
}

/** "a, b, and c", as bxvtt's joinList writes it. */
export function joinList(items) {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

const COIN_NAMES = { pp: ['platinum piece', 'platinum pieces'], gp: ['gold piece', 'gold pieces'], ep: ['electrum piece', 'electrum pieces'], sp: ['silver piece', 'silver pieces'], cp: ['copper piece', 'copper pieces'] };

/** Coins as list items, highest denomination first: "3 gold pieces", "4 silver pieces". */
export function coinParts(coins) {
  return ['pp', 'gp', 'ep', 'sp', 'cp'].flatMap((d) => {
    const n = coins?.[d] ?? 0;
    return n === 0 ? [] : [`${n.toLocaleString('en-US')} ${COIN_NAMES[d][n === 1 ? 0 : 1]}`];
  });
}

const withArticle = (phrase) => `${/^(uni|use|usu|uri|ute|eu|one)/i.test(phrase) ? 'a' : /^(hour|honest|heir)/i.test(phrase) ? 'an' : /^[aeiou]/i.test(phrase) ? 'an' : 'a'} ${phrase}`;

/** Items as bxvtt's itemList writes them: a valuable by its phrase as the server states it, repeats grouped, unnamed ones as "something". */
export function itemList(ids, names) {
  const groups = new Map();
  let unnamed = false;
  for (const id of ids ?? []) {
    const phrase = names.valuablePhrases?.[id];
    const one = names.items[id];
    if (!phrase && !one) {
      unnamed = true;
      continue;
    }
    const key = phrase ?? one;
    const group = groups.get(key) ?? { phrase, one, many: names.itemsPlural?.[id] ?? (one ? `${one}s` : undefined), count: 0 };
    group.count += 1;
    groups.set(key, group);
  }
  const parts = [...groups.values()].map((g) => (g.count === 1 ? g.phrase ?? withArticle(g.one) : `${g.count} ${g.many ?? g.one}`));
  if (unnamed) parts.push(parts.length ? 'something else' : 'something');
  return parts;
}

/** The goods an event moved, as bxvtt's goodsText writes them: items, then exact coins or their worth in gold. */
export function goodsText(event, names) {
  const parts = itemList(event.item_ids, names);
  const coins = coinParts(event.coins);
  if (coins.length) parts.push(...coins);
  else if (event.coins_gp_value > 0) parts.push(`${event.coins_gp_value.toLocaleString('en-US')} gp in coin`);
  return parts.length ? joinList(parts) : 'a few coins';
}

// The events that follow a sprung trap in one result: its saves, its damage, and what it does to each member.
const TRAP_RESULT_EVENTS = new Set(['saving_throw_rolled', 'damage_dealt', 'damage_absorbed', 'condition_gained', 'effect_attached', 'hit_points_reported', 'death']);

const ITEM_VERBS = { purchase: 'buys', grant: 'receives', treasure: 'takes' };

/**
 * One line per event, from the event's own fields. Falls back to the server's English line for an event type it
 * has no wording for. `messages[i]` belongs to `events[i]`.
 */
export function plainLines(events, messages, names, { only } = {}) {
  const lines = [];
  const died = new Set((events ?? []).filter((e) => e.event_type === 'death').map((e) => e.target_id));
  (events ?? []).forEach((event, index) => {
    if (only === 'player' && event.visibility === 'referee') return;
    // A death line already says it; the condition line that comes with it would repeat it.
    if (event.event_type === 'condition_gained' && event.condition === 'dead' && died.has(event.target_id)) return;
    const fallback = nameIds(messages?.[index] ?? event.code, names);
    let text;
    switch (event.event_type) {
      case 'battle_round':
        text = `Round ${event.round} begins.`;
        break;
      case 'attack_rolled': {
        const sure = event.roll == null;
        const result = String(event.code).split('.').pop().replace(/_/g, ' ');
        text = sure
          ? `${who(event.attacker_id, names)} attacks ${who(event.defender_id, names)} with ${event.attack_name}: ${result}, no roll needed.`
          : `${who(event.attacker_id, names)} attacks ${who(event.defender_id, names)} with ${event.attack_name}: rolled ${event.roll} ${signed(event.modifier ?? 0)} = ${event.total}, needed ${event.required} against armour class ${event.defender_ac}. ${result[0].toUpperCase()}${result.slice(1)}.`;
        break;
      }
      case 'damage_dealt': {
        // bxvtt: "<target> takes <n> damage from <attacker>." The attacker is the breathing monster for a breath, which no other event names.
        const by = event.attacker_id ? ` from ${who(event.attacker_id, names)}` : '';
        const extras = [(event.rolls ?? []).length ? `dice ${event.rolls.join(', ')}` : '', (event.keys ?? []).length ? `damage type ${event.keys.join(', ')}` : ''].filter(Boolean);
        text = `${who(event.target_id, names)} takes ${event.amount} damage${by}${extras.length ? ` (${extras.join('; ')})` : ''}.`;
        break;
      }
      case 'damage_absorbed':
        text = `${event.attacker_id ? `${who(event.attacker_id, names)}'s attack` : 'The attack'} has no effect on ${who(event.target_id, names)}${(event.keys ?? []).length ? ` (absorbed: ${event.keys.join(', ')})` : ''}.`;
        break;
      case 'condition_gained':
        text = `${who(event.target_id, names)} ${conditionGained(event.condition)}.`;
        break;
      case 'condition_removed':
        text = `${who(event.target_id, names)} ${conditionRemoved(event.condition)}.`;
        break;
      case 'trap': {
        const target = event.character_id ? who(event.character_id, names) : undefined;
        const [dungeonId, level, place] = String(event.trap_ref ?? '').split(':');
        const area = names.areas?.[`${dungeonId}:${level}:${place}`];
        const beyond = event.direction ? ` beyond the ${event.direction} door` : '';
        if (event.code === 'exploration.trap.sprung') {
          // The event's character is the member who set the trap off (the first living member for a trap in a room), "set even when the
          // trap hits the whole party", and no field says whom it hits. The events that follow do: a trap that saves, hurts, or afflicts
          // more than one member names them all. bxvtt words every sprung trap "on <member>"; this is the tool's addition.
          const hit = new Set();
          for (let i = index + 1; i < events.length && TRAP_RESULT_EVENTS.has(events[i].event_type); i += 1) {
            const id = events[i].target_id;
            if (typeof id === 'string' && id.startsWith('character-')) hit.add(id);
          }
          text = hit.size > 1 ? 'A trap springs on the party.' : `${target ? `A trap springs on ${target}.` : 'A trap springs.'}`;
          // A treasure trap (a feature id) gets no area, and an area the party hasn't entered is not named.
          if (typeof event.feature_id !== 'string' && area) text += ` (Trap: ${area}.)`;
        } else if (event.code === 'exploration.trap.safe') text = "The trap doesn't go off.";
        else if (event.code === 'exploration.trap.found') text = `${target ?? 'The party'} finds a trap${beyond}.`;
        else if (event.code === 'exploration.trap.removed') text = `${target ?? 'The party'} removes the trap.`;
        else if (event.code === 'exploration.trap.removal_failed') text = `${target ?? 'The party'} fails to remove the trap.`;
        else text = fallback;
        break;
      }
      case 'location_entered': {
        // The server's own line names the area by its id ("enters area entrance hall"). bxvtt names it as the party's view does,
        // with a leading "The" in lower case in the middle of a sentence. An event with narrative text keeps the server's line.
        const area = event.location_kind === 'area' && !event.narrative ? names.areas?.[`${event.dungeon_id}:${event.level_number}:${event.location_id}`] : undefined;
        text = area ? `The party enters ${area.replace(/^The /, 'the ')}.` : fallback;
        break;
      }
      case 'items_dropped':
        text = Array.isArray(event.item_ids) && event.character_id ? `${who(event.character_id, names)} drops ${goodsText(event, names)}.` : fallback;
        break;
      case 'items_given':
        text = Array.isArray(event.item_ids) && event.character_id && event.recipient_id ? `${who(event.character_id, names)} gives ${goodsText(event, names)} to ${who(event.recipient_id, names)}.` : fallback;
        break;
      case 'items_left_behind':
        text = Array.isArray(event.item_ids) ? `The party can't carry it all and leaves behind ${goodsText(event, names)}.` : fallback;
        break;
      case 'item_acquired':
        // An event with no item list (an older server) keeps the server's own line.
        text = Array.isArray(event.item_ids) && event.character_id ? `${who(event.character_id, names)} ${ITEM_VERBS[event.origin] ?? 'gets'} ${goodsText(event, names)}.` : fallback;
        break;
      case 'death':
        text = `${who(event.target_id, names)} dies.`;
        break;
      case 'monster_defeated':
        text = `${who(event.monster_id, names)} is defeated (${event.outcome}, worth ${event.xp} experience points).`;
        break;
      case 'member_moved':
        text = `${who(event.character_id, names)} makes a ${String(event.move).replace(/_/g, ' ')} and stands ${event.distance_feet} feet from ${who(event.group_id, names)}.`;
        break;
      case 'adventure_xp_award':
        text = `The party earns ${event.monster_xp} experience points for monsters and ${event.treasure_xp} for treasure. Each survivor gets ${event.share}.`;
        break;
      case 'xp_awarded':
        text = `${who(event.character_id, names)} gains ${event.gained ?? event.modified_award} experience points${event.level_after ? ` and is level ${event.level_after}` : ''}.`;
        break;
      case 'journal_entry_added':
        text = `Journal: ${event.text}`;
        break;
      default:
        text = fallback;
    }
    lines.push({ text, detail: '', visibility: event.visibility ?? 'player' });
  });
  return lines;
}

/**
 * The feed renderer for one play session. `render` handles the events of an outcome, `refusal` handles rejections.
 * Both use the bxvtt bridge when one was given and the plain renderer otherwise.
 */
export function createRenderer({ bxvtt, names: initial } = {}) {
  let names = initial ?? emptyNames();
  const run = (job, plain) => (bxvtt?.ok ? runBridge(bxvtt, [job])[0] : plain());
  return {
    get bxvttOn() {
      return Boolean(bxvtt?.ok);
    },
    get names() {
      return names;
    },
    /** Learn the names a player view states. */
    learn(view) {
      names = namesFromView(view, names);
    },
    /** Learn the names of the adventure's own items and spells, from the slot's snapshot. */
    learnAdventure(adventure) {
      names = {
        ...names,
        items: { ...Object.fromEntries((adventure?.items ?? []).map((i) => [i.id, i.name])), ...names.items },
        spells: { ...Object.fromEntries((adventure?.spells ?? []).map((s) => [s.id, s.name])), ...names.spells },
      };
    },
    /** Lines for the events of an outcome. `before` is the view before the command. */
    events(outcome, { before, only = 'all' } = {}) {
      if (outcome.view) names = namesFromView(outcome.view, namesFromView(before, names));
      names = withEventNames(names, outcome.events);
      const job = { kind: 'events', events: outcome.events ?? [], messages: outcome.messages ?? [], view: outcome.view, before, only };
      return run(job, () => plainLines(outcome.events, outcome.messages, names, { only }));
    },
    /** Two renderings of one outcome in one bridge call: the lines a player reads, and every line with referee lines. */
    both(outcome, { before } = {}) {
      if (outcome.view) names = namesFromView(outcome.view, namesFromView(before, names));
      names = withEventNames(names, outcome.events);
      const events = outcome.events ?? [];
      const messages = outcome.messages ?? [];
      const base = { kind: 'events', events, messages, view: outcome.view, before };
      // Each referee-only event is also rendered alone, so its line keeps the event type it came from.
      const refereeAt = events.map((e, i) => i).filter((i) => events[i].visibility === 'referee');
      const single = refereeAt.map((i) => ({ kind: 'events', events: [events[i]], messages: [messages[i]], view: outcome.view, before, only: 'all' }));
      let player;
      let all;
      let singles;
      if (bxvtt?.ok) {
        const results = runBridge(bxvtt, [{ ...base, only: 'player' }, { ...base, only: 'all' }, ...single]);
        [player, all] = results;
        singles = results.slice(2);
      } else {
        player = plainLines(events, messages, names, { only: 'player' });
        all = plainLines(events, messages, names, { only: 'all' });
        singles = single.map((j) => plainLines(j.events, j.messages, names, { only: 'all' }));
      }
      const referee = singles.flatMap((lines, k) => lines.map((l) => ({ ...l, type: events[refereeAt[k]].event_type })));
      return { player, all, referee };
    },
    /** Sentences for the rejections of a refused command. */
    refusal(outcome, view) {
      const job = { kind: 'rejections', rejections: outcome.rejections ?? [], view: view ?? outcome.view ?? {} };
      const snapshot = names;
      return run(job, () => (outcome.rejections ?? []).map((r) => plainRejection(r, snapshot)));
    },
  };
}
