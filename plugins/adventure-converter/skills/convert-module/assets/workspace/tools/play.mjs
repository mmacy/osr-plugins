#!/usr/bin/env node
// Play the adventure from a terminal, as a player at a table sees it.
//
//   node tools/play.mjs <slot> <verb> [arguments]
//   node tools/play.mjs --self-test
//
// Run it with no arguments for the verbs. The reference is tools/play/README.md.
import { main } from './play/cli.mjs';

await main(process.argv.slice(2));
