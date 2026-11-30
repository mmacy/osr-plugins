#!/usr/bin/env node
// Gather the flags every module exports into .build/flags.json and .build/flags.md, with what sets
// and what answers each value in the adventure.
import { ContractError, FLAGS_JSON, FLAGS_MD, assemble } from './assemble.mjs';
import { strings } from './text.mjs';
import { cli, fail, shown } from './workspace.mjs';

const USAGE = `
Usage: node tools/flags.mjs

Loads shared.mjs, every site in SITES, and campaign.mjs, and writes:
  .build/flags.json   every flag value the modules export, with its module, who sets it, when, what
                      it does, whether the referee acts on it, whether it works once, and the
                      triggers, quests, and gates that set or answer it
  .build/flags.md     the same as tables, one for each module

It needs no server. The full build and \`build.mjs --site campaign\` do the same gathering before
they load campaign.mjs, which reads flags.json to write the referee's guide. Run this after a site
changes its flags when you want the lists without a build.

It also prints what the lint would: a value the adventure uses that no module exports, a value a
module exports that nothing uses, and a flag key in referee text that the adventure uses nowhere.
`;

const { args } = cli(USAGE, {});
if (args.length) fail(`flags.mjs takes no argument (got "${args[0]}").`);

let built;
try {
  built = await assemble();
} catch (error) {
  if (error instanceof ContractError) fail(`the flags can't be gathered until every module loads:\n${error.message}`);
  throw error;
}
const doc = built.flags;
const keys = new Set(doc.flags.map((entry) => entry.key));
console.log(`wrote ${shown(FLAGS_JSON)} and ${shown(FLAGS_MD)}: ${keys.size} flags, ${doc.flags.length} values, from ${doc.modules.length} modules.`);
for (const module of doc.modules) {
  const mine = doc.flags.filter((entry) => entry.module === module.name);
  console.log(`  ${module.name}: ${new Set(mine.map((e) => e.key)).size} flags, ${mine.filter((e) => e.acts).length} values the referee acts on`);
}

let problems = 0;
for (const u of doc.undeclared) {
  problems += 1;
  console.log(`  not declared: ${u.key} = ${u.value}, used in ${u.where}`);
}
for (const entry of doc.flags) {
  if (entry.sets.length + entry.answers.length === 0) {
    problems += 1;
    console.log(`  not used: ${entry.key} = ${entry.value}, declared in ${entry.module}`);
  }
}
// A key that referee text names and nothing uses is usually a renamed flag the text still cites.
const payload = JSON.parse(JSON.stringify(built.document.payload));
const prefixes = new Set([...keys].map((key) => key.split('.')[0]));
for (const entry of strings(payload).filter((s) => s.who === 'referee')) {
  for (const token of new Set(entry.text.match(/[a-z][a-z0-9_-]*\.[a-z][a-z0-9_-]*/g) ?? [])) {
    if (prefixes.has(token.split('.')[0]) && !keys.has(token)) {
      problems += 1;
      console.log(`  named in text, used nowhere: ${token} in [${entry.label}]`);
    }
  }
}
console.log(problems ? `${problems} thing${problems === 1 ? '' : 's'} to look at. The build's lint fails on the first two kinds.` : 'Every value is declared and used.');
