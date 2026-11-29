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
  return { members: {}, monsters: {}, groups: {}, items: {}, spells: {} };
}

/** Add the names a player view states to a names object, keeping earlier names for things that have gone. */
export function namesFromView(view, base = emptyNames()) {
  const names = {
    members: { ...base.members },
    monsters: { ...base.monsters },
    groups: { ...base.groups },
    items: { ...base.items },
    spells: { ...base.spells },
  };
  for (const m of view?.party ?? []) names.members[m.id] = m.name;
  Object.assign(names.items, view?.item_names ?? {});
  Object.assign(names.spells, view?.spell_names ?? {});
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
  for (const e of events ?? []) Object.assign(items, e.item_names ?? {});
  return { ...names, items };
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
      case 'damage_dealt':
        text = `${who(event.target_id, names)} takes ${event.amount} damage${(event.rolls ?? []).length ? ` (dice ${event.rolls.join(', ')})` : ''}.`;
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
