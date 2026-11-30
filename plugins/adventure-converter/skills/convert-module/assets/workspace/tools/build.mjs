#!/usr/bin/env node
// Build the adventure, or one part of it alone, then validate it against the server and lint it.
//
// Derived from adventures/tools/build.mjs in mmacy/bxvtt (https://github.com/mmacy/bxvtt), which is
// MIT licensed. This version builds one adventure from site modules, takes the engine version from
// the server, and adds the contract check, the lint, and the build record.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { ContractError, assemble } from './assemble.mjs';
import { describeLevel, renderLevel } from './lib.mjs';
import { RULES, applyAllow, lint } from './lint.mjs';
import { ROOT, at, cli, fail, server, serverUrl, shortHash, shown, workspace } from './workspace.mjs';

const USAGE = `
Usage: node tools/build.mjs [--site <name>] [--maps] [--no-lint] [--out <file>] [--offline] [--url <server>]

Builds the adventure from src/<slug>/ and writes <slug>.json. It checks each source module against
the site contract, validates the document against the bxapi server, and lints it. When any of the
three fails, it writes nothing and exits with status 1.

  --site <name>   Build sites/<name>.mjs alone, in a stand-in town, to .build/<name>.json.
                  --site campaign builds campaign.mjs with a stand-in dungeon.
  --maps          Print each level as text, with its areas, exits, and features.
  --no-lint       Skip the lint. The contract check and the validation still run.
  --out <file>    Write the document to this file and not to the usual one.
  --offline       Don't call the server. Nothing is validated, and the engine version comes from
                  tools/base-monsters.json.
  --rules         List the lint rules and stop.
  --url <server>  The bxapi server. Default: $BXAPI_URL, then http://127.0.0.1:8651.

A lint finding names a rule, a source file, and an id. Fix it, or add { rule, id, reason } to the
\`allow\` export of that file. tools/README.md explains each rule.
`;

const { options, args } = cli(USAGE, { site: 'value', maps: 'flag', 'no-lint': 'flag', out: 'value', offline: 'flag', url: 'value', rules: 'flag' });
if (args.length) fail(`build.mjs takes no file argument (got "${args[0]}"). To build one part, use --site <name>.`);
if (options.rules) {
  for (const [rule, [level, text]] of Object.entries(RULES)) console.log(`${rule} (${level}): ${text}`);
  process.exit(0);
}

const { slug } = workspace();
const out = options.out ?? (options.site ? at('.build', `${options.site}.json`) : at(`${slug}.json`));
const notWritten = () => (existsSync(out) ? `${shown(out)} was not written. The file on disk is from an earlier build.` : `${shown(out)} was not written.`);

let built;
try {
  built = await assemble({ site: options.site });
} catch (error) {
  if (error instanceof ContractError) {
    console.error(`The build stopped at the source modules:\n${error.message}\n${notWritten()}`);
    process.exit(1);
  }
  throw error;
}
for (const warning of built.warnings) console.log(`warning: ${warning}`);

// Normalise: a flag declared with flag() serialises to its key, and nothing but JSON is left.
const document = JSON.parse(JSON.stringify(built.document));
const payload = document.payload;

const basesFile = at('tools', 'base-monsters.json');
const catalogMonsters = existsSync(basesFile) ? JSON.parse(readFileSync(basesFile, 'utf8')) : null;
let meta;
if (options.offline) {
  if (!catalogMonsters) fail('--offline needs tools/base-monsters.json for the engine version. Run `node tools/catalogs.mjs` once against a server.');
  meta = { engine_version: catalogMonsters.engine_version, schema_version: document.schema_version, api_version: null };
} else {
  meta = await server(serverUrl(options)).meta();
}
document.engine_version = meta.engine_version;
document.schema_version = meta.schema_version ?? document.schema_version;

const text = JSON.stringify(document, null, 2) + '\n';

if (!options.offline) {
  const api = server(serverUrl(options));
  const { status, body } = await api.request('POST', '/v1/adventures/validate', document);
  if (status !== 200 || !body?.valid) {
    console.error(`The server at ${api.baseUrl} (engine ${meta.engine_version}) refuses the document:`);
    console.error(`  ${body?.code ?? status}: ${body?.detail ?? JSON.stringify(body)}`);
    for (const problem of body?.errors ?? body?.problems ?? []) console.error(`  ${typeof problem === 'string' ? problem : JSON.stringify(problem)}`);
    console.error(`Fix the source the message points to. A reference to a missing id usually means a misspelt monster, item, or area id.\n${notWritten()}`);
    process.exit(1);
  }
}

