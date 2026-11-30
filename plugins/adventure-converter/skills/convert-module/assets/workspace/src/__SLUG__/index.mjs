// How the adventure is put together from its site modules and the campaign module. The build
// (tools/build.mjs) loads the modules, checks each against the contract in tools/README.md, and
// calls payloadOf. Edit this file to add a site or to change the order of the parts.
import { LevelBuilder, NO_WANDERING, allBundledItems, allBundledMonsters, allBundledSpells } from './shared.mjs';

// The site modules, by file name without .mjs, in the order their dungeons appear in the adventure.
// A site's name has lower-case letters, digits, and hyphens only. Take 'example' out of this list
// when the first real site builds, and leave everything else of the example where it is:
// sites/example.mjs stays as the model builders copy, and `node tools/build.mjs --site example`
// goes on building it alone.
export const SITES = ['example'];

// Rules of the build's lint to switch off for the whole run. Each entry is { rule, reason }. Prefer
// an `allow` entry in one site for one finding: a rule switched off here checks nothing anywhere.
export const LINT_OFF = [];

// The adventure's payload from the campaign module's export and the sites' exports.
export function payloadOf(campaign, sites) {
  const merged = (field) => sites.flatMap((site) => site[field] ?? []);
  return {
    name: campaign.name,
    description: campaign.description ?? '',
    hooks: [...(campaign.hooks ?? []), ...merged('hooks')],
    party: campaign.party ?? null,
    town: {
      ...campaign.town,
      travel_turns: Object.assign({}, ...sites.map((site) => site.travel_turns ?? {})),
    },
    dungeons: merged('dungeons'),
    monsters: allBundledMonsters(),
    items: allBundledItems(),
    spells: allBundledSpells(),
    // The campaign's triggers come first, so the referee's guide heads the list of triggers.
    triggers: [...(campaign.triggers ?? []), ...merged('triggers')],
    quests: [...merged('quests'), ...(campaign.quests ?? [])],
  };
}

// A stand-in campaign, so one site can be built, validated, and played before the others exist.
export function stubCampaign(siteName) {
  return {
    name: `Site test: ${siteName}`,
    description: 'One site of the adventure, built alone for testing.',
    party: { min_level: 1, max_level: 3, min_size: null, max_size: null },
    town: { name: 'Test town', description: '', services: [], healing_prices: {} },
  };
}

// A one-room dungeon, so campaign.mjs can be built and tested before any site exists.
export function stubSite() {
  const level = new LevelBuilder({ dungeonId: 'stub', number: 1, mask: 'SS' });
  level.area('S', { id: 'stub_room', name: 'Stub room', description: 'An empty room stands in for the sites.' });
  return {
    dungeons: [{ id: 'stub', name: 'Stub dungeon', levels: [level.build({ entrance: [0, 0], wandering: NO_WANDERING })] }],
    travel_turns: { stub: 1 },
    triggers: [],
    quests: [],
    hooks: [],
  };
}
