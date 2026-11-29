// The campaign layer: the adventure's name and description, the home base, the start of play, and
// the referee's guide. This file is a small stub that builds. The campaign builder replaces its
// content and adds rumours, patrons, events, and whatever else the module has outside its sites.
//
// The build writes .build/flags.json from the site modules before it loads this file, so the
// referee's guide below is made from the flags the sites export and is never written by hand.
import { FLAGS, SCENARIOS, exportFlags, flag, flagGuide, onFlag, readFlags, scenarioValue } from './shared.mjs';

const manifest = readFlags();
// Every part that declares flags, in the order the build read them: shared first, then the sites,
// then this file.
const PARTS = [...manifest.modules.map((part) => part.name).filter((name) => name !== 'campaign'), 'campaign'];

// The guide is a set of triggers on one flag, each with referee text and no consequence. A referee
// reads any of them without firing it, and setting a value copies the text into the referee's log.
const GUIDE = flag('campaign.guide', {
  start: {
    setBy: 'referee',
    meaning: 'The players read the opening, and the first patron offers work.',
    when: 'play begins',
    once: true,
  },
  ...Object.fromEntries(
    PARTS.map((name) => [
      name,
      { setBy: 'referee', meaning: `Your log shows the flags of the part named ${name}.`, when: 'you want that list in front of you' },
    ]),
  ),
});

// This file's own flags, for its `flags` export and for its own entry in the guide.
const OWN = exportFlags(GUIDE);

const HELP = 'Type each value exactly, as text. A flag the game keeps for itself needs nothing from you.';

function guideTrigger(name) {
  // The file's entries for this module come from the build before this one, so its own list is
  // made from its own declarations.
  const { lines, kept } = name === 'campaign' ? flagGuide(name, OWN) : flagGuide(name, manifest);
  const body = lines.length ? lines.join(' ') : 'This part has no flag for you to set.';
  const closing = kept.length ? ` The game keeps these for itself: ${kept.join(', ')}.` : '';
  return onFlag(`campaign_guide_${name.replace(/-/g, '_')}`, GUIDE, name, {
    fired: `When you set the flag ${GUIDE} to ${name}, this list of the flags of the part named ${name} is copied to your log. ${HELP} ${body}${closing}`,
  });
}

// The first scenario a patron offers, at the start of play. Replace this with the module's own way
// of bringing work to the party.
const firstSite = Object.keys(SCENARIOS).find((dungeonId) => manifest.flags.some((entry) => entry.key === FLAGS.scenario.key && entry.value === scenarioValue(dungeonId)));
const firstScenario = firstSite ? scenarioValue(firstSite) : null;

const triggers = [
  onFlag('campaign_start', GUIDE, 'start', {
    repeatable: false,
    consequences: firstScenario ? [FLAGS.scenario.set(firstScenario)] : [],
    fired: `When play begins, set the flag ${GUIDE} to start. The players read the opening in the journal, and the first patron offers work. To read the flags of a part, set the flag ${GUIDE} to that part's name: ${PARTS.join(', ')}.`,
    journal: 'Replace this line with the opening words the module gives the players.',
  }),
  ...PARTS.map(guideTrigger),
];

export default {
  name: `__NAME__`,
  description: 'Replace this with what the module tells the players about the adventure before play.',
  // A new game starts in town and fires no trigger, so the first hook is the only text that can
  // point the referee to the guide. The format treats hooks as public, so they hold no secret.
  hooks: [`Referee: to begin, set the flag ${GUIDE} to start.`],
  party: { min_level: 1, max_level: 3, min_size: null, max_size: null },
  town: {
    name: 'Wickstead',
    description: `Replace this with the module's home base. The town below is invented.`,
    // One line for each service. An app may match a line to a part of its town screen by the words
    // in it, so name the service plainly: a line for healing, one for gear, one for buyers of gems
    // and jewellery, and one for rest.
    services: [
      'The shrine: healing for a price',
      'The market: traders in gear and supplies',
      'The assay house: buyers of gems and jewellery',
      'The Lantern inn: beds and rest between adventures',
    ],
    // Leave this empty to charge the game's standard prices.
    healing_prices: {},
  },
  triggers,
  quests: [],
};

export const flags = OWN;
export const hidden = [];
export const instructions = [];
// The first hook has to name the flag, because nothing else can tell the referee how to begin.
// A guide value is a list the referee asks for, so it runs past the limit for a prompt read as the
// party walks in. Each list that is over the limit is accepted by name.
const longLists = triggers
  .filter((t) => t.id.startsWith('campaign_guide_') && t.narrative.fired.split(/\s+/).length > 60)
  .map((t) => ({ rule: 'text-length', id: `trigger ${t.id} fired`, reason: 'A guide value is a reference list the referee asks for, not a prompt.' }));
export const allow = [
  ...longLists,
  { rule: 'machinery', id: 'hook 1', reason: `The first hook is the referee's only pointer to the guide before a trigger fires.` },
  { rule: 'text-machinery', id: 'hook 1', reason: 'The same hook has to say "flag".' },
];
