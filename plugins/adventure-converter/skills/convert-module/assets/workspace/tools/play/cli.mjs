// Command line: parse the arguments, build the context, and run one verb.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError, createClient, describeProblem } from './api.mjs';
import { BridgeError, createRenderer, preflightBxvtt, resolveBxvtt } from './feed.mjs';
import { verbRef } from './referee.mjs';
import { TOOL_VERSION, UserError } from './runtime.mjs';
import * as v from './verbs.mjs';

const here = dirname(fileURLToPath(import.meta.url));

export const USAGE = `play.mjs ${TOOL_VERSION}: play the adventure from a terminal, as a player at a table sees it.

  node tools/play.mjs <slot> <verb> [arguments] [options]

Player verbs
  new '<party json>' <seed>        start a game (or: new --party <file.json> <seed>); --adventure <file> picks the adventure; a character's "level" is raised to after the start
  new ... --dry-run                roll the characters and show their hit points and gold, start nothing
  look [--map-features]            the scene, with the map; --brief for what is new only
  map                              the party's map alone (the same numbers and walked cells as look)
  do '<command json>'              send one play command, print its feed, then the scene
  go <x>,<y>  |  go n n e          walk over cells the party has walked (a seen cell only as the last leg, else it stops before it and says why); stops at anything new and at a shut door the party never opened; reopens a door the party opened before that has swung shut (--stop-at-doors stops at every shut door)
  battle <orders>                  play one battle round for the party from short orders (run it with no orders for the list)
  light [member] [torch|lantern]   try to light a source until it catches (never when one already burns, without --force)
  prepare                          rest a night, then fill every caster's slots (party file spells, repeated; else the first spell offered); prints the clock
  sheet [member]                   full character sheets, packs, and spell modes
  journal                          the whole journal
  help [command_type [field]]      the commands legal now with their fields; or one command, or one field in full
  help --all                       every play command by the mode it is legal in
  log [--counts] [--json] [-n N]   the command log; --counts for the totals; refused commands are counted apart
  ledger                           one row for each return to town
  brief on|off                     make brief output the default for this slot
  fork <new-slot>                  copy this game as it stands into a new slot
  end                              delete the game from the server and mark the slot ended

Referee verbs (use them only when a referee would act; each use counts in the log)
  ref view [--level [n]] [--all-levels] [--dungeon <id>]   the key for the party's own area, or a whole level; --near adds the keys of features one step away and of the area that holds each
  ref view --cell <x>,<y>          the key for one cell the party has seen
  ref log [--all] [-n N]           lines that went to the referee's screen only, new ones since you last read
  ref flag <key> <value>           set a flag, as on the Story tab
  ref do '<command json>'          send any referee command
  ref note <text>                  record a note (also a record_note command)
  ref notes                        the notes so far
  ref story [--site <part>]        every quest and trigger with its referee text (spoils the adventure)
  ref roll <dice> ...              roll dice through the game
  ref recruit '<party entry json>' add a character to the party

Without a slot
  slots                            list your slots (those that start with $PLAY_AGENT, when it is set)
  --self-test                      run the tool's own tests

Options (any verb)
  --url <address>      the bxapi server (else $BXAPI_URL, else bxapi_url in workspace.json, else http://127.0.0.1:8651 with a warning)
  --bxvtt <checkout>   read feed lines from bxvtt's own text module (else $BXVTT_DIR)
  --brief | --full     print only what changed, or everything, for this call
  --adventure <file>   the adventure to play (else $PLAY_ADVENTURE, else the only .json file at the workspace root)
  --no-referee         refuse every ref verb

Environment
  PLAY_AGENT           your name: slot names start with it, and slots lists only those

Reference: tools/play/README.md`;

const VALUE_FLAGS = new Set(['url', 'adventure', 'bxvtt', 'root', 'seed', 'party', 'site', 'dungeon', 'n', 'tries', 'cell']);
const BOOL_FLAGS = new Set(['brief', 'full', 'dry-run', 'dry', 'replace', 'auto-seed', 'all', 'counts', 'json', 'map', 'map-features', 'all-levels', 'force', 'no-referee', 'string', 'strict', 'no-rest', 'prompts', 'stop-at-doors', 'self-test', 'help-tool', 'near']);

const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());

export function parseArgs(argv) {
  const options = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-n') {
      options.n = argv[++i];
    } else if (arg.startsWith('--')) {
      const [name, inline] = arg.slice(2).split(/=(.*)/s, 2);
      if (name === 'level') {
        const next = argv[i + 1];
        options.level = inline ?? (next !== undefined && /^\d+$/.test(next) ? argv[++i] : true);
      } else if (VALUE_FLAGS.has(name)) {
        options[camel(name)] = inline ?? argv[++i];
      } else if (BOOL_FLAGS.has(name)) {
        options[camel(name)] = true;
      } else {
        throw new UserError(`Unknown option --${name}. Run the tool with no arguments for the list.`);
      }
    } else positional.push(arg);
  }
  if (options.dry) options.dryRun = true;
  if (options.n !== undefined && !/^\d+$/.test(String(options.n))) throw new UserError('-n takes a whole number.');
  return { options, positional };
}

/** The workspace root: the parent of the directory that holds play.mjs, unless --root says otherwise. */
export function workspaceRoot(options) {
  return resolve(options.root ?? process.env.PLAY_ROOT ?? resolve(here, '..', '..'));
}

export const DEFAULT_URL = 'http://127.0.0.1:8651';

