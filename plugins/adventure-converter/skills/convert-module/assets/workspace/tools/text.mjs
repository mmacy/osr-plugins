// Every string of an adventure document, sorted by who reads it. dump-text.mjs prints the list, and
// the build's lint reads it, so the two always agree on which text is the players'.
//
// The split follows the format's own meaning of each field: what the game puts in the player view
// or on an event players receive. One app can show less than that. The reference "who reads what"
// in the adventure-format skill says what one app does with each field.

// Generic paths under the payload. An array index is written [] and an object key is written {}.
const LEVEL = '.dungeons[].levels[]';
const FEATURES = [`${LEVEL}.areas[].features[]`, `${LEVEL}.features[]`];
const GATES = [
  `${LEVEL}.edges{}.door.requires.narrative`,
  `${LEVEL}.transitions[].requires.narrative`,
  `${LEVEL}.areas[].trap.effect.transition.requires.narrative`,
];
const NARRATIVE_FIELDS = ['refusal', 'success', 'fired', 'offer', 'progress', 'completion', 'journal', 'guidance', 'speaker'];

const PLAYERS = new Map([
  ['.name', 'adventure name'],
  ['.description', 'adventure description'],
  ['.hooks[]', 'hook'],
  ['.town.name', 'town name'],
  ['.town.description', 'town description'],
  ['.town.services[]', 'town service'],
  ['.dungeons[].name', 'name'],
  [`${LEVEL}.areas[].name`, 'name'],
  [`${LEVEL}.areas[].description`, 'description'],
  ...FEATURES.flatMap((f) => [
    [`${f}.description`, 'description'],
    [`${f}.valuables[].name`, 'valuable name'],
    [`${f}.valuables[].phrase`, 'valuable phrase'],
  ]),
  ...GATES.flatMap((g) => [
    [`${g}.refusal`, 'gate refusal'],
    [`${g}.success`, 'gate success'],
  ]),
  ['.monsters[].display_name', 'display name'],
  ['.monsters[].display_name_plural', 'display name, plural'],
  ['.items[].name', 'name'],
  ['.items[].display_name', 'display name'],
  ['.items[].display_name_plural', 'display name, plural'],
  ['.triggers[].narrative.journal', 'journal'],
  ['.quests[].name', 'name'],
  ['.quests[].narrative.offer', 'offer'],
  ['.quests[].narrative.speaker', 'speaker'],
  ['.quests[].narrative.completion', 'completion'],
  ['.quests[].objectives[].name', 'name'],
  ['.quests[].objectives[].narrative.offer', 'offer'],
  ['.quests[].objectives[].narrative.progress', 'progress'],
]);

const REFEREE = new Map([
  [`${LEVEL}.guidance`, 'guidance'],
  [`${LEVEL}.wandering.table.label`, 'wandering table label'],
  [`${LEVEL}.wandering.table.rows[].name`, 'wandering row'],
  ...FEATURES.flatMap((f) => [
    [`${f}.referee_notes`, 'referee notes'],
    [`${f}.trap.effect.manual`, 'trap, manual effect'],
  ]),
  [`${LEVEL}.areas[].trap.effect.manual`, 'room trap, manual effect'],
  ['.monsters[].name', 'name'],
  ['.monsters[].intro', 'intro'],
  ['.triggers[].narrative.fired', 'fired'],
]);

// Narrative parts that the game puts on no event. Text written there is lost.
const NOWHERE = new Map();
const used = new Set([...PLAYERS.keys(), ...REFEREE.keys()]);
for (const base of ['.triggers[].narrative', '.quests[].narrative', '.quests[].objectives[].narrative', ...GATES]) {
  for (const field of NARRATIVE_FIELDS) {
    if (!used.has(`${base}.${field}`)) NOWHERE.set(`${base}.${field}`, field);
  }
}

// Strings that are data, not prose for anyone to classify: the statistics of a bundled monster, an
// item's fields, a bundled spell.
const IGNORED = [/^\.monsters\[\]\./, /^\.items\[\]\./, /^\.spells\[\]/, /\.wandering\.table\.overrides_applied/];

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

