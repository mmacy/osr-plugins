#!/usr/bin/env node
// Create a workspace for one conversion from the template in ../assets/workspace/.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE = `
Usage: node init-workspace.mjs <workspace> --slug <adventure-slug> [--name "<Adventure name>"] [--pdf <path>] [--url <server>] [--no-referee]

Creates the directory <workspace> for one conversion: the toolkit in tools/, the starting sources in
src/<slug>/, the run's templates (RUN.md, BRIEF.md, DECISIONS.md, and the rest), and the empty
directories the tools write to. It refuses a directory that already holds a workspace.

  --slug <slug>   The adventure's file name: lower-case letters, digits, and hyphens. The adventure
                  is built to <workspace>/<slug>.json.
  --name <name>   The adventure's name as players read it. Default: the slug.
  --pdf <path>    The module's PDF, or an image of a one-page module (.png, .jpg, .webp, and so on).
                  It is recorded, not copied, and tools/intake.mjs reads it from the record.
  --url <server>  The bxapi server this run uses, such as http://127.0.0.1:8655, when you already
                  have one. It is recorded in workspace.json as bxapi_url, and every tool uses it
                  unless you pass --url or set BXAPI_URL. tools/start-bxapi.sh records the one it
                  starts.
  --no-referee    The owner will play with nobody as referee. Writes "referee": "none" to
                  workspace.json, which the template's campaign, the lint, and the checker read:
                  no flag set by a referee, no instruction to one, no referee's guide. Pass it only
                  after the owner has said so at intake. You can also add the field by hand.

The module is someone's property. Keep the workspace outside any git repository, or in a directory
the repository ignores. The script warns when it can see that neither holds.
`;

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h') || argv.length === 0) {
  console.log(USAGE.trim());
  process.exit(argv.length === 0 ? 1 : 0);
}
const options = {};
const positional = [];
for (let i = 0; i < argv.length; i += 1) {
  const arg = argv[i];
  if (!arg.startsWith('--')) {
    positional.push(arg);
    continue;
  }
  const name = arg.slice(2);
  if (name === 'no-referee') {
    options.noReferee = true;
    continue;
  }
  if (!['slug', 'name', 'pdf', 'url'].includes(name)) fail(`unknown option --${name}.\n\n${USAGE.trim()}`);
  const value = argv[(i += 1)];
  if (value === undefined) fail(`--${name} needs a value.`);
  options[name] = value;
}
if (positional.length !== 1) fail(`give one workspace directory.\n\n${USAGE.trim()}`);
if (!options.slug) fail('give the adventure\'s slug with --slug, such as --slug the-old-mill.');
if (!/^[a-z0-9][a-z0-9-]*$/.test(options.slug)) {
  fail(`the slug "${options.slug}" must have lower-case letters, digits, and hyphens only, such as the-old-mill.`);
}
const slug = options.slug;
const name = options.name ?? slug;
// The name goes into a JavaScript template literal in campaign.mjs.
if (/[`\\]|\$\{/.test(name)) fail('the name can\'t contain a backtick, a backslash, or "${". Give a plain name and edit campaign.mjs afterwards.');
const pdf = options.pdf ? resolve(options.pdf) : null;
if (pdf && !existsSync(pdf)) fail(`the module file ${pdf} doesn't exist. Check the path, or leave --pdf out and pass the path to tools/intake.mjs later.`);

if (options.url && !/^https?:\/\/\S+$/.test(options.url)) fail(`--url takes an address such as http://127.0.0.1:8655, and "${options.url}" is not one.`);

const template = fileURLToPath(new URL('../assets/workspace/', import.meta.url));
if (!existsSync(join(template, 'tools'))) fail(`the template ${template} is missing. This script must stay in the skill's scripts/ directory, beside assets/.`);
const target = resolve(positional[0]);

