#!/usr/bin/env node
// Run the engine behaviour probes.
//
//   node tools/probe.mjs                     run every probe
//   node tools/probe.mjs keyed-reopens clock run the named probes
//   node tools/probe.mjs --list              list the probes and what each claims
//   node tools/probe.mjs --help              print the options
//   node tools/probe.mjs --url http://127.0.0.1:8651
//
// Each probe plays a tiny invented adventure against the bxapi server and says whether one
// behaviour that the engine-behaviour reference describes still holds. `holds` means the reference
// is still right. `changed` means the engine behaves differently now: read what the probe saw, and
// trust it over the reference. The exit code is 0 either way. It is 1 only when a probe could not
// run, or the server could not be reached.
//
// The URL comes from --url, then $BXAPI_URL, then "bxapi_url" in workspace.json, then
// http://127.0.0.1:8651. The probes make their own
// games and adventures on the server and delete them when they finish.
import { readFileSync, readdirSync } from 'node:fs';
import { Server } from './probes/_harness.mjs';

const USAGE = `Usage: node tools/probe.mjs [name ...] [--url <bxapi url>] [--list] [--jobs <n>]

Runs the engine behaviour probes in tools/probes/ against a bxapi server and prints, for each,
"holds" or "changed" with the engine version.

  name ...   run only the named probes (default: all of them)
  --list     print each probe's name, section, upstream issue, and claim, and run nothing
  --url      the server (default: $BXAPI_URL, then "bxapi_url" in workspace.json, then http://127.0.0.1:8651)
  --jobs     how many probes run at once (default: 4)
  --help     print this

The exit code is 0 when every probe ran, whether or not a behaviour changed. It is 1 when a probe
could not run or the server could not be reached. Each entry of the engine-behaviour reference in
the adventure-format skill names the probe that tests it.`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE);
  process.exit(0);
}
// An option's value, given as `--name value` or `--name=value`.
const option = (name) => {
  const joined = args.findIndex((arg) => arg.startsWith(`${name}=`));
  if (joined >= 0) return args.splice(joined, 1)[0].slice(name.length + 1);
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  const [, value] = args.splice(index, 2);
  if (value === undefined || value.startsWith('--')) {
    console.error(`error: ${name} needs a value. Run with --help for the options.`);
    process.exit(1);
  }
  return value;
};
// The server's address: --url, then $BXAPI_URL, then "bxapi_url" in workspace.json, then the
// default, with a warning, because the default port can belong to someone else's server.
function recordedUrl() {
  try {
    return JSON.parse(readFileSync(new URL('../workspace.json', import.meta.url), 'utf8')).bxapi_url ?? null;
  } catch {
    return null;
  }
}
let url = option('--url') ?? process.env.BXAPI_URL ?? recordedUrl();
if (!url) {
  url = 'http://127.0.0.1:8651';
  console.error(`warning: no --url, no $BXAPI_URL, and no "bxapi_url" in workspace.json, so the probes use the default ${url}. If that is not this run's server, stop, and add "bxapi_url" to workspace.json.`);
}
const jobsText = option('--jobs') ?? '4';
const jobs = Number(jobsText);
if (!Number.isInteger(jobs) || jobs < 1) {
  console.error(`error: --jobs takes a whole number of 1 or more, and "${jobsText}" is not one.`);
  process.exit(1);
}
const listOnly = args.includes('--list');
const unknownOptions = args.filter((arg) => arg.startsWith('--') && arg !== '--list');
if (unknownOptions.length) {
  console.error(`error: unknown option ${unknownOptions.join(', ')}. Run with --help for the options.`);
  process.exit(1);
}
const wanted = args.filter((arg) => !arg.startsWith('--'));

const directory = new URL('./probes/', import.meta.url);
const files = readdirSync(directory).filter((file) => file.endsWith('.mjs') && !file.startsWith('_')).sort();
const probes = [];
for (const file of files) probes.push((await import(new URL(file, directory))).default);

const unknown = wanted.filter((name) => !probes.some((probe) => probe.name === name));
if (unknown.length) {
  console.error(`No probe is called ${unknown.join(' or ')}. Run with --list to see the names.`);
  process.exit(1);
}
const chosen = wanted.length ? probes.filter((probe) => wanted.includes(probe.name)) : probes;

if (listOnly) {
  for (const probe of chosen) {
    console.log(`${probe.name}  [${probe.section}]${probe.issue ? `  ${probe.issue}` : ''}\n    ${probe.claim}`);
  }
  process.exit(0);
}

const server = new Server(url);
let meta;
try {
  meta = await server.connect();
  await server.partyDocument();
} catch (error) {
  console.error(`The probes can't reach a usable bxapi at ${url}: ${error.message}`);
  process.exit(1);
}
const version = `osrlib ${meta.engine_version}, bxapi ${meta.api_version}`;
console.log(`Engine behaviour probes against ${url} (${version})\n`);

const started = Date.now();
const results = new Array(chosen.length);
let next = 0;
async function worker() {
  while (next < chosen.length) {
    const index = next;
    next += 1;
    const probe = chosen[index];
    const bench = server.bench();
    try {
      const { holds, saw } = await probe.run(bench);
      results[index] = { probe, status: holds ? 'holds' : 'changed', saw };
    } catch (error) {
      results[index] = { probe, status: 'no result', saw: error.message };
    } finally {
      await bench.cleanUp();
    }
  }
}
await Promise.all(Array.from({ length: Math.max(1, Math.min(jobs, chosen.length)) }, worker));

const width = Math.max(...chosen.map((probe) => probe.name.length));
for (const { probe, status, saw } of results) {
  console.log(`${status.padEnd(9)}  ${probe.name.padEnd(width)}  ${meta.engine_version}  ${probe.claim}`);
  if (status !== 'holds') {
    console.log(`${' '.repeat(11)}${status === 'changed' ? 'The probe saw' : 'It could not run'}: ${saw}`);
    if (probe.issue) console.log(`${' '.repeat(11)}Upstream issue: ${probe.issue}`);
  }
}

const tally = (status) => results.filter((result) => result.status === status).length;
const seconds = ((Date.now() - started) / 1000).toFixed(0);
console.log(
  `\n${tally('holds')} hold, ${tally('changed')} changed, ${tally('no result')} could not run, in ${seconds} seconds on ${version}.`,
);
if (tally('changed')) {
  console.log('For each changed behaviour, read its entry in adventure-format/references/engine-behaviour.md and plan from what the probe saw.');
}
process.exitCode = tally('no result') ? 1 : 0;