let errors = 0;
let warnings = 0;
if (!options['no-lint']) {
  const commandsFile = at('ref', 'catalogs', 'commands.json');
  const itemFiles = ['equipment.json', 'magic-items.json'].map((name) => at('ref', 'catalogs', name)).filter(existsSync);
  const catalog = {
    monsters: catalogMonsters?.templates ?? null,
    commands: existsSync(commandsFile) ? JSON.parse(readFileSync(commandsFile, 'utf8')).items.map((c) => c.command_type) : null,
    tables: existsSync(at('ref', 'catalogs', 'tables.json')) ? JSON.parse(readFileSync(at('ref', 'catalogs', 'tables.json'), 'utf8')).tables : null,
    items: itemFiles.length === 2 ? new Set(itemFiles.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')).items.map((i) => i.id))) : null,
  };
  const findings = lint(payload, built.parts, { declared: built.declared, inDocument: built.inDocument, partial: Boolean(options.site), bases: built.bases, records: built.records, catalog });
  const { kept, allowed, stale } = applyAllow(findings, built.parts, built.lintOff);
  for (const finding of kept) {
    console.log(`${finding.level === 'error' ? 'lint ' : 'warn '} ${finding.rule}  ${finding.file}  ${finding.id}\n       ${finding.message}`);
  }
  for (const entry of stale) console.log(`note   ${entry.file}: the allow entry { rule: '${entry.rule}', id: '${entry.id}' } matches no finding. Remove it if the finding was fixed.`);
  errors = kept.filter((f) => f.level === 'error').length;
  warnings = kept.filter((f) => f.level === 'warn').length;
  if (allowed) console.log(`${allowed} finding${allowed === 1 ? '' : 's'} allowed by an allow list or LINT_OFF.`);
  if (errors) {
    console.error(
      `\n${errors} lint finding${errors === 1 ? '' : 's'}. Fix each one, or add { rule: '<rule>', id: '<id>', reason: '<why>' } to the \`allow\` export of the file it names.\n${notWritten()}`,
    );
    process.exit(1);
  }
}

mkdirSync(at('.build'), { recursive: true });
writeFileSync(out, text);
const hash = shortHash(text);

// The build's record, which dump-text.mjs and check.mjs read to tell the parts apart.
const prefixOf = (name) => name.replace(/-/g, '_');
// The part an id belongs to: the part whose name is the id, or starts it with an underscore after.
// When one part's name starts another's (mill and mill-cellar), the longer name wins.
const ownerOf = (id) =>
  built.parts
    .filter((part) => part.kind !== 'shared' && (id === prefixOf(part.name) || id.startsWith(`${prefixOf(part.name)}_`)))
    .sort((a, b) => b.name.length - a.name.length)[0]?.name;
const record = {
  // The path is relative to the workspace root.
  document: relative(ROOT, resolve(out)),
  hash,
  built: new Date().toISOString(),
  engine_version: meta.engine_version,
  api_version: meta.api_version ?? null,
  validated: !options.offline,
  linted: !options['no-lint'],
  parts: built.parts
    .filter((part) => part.kind !== 'shared')
    .map((part) => ({
      name: part.name,
      file: part.file,
      dungeons: (part.exports.dungeons ?? []).map((d) => d.id),
      triggers: (part.exports.triggers ?? []).map((t) => t.id),
      quests: (part.exports.quests ?? []).map((q) => q.id),
      monsters: payload.monsters.filter((m) => ownerOf(m.id) === part.name).map((m) => m.id),
      items: payload.items.filter((i) => ownerOf(i.id) === part.name).map((i) => i.id),
      hidden: part.hidden,
    })),
  monster_bases: Object.fromEntries(Object.entries(built.bases).filter(([id]) => payload.monsters.some((m) => m.id === id))),
};
const recordFile = at('.build', `${options.site ?? slug}.manifest.json`);
writeFileSync(recordFile, JSON.stringify(record, null, 2) + '\n');

const levels = payload.dungeons.flatMap((d) => d.levels);
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
console.log(
  `wrote ${shown(out)}: ${count(payload.dungeons.length, 'dungeon')}, ${count(levels.length, 'level')}, ${count(levels.reduce((n, l) => n + l.areas.length, 0), 'area')}, ${count(payload.triggers.length, 'trigger')}, ${count(payload.quests.length, 'quest')}, ${count(payload.monsters.length, 'bundled monster')}. Engine ${meta.engine_version}. Hash ${hash}.`,
);
console.log(
  [
    options.offline ? 'Not validated (--offline).' : 'The server accepts it.',
    options['no-lint'] ? 'Not linted (--no-lint).' : `Lint: no errors${warnings ? `, ${count(warnings, 'warning')}` : ''}.`,
    built.flags ? `Wrote .build/flags.json and .build/flags.md (${count(built.flags.flags.length, 'flag value')}).` : '',
  ]
    .filter(Boolean)
    .join(' '),
);

if (options.maps) {
  for (const dungeon of payload.dungeons) {
    for (const level of dungeon.levels) {
      console.log(`\n${renderLevel(level, { title: `${dungeon.id} level ${level.number}: ${dungeon.name}` })}`);
      console.log(describeLevel(level, { dungeonId: dungeon.id }));
    }
  }
}
