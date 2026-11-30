// Load the adventure's source modules, check each against the contract, gather the flags they
// export, and put the document together. build.mjs and flags.mjs both use this, so the document
// one builds and the flag lists the other writes come from the same code.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { envelope } from './lib.mjs';
import { flagUses } from './lint.mjs';
import { at, sourceDir, workspace } from './workspace.mjs';

const FLAGS_JSON = at('.build', 'flags.json');
const FLAGS_MD = at('.build', 'flags.md');
const SETTERS = ['game', 'referee', 'either'];

const importSource = (relative) => import(pathToFileURL(`${sourceDir()}/${relative}`).href);
const relativeFile = (relative) => `src/${workspace().slug}/${relative}`;

// A problem with a module is a sentence that names the file and says what to change.
class ContractError extends Error {}

function checkFlags(file, flags, problems) {
  if (flags === undefined) return [];
  if (!Array.isArray(flags)) {
    problems.push(`${file}: the export \`flags\` must be an array. Write \`export const flags = exportFlags(FLAG_ONE, FLAG_TWO);\`.`);
    return [];
  }
  // An entry is one value of one flag. A flag declared with flag() is accepted whole.
  const entries = flags.flatMap((entry) => (Array.isArray(entry?.entries) ? entry.entries : [entry]));
  entries.forEach((entry, n) => {
    const what = `${file}: flags entry ${n + 1}${entry?.key ? ` (${entry.key} = ${entry.value})` : ''}`;
    if (!entry || typeof entry.key !== 'string' || !entry.key) problems.push(`${what} needs a key, such as "mill.sluice".`);
    else if (entry.value === undefined || entry.value === null) problems.push(`${what} needs a value.`);
    else if (!SETTERS.includes(entry.setBy)) problems.push(`${what} needs setBy: one of ${SETTERS.join(', ')}.`);
    else if (typeof entry.meaning !== 'string' || !entry.meaning.trim()) problems.push(`${what} needs a meaning: one sentence on what the value does.`);
  });
  return entries;
}

function checkMarkers(file, module, problems) {
  const list = (name) => {
    if (module[name] === undefined) return [];
    if (!Array.isArray(module[name])) {
      problems.push(`${file}: the export \`${name}\` must be an array.`);
      return [];
    }
    return module[name];
  };
  const hidden = list('hidden');
  hidden.forEach((id) => {
    if (typeof id !== 'string') problems.push(`${file}: each entry of \`hidden\` is a string: a cache's feature id, or dungeon/level/feature.`);
  });
  const instructions = list('instructions');
  instructions.forEach((entry, n) => {
    if (typeof entry?.at !== 'string' || typeof entry?.needs?.command_type !== 'string') {
      problems.push(`${file}: instructions entry ${n + 1} must be { at: '<trigger id, feature id, or dungeon/level>', needs: <a command, such as setFlag(...)> }.`);
    }
  });
  const allow = list('allow');
  allow.forEach((entry, n) => {
    if (typeof entry?.rule !== 'string' || typeof entry?.id !== 'string' || typeof entry?.reason !== 'string' || !entry.reason.trim()) {
      problems.push(`${file}: allow entry ${n + 1} must be { rule, id, reason }, with the rule and the id as the lint printed them and a reason in words.`);
    }
  });
  return { hidden, instructions, allow };
}

const SITE_FIELDS = ['dungeons', 'travel_turns', 'triggers', 'quests', 'hooks'];
const CAMPAIGN_FIELDS = ['name', 'description', 'hooks', 'party', 'town', 'triggers', 'quests'];
const MARKERS = ['flags', 'hidden', 'instructions', 'allow'];

function checkTriggers(file, exports, problems) {
  for (const field of ['triggers', 'quests', 'hooks']) {
    if (exports[field] !== undefined && !Array.isArray(exports[field])) problems.push(`${file}: \`${field}\` must be an array.`);
  }
  (Array.isArray(exports.triggers) ? exports.triggers : []).forEach((t, n) => {
    if (!t || typeof t.id !== 'string') problems.push(`${file}: trigger ${n + 1} has no id. A helper that returns null, such as hiddenSpace() with no reveal, leaves a hole in the list.`);
    else if (!t.when?.pattern_type) problems.push(`${file}: trigger ${t.id} has no \`when\` pattern.`);
  });
  (Array.isArray(exports.quests) ? exports.quests : []).forEach((q, n) => {
    if (!q || typeof q.id !== 'string') problems.push(`${file}: quest ${n + 1} has no id.`);
    else if (!Array.isArray(q.objectives) || q.objectives.length === 0) problems.push(`${file}: quest ${q.id} has no objectives.`);
  });
  (Array.isArray(exports.hooks) ? exports.hooks : []).forEach((h, n) => {
    if (typeof h !== 'string') problems.push(`${file}: hook ${n + 1} is not a string.`);
  });
}