// An area name as bxvtt 0.7.0 and 0.9.0 print it inside a sentence, after a word such as "enters". It
// follows placeInSentence in bxvtt's packages/shared/src/text/format.ts. The head of a name is its
// words before a linking word such as "of". Three kinds of name:
//   its own article   a leading "The" reads "the": "The Longwalk" gives "the Longwalk"
//   a proper name     a head of two or more words whose last word has a capital takes no article:
//                     "Tanner Bridge" stays as it is
//   a common noun     anything else takes "the", and its first word reads in lower case unless
//                     another word of the head has a capital: "Guardroom" gives "the guardroom",
//                     "Chapel of Saint Orrin" gives "the chapel of Saint Orrin"
const PLACE_LINKS = new Set(['of', 'on', 'in', 'at', 'under', 'by', 'beyond', 'below', 'above', 'to']);
export function placeInSentence(name) {
  const trimmed = name.trim();
  if (/^the\s/i.test(trimmed)) return trimmed.replace(/^the\s+/i, 'the ');
  const words = trimmed.split(/\s+/);
  const link = words.findIndex((word, index) => index > 0 && PLACE_LINKS.has(word.toLowerCase()));
  const head = link < 0 ? words : words.slice(0, link);
  const capital = (word) => /^\p{Lu}/u.test(word);
  if (head.length >= 2 && capital(head.at(-1) ?? '')) return trimmed;
  return `the ${head.slice(1).some(capital) ? trimmed : lowerFirst(trimmed)}`;
}

// The sentence one app's feed puts an area name in. A name has to read well there.
export const feedSentence = (areaName) => `The party enters ${placeInSentence(areaName)}.`;

function labelOf(ctx, field) {
  if (ctx.trigger) return `trigger ${ctx.trigger} ${field}`;
  if (ctx.quest) return `quest ${ctx.quest}${ctx.objective ? ` objective ${ctx.objective}` : ''} ${field}`;
  if (ctx.monster) return `monster ${ctx.monster} ${field}`;
  if (ctx.item) return `item ${ctx.item} ${field}`;
  if (ctx.dungeon) {
    let where = ctx.dungeon;
    if (ctx.level !== undefined) where += `/${ctx.level}`;
    if (ctx.area) where += `/${ctx.area}`;
    if (ctx.feature) where += `${ctx.area ? '' : '/level'} feature ${ctx.feature}`;
    if (ctx.edge) where += ` door ${ctx.edge}`;
    if (ctx.transition) where += ` transition (${ctx.transition})`;
    if (ctx.row) where += ` roll ${ctx.row}`;
    return `${where} ${field}`;
  }
  if (ctx.index !== undefined) return `${field} ${ctx.index + 1}`;
  return field;
}

// What to remember on the way down, by the generic path of the container just entered.
const CONTEXT = new Map([
  ['.dungeons[]', (v) => ({ dungeon: v.id })],
  [LEVEL, (v) => ({ level: v.number })],
  [`${LEVEL}.areas[]`, (v) => ({ area: v.id })],
  [`${LEVEL}.areas[].features[]`, (v) => ({ feature: v.id })],
  [`${LEVEL}.features[]`, (v) => ({ feature: v.id })],
  [`${LEVEL}.transitions[]`, (v) => ({ transition: v.position?.join(',') })],
  [`${LEVEL}.wandering.table.rows[]`, (v) => ({ row: v.roll })],
  ['.triggers[]', (v) => ({ trigger: v.id })],
  ['.quests[]', (v) => ({ quest: v.id })],
  ['.quests[].objectives[]', (v) => ({ objective: v.id })],
  ['.monsters[]', (v) => ({ monster: v.id })],
  ['.items[]', (v) => ({ item: v.id })],
]);

// Every string of a payload: { who, label, field, text, path, ctx }. `who` is 'players',
// 'referee', 'nowhere' (a narrative part no event carries), or 'unclassified' (prose under a path
// this file doesn't know, which means the format has grown and this file needs a new line).
export function strings(payload) {
  const out = [];
  function walk(value, path, ctx) {
    if (typeof value === 'string') {
      if (!value.trim()) return;
      if (PLAYERS.has(path)) out.push({ who: 'players', field: PLAYERS.get(path), label: labelOf(ctx, PLAYERS.get(path)), text: value, path, ctx });
      else if (REFEREE.has(path)) out.push({ who: 'referee', field: REFEREE.get(path), label: labelOf(ctx, REFEREE.get(path)), text: value, path, ctx });
      else if (NOWHERE.has(path)) out.push({ who: 'nowhere', field: NOWHERE.get(path), label: labelOf(ctx, NOWHERE.get(path)), text: value, path, ctx });
      else if (/\s/.test(value) && !IGNORED.some((pattern) => pattern.test(path))) {
        out.push({ who: 'unclassified', field: path, label: labelOf(ctx, path), text: value, path, ctx });
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        const next = `${path}[]`;
        const more = item && typeof item === 'object' && CONTEXT.has(next) ? CONTEXT.get(next)(item) : {};
        walk(item, next, { ...ctx, ...more, ...(typeof item === 'string' ? { index } : {}) });
      });
      return;
    }
    if (value && typeof value === 'object') {
      for (const [k, item] of Object.entries(value)) {
        if (path === `${LEVEL}.edges`) walk(item, `${path}{}`, { ...ctx, edge: k });
        else walk(item, `${path}.${k}`, ctx);
      }
    }
  }
  walk(payload, '', {});
  return out;
}