/**
 * The server address, and where it came from: `--url`, then `$BXAPI_URL`, then `bxapi_url` in the workspace's
 * workspace.json, then the default. The default carries a warning, because port 8651 may belong to another project.
 */
export function resolveServerUrl(options, root, env = process.env) {
  if (options.url) return { url: options.url, source: '--url' };
  if (env.BXAPI_URL) return { url: env.BXAPI_URL, source: '$BXAPI_URL' };
  const record = join(root, 'workspace.json');
  if (existsSync(record)) {
    try {
      const url = JSON.parse(readFileSync(record, 'utf8')).bxapi_url;
      if (url) return { url, source: 'workspace.json' };
    } catch {
      // An unreadable record is the same as none.
    }
  }
  return {
    url: DEFAULT_URL,
    source: 'default',
    warning: `Warning: no --url, no $BXAPI_URL, and no bxapi_url in workspace.json, so this uses the default ${DEFAULT_URL}, which may be another project's server. Set one of them to the server you were given.`,
  };
}

export function buildContext(options, out = (line) => console.log(line)) {
  const root = workspaceRoot(options);
  const server = resolveServerUrl(options, root);
  const checkout = options.bxvtt ?? process.env.BXVTT_DIR;
  const bxvtt = resolveBxvtt(checkout);
  if (checkout && !bxvtt.ok) throw new UserError(bxvtt.message);
  if (bxvtt.ok) preflightBxvtt(bxvtt);
  const client = createClient(server.url, { onFirstUse: () => server.warning && out(server.warning) });
  return { root, options, out, client, server, bxvtt, renderer: createRenderer({ bxvtt }) };
}

const GLOBAL_OPTIONS = new Set(['url', 'bxvtt', 'root', 'brief', 'full', 'adventure', 'noReferee', 'selfTest', 'helpTool']);

// The options each verb takes besides the global ones. An option a verb ignores is an error, never a silent no-op.
const VERB_OPTIONS = {
  new: ['party', 'seed', 'dryRun', 'dry', 'autoSeed', 'replace'],
  look: ['mapFeatures', 'map'],
  go: ['stopAtDoors'],
  battle: ['dry', 'dryRun', 'strict'],
  light: ['force', 'tries'],
  prepare: ['noRest', 'force'],
  help: ['all'],
  log: ['counts', 'json', 'n'],
  'ref view': ['level', 'dungeon', 'allLevels', 'cell', 'all', 'near'],
  'ref log': ['all', 'n', 'prompts'],
  'ref flag': ['string'],
  'ref story': ['site', 'all'],
  'ref recruit': ['seed'],
};

/** Refuse an option that the verb doesn't take, naming the options it does take. */
export function checkOptions(options, verb, sub) {
  const name = verb === 'ref' && sub ? `ref ${sub}` : verb;
  const allowed = new Set(VERB_OPTIONS[name] ?? []);
  for (const key of Object.keys(options)) {
    if (GLOBAL_OPTIONS.has(key) || allowed.has(key)) continue;
    const flag = key === 'n' ? '-n' : `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
    const takes = [...allowed].filter((k) => !['dry'].includes(k)).map((k) => (k === 'n' ? '-n' : `--${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`));
    throw new UserError(`${flag} has no effect on ${name}, so it is not accepted. ${name} takes ${takes.length ? takes.join(', ') : 'no options of its own'}, and the options every verb takes (--url, --bxvtt, --brief, --full).`);
  }
}

const SLOT_VERBS = {
  new: v.verbNew, look: v.verbLook, map: v.verbMap, do: v.verbDo, go: v.verbGo, battle: v.verbBattle, light: v.verbLight,
  prepare: v.verbPrepare, sheet: v.verbSheet, journal: v.verbJournal, help: v.verbHelp, log: v.verbLog, ledger: v.verbLedger, brief: v.verbBrief,
  fork: v.verbFork, end: v.verbEnd, ref: verbRef, slots: (ctx) => v.verbSlots(ctx),
};

export async function run(argv, out = (line) => console.log(line)) {
  // Like every other tool in the workspace, `--help` or `-h` alone prints the usage.
  if (argv.length === 1 && (argv[0] === '--help' || argv[0] === '-h')) return out(USAGE);
  const { options, positional } = parseArgs(argv);
  if (options.selfTest) {
    const { selfTest } = await import('./selftest.mjs');
    return selfTest(options);
  }
  const [first, ...more] = positional;
  if (first === 'help' && !more.length && options.all) {
    checkOptions(options, 'help');
    return v.verbHelp(buildContext(options, out), '', []);
  }
  if (!first || first === '--help' || options.helpTool) return out(USAGE);
  const ctx = buildContext(options, out);
  if (first === 'slots') return v.verbSlots(ctx);
  if (!more.length) {
    if (first === 'help') return out(USAGE);
    throw new UserError(`Give a verb after the slot: node tools/play.mjs ${first} <verb>. Run the tool with no arguments for the list.`);
  }
  const [verb, ...rest] = more;
  const handler = SLOT_VERBS[verb];
  if (!handler) throw new UserError(`Unknown verb "${verb}". Run the tool with no arguments for the list of verbs.`);
  checkOptions(options, verb, rest[0]);
  return handler(ctx, first, rest);
}

export async function main(argv) {
  try {
    const result = await run(argv);
    if (typeof result === 'number') process.exitCode = result;
  } catch (error) {
    if (error instanceof UserError || error instanceof BridgeError) console.log(error.message);
    else if (error instanceof ApiError) console.log(describeProblem(error));
    else console.log(`The play tool failed: ${error.stack ?? error}`);
    process.exitCode = 1;
  }
}