function checkExports(file, kind, exports, problems) {
  if (!exports || typeof exports !== 'object' || Array.isArray(exports)) {
    problems.push(`${file}: the default export must be one object. See "The site contract" in tools/README.md.`);
    return;
  }
  const fields = kind === 'campaign' ? CAMPAIGN_FIELDS : SITE_FIELDS;
  for (const name of Object.keys(exports)) {
    if (MARKERS.includes(name)) problems.push(`${file}: \`${name}\` is in the default export. Make it a named export: \`export const ${name} = [...]\`.`);
    else if (!fields.includes(name)) problems.push(`${file}: the default export has an unknown field \`${name}\`. The fields are ${fields.join(', ')}.`);
  }
  checkTriggers(file, exports, problems);
  if (kind === 'campaign') {
    if (typeof exports.name !== 'string' || !exports.name) problems.push(`${file}: the default export needs a \`name\`.`);
    if (!exports.town || typeof exports.town.name !== 'string') problems.push(`${file}: the default export needs a \`town\` with a name.`);
    if (exports.town?.travel_turns) problems.push(`${file}: leave \`travel_turns\` out of the town. Each site states its own.`);
    return;
  }
  if (!Array.isArray(exports.dungeons) || exports.dungeons.length === 0) {
    problems.push(`${file}: \`dungeons\` must be an array with at least one dungeon: { id, name, levels: [level.build(...)] }.`);
    return;
  }
  for (const dungeon of exports.dungeons) {
    if (typeof dungeon?.id !== 'string' || typeof dungeon?.name !== 'string') {
      problems.push(`${file}: each dungeon needs an id and a name.`);
      continue;
    }
    if (!Array.isArray(dungeon.levels) || dungeon.levels.length === 0) problems.push(`${file}: the dungeon ${dungeon.id} has no levels.`);
    for (const level of dungeon.levels ?? []) {
      if (typeof level?.width !== 'number' || !level.edges) {
        problems.push(`${file}: a level of ${dungeon.id} is not built. Pass level.build({ entrance, wandering, guidance }), not the LevelBuilder.`);
      }
    }
    if (!(dungeon.levels ?? []).some((level) => level?.entrance)) problems.push(`${file}: no level of ${dungeon.id} has an entrance. One level's build() must state the cell where the party arrives.`);
    const turns = exports.travel_turns?.[dungeon.id];
    if (!Number.isInteger(turns) || turns < 0) problems.push(`${file}: \`travel_turns\` needs a whole number of 10-minute turns for the dungeon ${dungeon.id}.`);
  }
}

// The built-in monster each bundled copy was made from: { copy id: base id }.
const bases = async () => (await importSource('shared.mjs')).monsterBases?.() ?? {};
const records = async () => (await importSource('shared.mjs')).monsterRecords?.() ?? {};

// Load one module and check it. `kind` is 'site', 'campaign', or 'shared'.
async function loadPart(name, kind, relative) {
  const file = relativeFile(relative);
  if (!existsSync(`${sourceDir()}/${relative}`)) throw new ContractError(`${file} doesn't exist. ${kind === 'site' ? 'Check the name against SITES in index.mjs and the files in sites/.' : ''}`);
  let module;
  try {
    module = await importSource(relative);
  } catch (error) {
    const where = /\.mjs:(\d+)/.exec(error.stack ?? '')?.[0] ?? '';
    throw new ContractError(`${file} failed to load: ${error.message}${where && !error.message.includes(where) ? ` (${where})` : ''}`);
  }
  const problems = [];
  const exports = kind === 'shared' ? {} : module.default;
  if (kind !== 'shared') checkExports(file, kind, exports, problems);
  const flags = checkFlags(file, module.flags, problems).map((entry) => ({
    module: name,
    key: entry.key,
    value: entry.value,
    setBy: entry.setBy,
    meaning: entry.meaning,
    when: entry.when ?? '',
    acts: entry.acts ?? entry.setBy !== 'game',
    once: entry.once ?? false,
    owner: entry.owner ?? null,
    group: entry.group ?? null,
    site: entry.site ?? null,
  }));
  const markers = checkMarkers(file, module, problems);
  if (problems.length) throw new ContractError(problems.join('\n'));
  return { name, kind, file, exports, flags, ...markers };
}

