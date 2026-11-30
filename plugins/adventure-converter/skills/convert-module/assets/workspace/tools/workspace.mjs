// What every tool shares: where the workspace is, how options are read, and how a tool talks to
// the bxapi server. Nothing here needs a package from npm.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// The workspace root is the directory that holds tools/.
export const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
export const at = (...parts) => join(ROOT, ...parts);
export const shown = (path) => relative(process.cwd(), path) || '.';

export const DEFAULT_URL = 'http://127.0.0.1:8651';

// Print an error that says what to do, and stop.
export function fail(message, code = 1) {
  console.error(`error: ${message}`);
  process.exit(code);
}

// Read the command line. `spec` maps each option to 'flag' (no value) or 'value'. An option the
// tool doesn't know is an error, so a mistyped option never passes silently.
export function cli(usage, spec = {}) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(usage.trim());
    process.exit(0);
  }
  const options = {};
  const args = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      args.push(arg);
      continue;
    }
    const [name, inline] = arg.slice(2).split(/=(.*)/s);
    if (!(name in spec)) fail(`unknown option --${name}. The options are: ${Object.keys(spec).map((o) => `--${o}`).join(', ') || 'none'}. Run with --help for what each does.`);
    if (spec[name] === 'flag') {
      options[name] = true;
    } else {
      const value = inline ?? argv[(i += 1)];
      if (value === undefined) fail(`--${name} needs a value. Run with --help for the usage.`);
      options[name] = value;
    }
  }
  return { options, args };
}

// The adventure's slug and name. init-workspace.mjs writes them to workspace.json.
export function workspace() {
  const file = at('workspace.json');
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  const sources = existsSync(at('src')) ? readdirSync(at('src'), { withFileTypes: true }).filter((e) => e.isDirectory()) : [];
  if (sources.length === 1) return { slug: sources[0].name, name: sources[0].name, pdf: null };
  fail(
    `${shown(file)} is missing, and src/ doesn't hold exactly one adventure. Run the tools from a workspace that init-workspace.mjs made, or write workspace.json as {"slug": "<slug>", "name": "<name>"}.`,
  );
}

export const sourceDir = () => at('src', workspace().slug);

// True when workspace.json says nobody runs the adventure as referee ("referee": "none", written by
// init-workspace.mjs --no-referee). The lint, the checker, and the flag lists read it.
export function noReferee() {
  const file = at('workspace.json');
  return existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).referee === 'none';
}

export function readJson(path, hint) {
  if (!existsSync(path)) fail(`${shown(path)} doesn't exist. ${hint}`);
  return JSON.parse(readFileSync(path, 'utf8'));
}

export const shortHash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);

// The server's address: --url, then $BXAPI_URL, then `bxapi_url` in workspace.json, then the
// default. The default port can belong to someone else's server on a shared machine, so a tool
// that falls back to it says so.
let warnedDefault = false;
export function serverUrl(options = {}) {
  if (options.url) return options.url;
  if (process.env.BXAPI_URL) return process.env.BXAPI_URL;
  const file = at('workspace.json');
  const recorded = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).bxapi_url : null;
  if (recorded) return recorded;
  if (!warnedDefault) {
    warnedDefault = true;
    console.error(
      `warning: no --url, no $BXAPI_URL, and no "bxapi_url" in workspace.json, so this uses the default ${DEFAULT_URL}. If that is not this run's server, stop, and record the right one: add "bxapi_url": "http://127.0.0.1:<port>" to workspace.json.`,
    );
  }
  return DEFAULT_URL;
}

// A small client for the bxapi server. A request that can't connect stops the tool with a message
// that says how to get a server.
export function server(baseUrl) {
  async function request(method, path, body) {
    let response;
    try {
      response = await fetch(new URL(path, baseUrl), {
        method,
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      fail(
        `no bxapi server answers at ${baseUrl} (${error.cause?.code ?? error.message}). Start one with tools/start-bxapi.sh <port>, then pass --url http://127.0.0.1:<port> or set BXAPI_URL.`,
      );
    }
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { detail: text.slice(0, 300) };
    }
    return { status: response.status, body: json };
  }
  async function must(method, path, body, expected = 200) {
    const { status, body: json } = await request(method, path, body);
    if (status !== expected) {
      throw new Error(`${method} ${path} returned ${status}: ${json?.detail ?? JSON.stringify(json)}`);
    }
    return json;
  }
  // Every item of a paged list.
  async function list(path) {
    const items = [];
    for (let offset = 0; ; ) {
      const page = await must('GET', `${path}${path.includes('?') ? '&' : '?'}limit=200&offset=${offset}`);
      items.push(...page.items);
      offset += page.items.length;
      if (offset >= page.total || page.items.length === 0) break;
    }
    return items;
  }
  return { baseUrl, request, must, list, get: (path) => must('GET', path), meta: () => must('GET', '/v1/meta') };
}
