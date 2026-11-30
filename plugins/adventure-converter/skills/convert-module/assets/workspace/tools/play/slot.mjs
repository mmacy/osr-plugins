// One directory per slot, under .build/play/<slot>/. Nothing is shared between slots.
//
//   slot.json          the session id, the adventure file and its hash, versions, seeds, brief default, status
//   adventure.json     the snapshot of the adventure the game started with
//   log.jsonl          one line per accepted command (a go or a battle round is one line; a referee verb is one line)
//   refused.jsonl      one line per refused command, kept apart so the log counts only what the game accepted
//   setup.jsonl        what `new` did to the party before play (experience awards for a level); never counted
//   referee-log.jsonl  every line that went to the referee's screen only
//   notes.jsonl        referee notes
//   seen.json          the text the players have already read, so the log can tell new text from old
//   last-scene.json    what the last scene printed, so brief mode prints only what changed
//   map-memory.json    the order the party first saw each area, and the cells it has walked, for a steady map
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const SLOT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function playDir(root) {
  return join(root, '.build', 'play');
}

export function slotDir(root, slot) {
  return join(playDir(root), slot);
}

const readJson = (file, fallback) => {
  if (!existsSync(file)) return fallback;
  return JSON.parse(readFileSync(file, 'utf8'));
};
const readLines = (file) =>
  existsSync(file)
    ? readFileSync(file, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : [];

export function openSlot(root, slot) {
  const dir = slotDir(root, slot);
  const f = (name) => join(dir, name);
  const store = {
    slot,
    dir,
    exists: () => existsSync(f('slot.json')),
    create(meta, adventureText) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(f('adventure.json'), adventureText);
      store.saveMeta(meta);
    },
    meta: () => readJson(f('slot.json'), null),
    saveMeta: (meta) => writeFileSync(f('slot.json'), JSON.stringify(meta, null, 2)),
    updateMeta(patch) {
      const meta = { ...store.meta(), ...patch };
      store.saveMeta(meta);
      return meta;
    },
    adventure: () => JSON.parse(readFileSync(f('adventure.json'), 'utf8')).payload,
    adventureText: () => readFileSync(f('adventure.json'), 'utf8'),
    entries: () => readLines(f('log.jsonl')),
    refused: () => readLines(f('refused.jsonl')),
    nextNumber: () => readLines(f('log.jsonl')).length + 1,
    append(entry) {
      const entries = store.entries();
      const full = { n: entries.length + 1, t: new Date().toISOString(), ...entry };
      appendFileSync(f('log.jsonl'), JSON.stringify(full) + '\n');
      return full;
    },
    appendRefused(entry) {
      appendFileSync(f('refused.jsonl'), JSON.stringify({ t: new Date().toISOString(), ...entry }) + '\n');
    },
    /** The setup log: what `new` did to the party before play began (experience awards for a level). Never counted as commands. */
    setup: () => readLines(f('setup.jsonl')),
    appendSetup(entry) {
      appendFileSync(f('setup.jsonl'), JSON.stringify({ n: store.setup().length + 1, t: new Date().toISOString(), kind: 'setup', ...entry }) + '\n');
    },
    refereeLines: () => readLines(f('referee-log.jsonl')),
    appendRefereeLines(lines, context) {
      const total = store.refereeLines().length;
      lines.forEach((line, index) => {
        const entry = typeof line === 'string' ? { text: line } : line;
        appendFileSync(f('referee-log.jsonl'), JSON.stringify({ i: total + index + 1, ...entry, ...context }) + '\n');
      });
    },
    markRefereeRead(only = null) {
      const lines = store.refereeLines().map((l) => (only === null || only.includes(l.i) ? { ...l, read: true } : l));
      writeFileSync(f('referee-log.jsonl'), lines.map((l) => JSON.stringify(l)).join('\n') + (lines.length ? '\n' : ''));
    },
    notes: () => readLines(f('notes.jsonl')),
    appendNote(note) {
      appendFileSync(f('notes.jsonl'), JSON.stringify({ t: new Date().toISOString(), ...note }) + '\n');
    },
    seen: () => new Set(readJson(f('seen.json'), [])),
    saveSeen: (set) => writeFileSync(f('seen.json'), JSON.stringify([...set])),
    memory: () => readJson(f('map-memory.json'), { areas: {}, walked: {} }),
    saveMemory: (memory) => writeFileSync(f('map-memory.json'), JSON.stringify(memory)),
    lastScene: () => readJson(f('last-scene.json'), null),
    saveLastScene: (scene) => writeFileSync(f('last-scene.json'), JSON.stringify(scene)),
    remove: () => rmSync(dir, { recursive: true, force: true }),
  };
  return store;
}

/** The agent name that slot names start with, from $PLAY_AGENT, or null. */
export function agentName(env = process.env) {
  return env.PLAY_AGENT && env.PLAY_AGENT.trim() ? env.PLAY_AGENT.trim() : null;
}

/** The slots a caller should see: those whose names start with its agent name, or all when none is set. */
export function ownSlots(root, env = process.env) {
  const agent = agentName(env);
  return listSlots(root).filter((s) => !agent || s.slot.startsWith(agent));
}

/** Every slot under the root, with its metadata. */
export function listSlots(root) {
  const base = playDir(root);
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(base, d.name, 'slot.json')))
    .map((d) => {
      const store = openSlot(root, d.name);
      const entries = store.entries();
      return { slot: d.name, meta: store.meta(), commands: entries.filter((e) => e.kind !== 'referee').length, last: entries.at(-1) };
    });
}