function flagsDocument(parts, payload, complete, kept = []) {
  const uses = payload ? flagUses(payload) : [];
  const entries = [...parts.flatMap((part) => part.flags), ...kept].map((entry) => ({
    ...entry,
    // Local change (osrlib 2.18.0): a count's values are exported as text and written as numbers,
    // and an increment (a set with no value) writes every count in turn.
    sets: [...new Set(uses.filter((use) => use.key === entry.key && (String(use.value) === String(entry.value) || use.value === null) && use.how === 'set').map((use) => use.where))],
    answers: [
      ...new Set(
        uses
          .filter((use) => use.key === entry.key && use.how !== 'set' && (String(use.value) === String(entry.value) || use.value === null))
          .map((use) => use.where),
      ),
    ],
  }));
  const declared = new Set(entries.map((entry) => `${entry.key}=${entry.value}`));
  const undeclared = uses
    .filter((use) => use.value !== null && !declared.has(`${use.key}=${String(use.value)}`))
    .map((use) => ({ key: use.key, value: use.value, where: use.where }));
  return {
    adventure: workspace().slug,
    // false while the build is still loading modules: the campaign's own flags and the lists of
    // what sets and answers each value are filled in at the end.
    complete,
    modules: [...parts.map((part) => ({ name: part.name, file: part.file })), ...[...new Set(kept.map((e) => e.module))].map((name) => ({ name, file: '(not loaded: kept from the last build)' }))],
    flags: entries,
    undeclared,
  };
}

function flagsMarkdown(doc) {
  const lines = [`# Flags of ${doc.adventure}`, ''];
  lines.push('This file is written by `node tools/flags.mjs` and by the full build. Don\'t edit it: change the `flags` export of the module that declares the flag.', '');
  // One count at the top, so a reviewer of an adventure with no referee needn't read the table for it.
  const byReferee = doc.flags.filter((f) => f.setBy !== 'game');
  const acted = doc.flags.filter((f) => f.acts);
  lines.push(`Values a referee sets (setBy referee or either): ${byReferee.length}. Values a referee acts on: ${acted.length}.`, '');
  const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  for (const module of doc.modules) {
    const mine = doc.flags.filter((entry) => entry.module === module.name);
    lines.push(`## ${module.name}`, '', `Declared in \`${module.file}\`.`, '');
    if (mine.length === 0) {
      lines.push('This module declares no flags.', '');
      continue;
    }
    lines.push('| Flag | Value | Set by | Set when | What it does | Referee acts | Works | What sets it | What answers it |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const e of mine) {
      lines.push(
        `| \`${cell(e.key)}\` | \`${cell(e.value)}\`${e.group ? ` (${cell(e.group)})` : ''} | ${e.setBy} | ${cell(e.when)} | ${cell(e.meaning)} | ${e.acts ? 'yes' : 'no'} | ${e.once ? 'once' : 'every time'} | ${cell(e.sets.join(', '))} | ${cell(e.answers.join(', '))} |`,
      );
    }
    lines.push('');
  }
  if (doc.undeclared.length) {
    lines.push('## Used and not declared', '', 'The adventure uses these, and no module exports them. The build\'s lint fails on each.', '');
    for (const u of doc.undeclared) lines.push(`- \`${u.key}\` = \`${u.value}\` in ${u.where}`);
    lines.push('');
  }
  return lines.join('\n');
}

function writeFlags(doc) {
  mkdirSync(at('.build'), { recursive: true });
  writeFileSync(FLAGS_JSON, JSON.stringify(doc, null, 2) + '\n');
  writeFileSync(FLAGS_MD, flagsMarkdown(doc));
}