// Refuse to write over a workspace, or over anything the template would replace.
if (existsSync(target)) {
  if (!statSync(target).isDirectory()) fail(`${target} exists and is not a directory.`);
  if (existsSync(join(target, 'workspace.json'))) {
    fail(`${target} already holds a workspace (it has workspace.json). Choose another directory, or continue the run that is there: its RUN.md says where it stopped.`);
  }
  const clashes = readdirSync(template)
    .map((entry) => entry.replaceAll('__SLUG__', slug))
    .filter((entry) => existsSync(join(target, entry)));
  if (clashes.length) fail(`${target} already has ${clashes.join(', ')}. Choose an empty directory, so that nothing is overwritten.`);
}

// Today's date where the script runs, as YYYY-MM-DD.
const now = new Date();
const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const substitutions = [
  ['__SLUG__', slug],
  ['__NAME__', name],
  ['__PDF__', pdf ?? '(not recorded: pass the path to tools/intake.mjs)'],
  ['__DATE__', date],
];
// A function as the replacement, so that `$&`, `$$`, and the like in a name or a path are kept as written.
const substitute = (text) => substitutions.reduce((out, [token, value]) => out.replaceAll(token, () => value), text);
const TEXT = /\.(md|mjs|js|json|sh|txt|ya?ml|csv)$/i;

let files = 0;
function copy(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
    const source = join(from, entry.name);
    const destination = join(to, entry.name.replaceAll('__SLUG__', slug));
    if (entry.isDirectory()) {
      copy(source, destination);
    } else if (TEXT.test(entry.name)) {
      writeFileSync(destination, substitute(readFileSync(source, 'utf8')));
      files += 1;
    } else {
      writeFileSync(destination, readFileSync(source));
      files += 1;
    }
    if (entry.isFile() && entry.name.endsWith('.sh')) chmodSync(destination, 0o755);
  }
}
copy(template, target);

for (const directory of ['ref/pages', 'ref/crops', 'ref/catalogs', 'notes', 'reviews', 'postmortem', 'playtest/parties', 'playtest/briefs', 'scratch', '.build']) {
  mkdirSync(join(target, directory), { recursive: true });
}
// `bxapi_url` is the run's rules server. Every tool reads it when no --url is passed and
// $BXAPI_URL is not set. tools/start-bxapi.sh fills it in when it starts a server.
// `referee` is "none" when the owner plays with nobody as referee (--no-referee).
writeFileSync(
  join(target, 'workspace.json'),
  JSON.stringify({ slug, name, pdf, bxapi_url: options.url ?? null, ...(options.noReferee ? { referee: 'none' } : {}), created: date }, null, 2) + '\n',
);

console.log(`Created the workspace ${target}: ${files} files, for the adventure "${name}" (${slug}.json).`);

// Is the workspace inside a git repository that doesn't ignore it?
const git = (args) => spawnSync('git', ['-C', target, ...args], { encoding: 'utf8' });
const top = git(['rev-parse', '--show-toplevel']);
if (top.status === 0) {
  const ignored = git(['check-ignore', '-q', target]).status === 0;
  if (!ignored) {
    console.log(
      `\nWARNING: the workspace is inside the git repository ${top.stdout.trim()}, and the repository doesn't ignore it. The module's text, maps, and the adventure made from them must not be committed to a public repository. Before anything from the module is written here, move the workspace out of the repository, or add its path to the repository's .gitignore (or to .git/info/exclude) and check with \`git -C "${dirname(target)}" check-ignore -v "${target}"\`.`,
    );
  } else {
    console.log(`The workspace is inside the git repository ${top.stdout.trim()}, which ignores it.`);
  }
}

console.log(`
Next, from the workspace:
  cd "${target}"
  node tools/intake.mjs${pdf ? '' : ' <path to the PDF>'}      # the module as text and page images, in ref/
  ${options.url ? `# the tools use ${options.url}, recorded in workspace.json` : 'tools/start-bxapi.sh <port>          # starts a server and records it in workspace.json'}
  node tools/catalogs.mjs              # the rules catalogs, in ref/catalogs/
  node tools/build.mjs --site example --maps
tools/README.md describes every command.`);
