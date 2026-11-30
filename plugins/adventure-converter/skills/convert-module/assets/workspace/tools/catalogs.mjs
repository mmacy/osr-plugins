#!/usr/bin/env node
// Save the server's rules catalogs, so that builders look up ids in files and the build can copy
// monster templates without a request for each.
import { mkdirSync, writeFileSync } from 'node:fs';
import { at, cli, fail, server, serverUrl, shown } from './workspace.mjs';

const USAGE = `
Usage: node tools/catalogs.mjs [--url <server>]

Writes, from the bxapi server:
  ref/catalogs/monsters.json      every built-in monster: id, name, and summary fields
  ref/catalogs/magic-items.json   every magic item
  ref/catalogs/equipment.json     every piece of equipment
  ref/catalogs/spells.json        every spell
  ref/catalogs/commands.json      every command, and whether it is a player's or a referee's
  ref/catalogs/tables.json        the rules tables: attack rows, monster saves, experience awards,
                                  treasure types, and the rest
  ref/catalogs/classes.json       every class with its level progression
  ref/catalogs/versions.json      the engine, API, and schema versions the catalogs came from
  ref/catalogs/adventure-schema.json   the JSON schema of an adventure, when the server publishes one
  tools/base-monsters.json        every monster's full template, which monsterCopy() copies
  tools/base-equipment.json       every equipment item's full template, which itemCopy() copies
  tools/base-spells.json          every spell's full template, which spellCopy() copies

Run it once at intake, and again whenever the server's engine version changes.

  --url <server>  The bxapi server. Default: $BXAPI_URL, then http://127.0.0.1:8651.
`;

const { options, args } = cli(USAGE, { url: 'value' });
if (args.length) fail(`catalogs.mjs takes no argument (got "${args[0]}").`);
const api = server(serverUrl(options));

const meta = await api.meta();
const versions = {
  url: api.baseUrl,
  engine_version: meta.engine_version,
  api_version: meta.api_version ?? null,
  schema_version: meta.schema_version,
  fetched: new Date().toISOString(),
};
const directory = at('ref', 'catalogs');
mkdirSync(directory, { recursive: true });
const write = (file, value, indent = 1) => writeFileSync(file, JSON.stringify(value, null, indent) + '\n');

const lists = [
  ['monsters', '/v1/rules/monsters'],
  ['magic-items', '/v1/rules/magic-items'],
  ['equipment', '/v1/rules/equipment'],
  ['spells', '/v1/rules/spells'],
  ['commands', '/v1/rules/commands'],
];
const counts = {};
let monsterIds = [];
for (const [name, path] of lists) {
  let items;
  try {
    items = await api.list(path);
  } catch (error) {
    fail(`the server didn't return its ${name} catalog: ${error.message}`);
  }
  write(`${directory}/${name}.json`, { engine_version: meta.engine_version, api_version: versions.api_version, items });
  counts[name] = items.length;
  if (name === 'monsters') monsterIds = items.map((item) => item.id);
}

// Full templates, a few at a time.
const templates = {};
const queue = [...monsterIds];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const id = queue.shift();
      templates[id] = await api.get(`/v1/rules/monsters/${encodeURIComponent(id)}`);
    }
  }),
);
const ordered = Object.fromEntries(monsterIds.map((id) => [id, templates[id]]));
write(at('tools', 'base-monsters.json'), { engine_version: meta.engine_version, api_version: versions.api_version, templates: ordered });

// The rules tables and the class progressions, which the helpers derive a restated monster's attack
// row, saves, and experience from, so that no such number is typed into the toolkit.
const tables = {};
for (const name of await api.list('/v1/rules/tables')) tables[name] = await api.get(`/v1/rules/tables/${encodeURIComponent(name)}`);
write(`${directory}/tables.json`, { engine_version: meta.engine_version, api_version: versions.api_version, tables });
const classes = {};
for (const summary of await api.list('/v1/rules/classes')) classes[summary.id] = await api.get(`/v1/rules/classes/${encodeURIComponent(summary.id)}`);
write(`${directory}/classes.json`, { engine_version: meta.engine_version, api_version: versions.api_version, classes });

// Full templates of the equipment and the spells, which itemCopy() and spellCopy() copy.
async function fullTemplates(path) {
  const out = {};
  const ids = (await api.list(path)).map((item) => item.id);
  const pending = [...ids];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (pending.length) {
        const id = pending.shift();
        out[id] = await api.get(`${path}/${encodeURIComponent(id)}`);
      }
    }),
  );
  return Object.fromEntries(ids.map((id) => [id, out[id]]));
}
write(at('tools', 'base-equipment.json'), { engine_version: meta.engine_version, templates: await fullTemplates('/v1/rules/equipment') });
write(at('tools', 'base-spells.json'), { engine_version: meta.engine_version, templates: await fullTemplates('/v1/rules/spells') });

// The adventure's schema, cut out of the server's OpenAPI description with everything it refers to.
let schemaNote = 'The server publishes no schema for an adventure.';
const { status, body: openapi } = await api.request('GET', '/openapi.json');
const all = openapi?.components?.schemas;
if (status === 200 && all?.Adventure) {
  const wanted = new Set();
  const collect = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.$ref === 'string') {
      const name = node.$ref.split('/').pop();
      if (!wanted.has(name) && all[name]) {
        wanted.add(name);
        collect(all[name]);
      }
    }
    for (const child of Object.values(node)) collect(child);
  };
  collect(all.Adventure);
  const rewrite = (node) => JSON.parse(JSON.stringify(node).replaceAll('#/components/schemas/', '#/$defs/'));
  write(
    `${directory}/adventure-schema.json`,
    {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      title: `Adventure payload, osrlib ${meta.engine_version} (bxapi ${versions.api_version})`,
      description: 'The payload of an adventure document. The document wraps it as { kind: "adventure", schema_version, engine_version, payload }.',
      ...rewrite(all.Adventure),
      $defs: Object.fromEntries([...wanted].sort().map((name) => [name, rewrite(all[name])])),
    },
    2,
  );
  versions.adventure_schema = 'ref/catalogs/adventure-schema.json';
  schemaNote = `The adventure's schema, with ${wanted.size} definitions, is in ${shown(`${directory}/adventure-schema.json`)}.`;
}
write(`${directory}/versions.json`, versions, 2);

console.log(`Catalogs from ${api.baseUrl}: engine ${meta.engine_version}, API ${versions.api_version ?? 'unknown'}, schema ${meta.schema_version}.`);
console.log(`  ${shown(directory)}: ${Object.entries(counts).map(([name, n]) => `${n} ${name}`).join(', ')}`);
console.log(`  ${shown(directory)}/tables.json: the rules tables ${Object.keys(tables).join(', ')}. classes.json: ${Object.keys(classes).length} classes with their progressions`);
console.log(`  ${shown(at('tools', 'base-monsters.json'))}: ${monsterIds.length} full monster templates. base-equipment.json and base-spells.json: the same for items and spells`);
console.log(`  ${schemaNote}`);