// Load the parts and put a document together.
//   site undefined   the whole adventure: every site in SITES and campaign.mjs
//   site 'campaign'  campaign.mjs with a stand-in dungeon
//   site '<name>'    sites/<name>.mjs alone, in a stand-in town
// A single site's build loads nothing but that site, so another builder's broken file can't stop
// it, and it leaves .build/flags.json alone. The other two gather every module's flags first,
// because campaign.mjs reads .build/flags.json when it loads.
// Returns { name, document, parts, declared, inDocument, flags, warnings, lintOff, bases }.
export async function assemble({ site } = {}) {
  const warnings = [];
  let index;
  try {
    index = await importSource('index.mjs');
  } catch (error) {
    throw new ContractError(`${relativeFile('index.mjs')} failed to load: ${error.message}`);
  }
  const shared = await loadPart('shared', 'shared', 'shared.mjs');
  const badName = (index.SITES ?? []).find((name) => !/^[a-z0-9][a-z0-9-]*$/.test(name));
  if (badName) throw new ContractError(`${relativeFile('index.mjs')}: the site name "${badName}" in SITES must have lower-case letters, digits, and hyphens only.`);

  if (site && site !== 'campaign') {
    const part = await loadPart(site, 'site', `sites/${site}.mjs`);
    const payload = index.payloadOf(index.stubCampaign(site), [part.exports]);
    const stub = { name: 'campaign', kind: 'campaign', file: '(stand-in campaign)', exports: {}, flags: [], hidden: [], instructions: [], allow: [] };
    const known = existsSync(FLAGS_JSON) ? JSON.parse(readFileSync(FLAGS_JSON, 'utf8')).flags.filter((e) => e.module !== site && e.module !== 'shared') : [];
    return {
      name: site,
      document: envelope(payload),
      parts: [shared, part, stub],
      // A site may read a flag another part declares. Those are known from the last full gathering.
      declared: [...shared.flags, ...part.flags, ...known],
      inDocument: [site],
      flags: null,
      warnings,
      lintOff: index.LINT_OFF ?? [],
      bases: await bases(),
      records: await records(),
    };
  }

  // A value declared for a site that is not in SITES is not part of the adventure yet.
  shared.flags = shared.flags.filter((entry) => !entry.site || (index.SITES ?? []).includes(entry.site));

  // Gather: every site, tolerantly when only the campaign is being built.
  const previous = existsSync(FLAGS_JSON) ? JSON.parse(readFileSync(FLAGS_JSON, 'utf8')) : { flags: [] };
  const sites = [];
  const kept = [];
  for (const name of index.SITES ?? []) {
    try {
      sites.push(await loadPart(name, 'site', `sites/${name}.mjs`));
    } catch (error) {
      if (!site) throw error;
      warnings.push(`the site ${name} didn't load, so its flags are the ones the last build saw. ${error.message.split('\n')[0]}`);
      kept.push(...previous.flags.filter((entry) => entry.module === name).map(({ sets, answers, ...entry }) => entry));
    }
  }
  writeFlags(flagsDocument([shared, ...sites], null, false, kept));
  const campaign = await loadPart('campaign', 'campaign', 'campaign.mjs');
  const parts = [shared, ...sites, campaign];
  const fullPayload = index.payloadOf(campaign.exports, sites.map((part) => part.exports));
  // The flag lists come from the whole adventure, whichever document is being written.
  const flags = flagsDocument(parts, JSON.parse(JSON.stringify(fullPayload)), true, kept);
  writeFlags(flags);
  const declared = [...parts.flatMap((part) => part.flags), ...kept];
  if (site === 'campaign') {
    const stub = { name: 'stub', kind: 'site', file: '(stand-in dungeon)', exports: index.stubSite(), flags: [], hidden: [], instructions: [], allow: [] };
    return {
      name: 'campaign',
      document: envelope(index.payloadOf(campaign.exports, [stub.exports])),
      parts: [shared, campaign, stub],
      declared,
      inDocument: ['campaign'],
      flags,
      warnings,
      lintOff: index.LINT_OFF ?? [],
      bases: await bases(),
      records: await records(),
    };
  }
  return {
    name: workspace().slug,
    document: envelope(fullPayload),
    parts,
    declared,
    inDocument: parts.map((part) => part.name),
    flags,
    warnings,
    lintOff: index.LINT_OFF ?? [],
    bases: await bases(),
      records: await records(),
  };
}

export { ContractError, FLAGS_JSON, FLAGS_MD };
