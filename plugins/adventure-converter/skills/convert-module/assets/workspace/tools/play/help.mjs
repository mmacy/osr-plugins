// `help`: the commands the server accepts now, with the fields each needs, from the server's own schemas.
import { spellLines } from './scene.mjs';

const sentence = (text, max = 160) => {
  const flat = String(text ?? '').replace(/\s+/g, ' ').trim();
  const end = flat.search(/[.!?](\s|$)/);
  const first = end >= 0 ? flat.slice(0, end + 1) : flat;
  return first.length > max ? first.slice(0, max - 1) + '…' : first;
};

function resolve(prop, defs) {
  if (prop?.$ref) return { ...(defs[prop.$ref.split('/').pop()] ?? {}), $name: prop.$ref.split('/').pop(), ...(prop.description ? { description: prop.description } : {}) };
  return prop ?? {};
}

/** A short type description for one schema property. */
export function typeText(prop, defs = {}) {
  const p = resolve(prop, defs);
  if (p.const !== undefined) return JSON.stringify(p.const);
  if (p.enum) return p.enum.join(' | ');
  if (p.anyOf) {
    const options = p.anyOf.filter((o) => o.type !== 'null');
    const nullable = p.anyOf.length !== options.length;
    return options.map((o) => typeText(o, defs)).join(' or ') + (nullable ? ' (may be null)' : '');
  }
  if (p.type === 'array') return `list of ${p.items ? typeText(p.items, defs) : 'values'}`;
  if (p.$name && p.type === 'object') return `object ${p.$name}`;
  if (p.type === 'object' && p.additionalProperties) return `object of ${typeText(p.additionalProperties, defs)}`;
  return p.$name ?? p.type ?? 'value';
}

const HIDDEN = new Set(['command_type', 'source']);

function fieldRows(schema) {
  const required = new Set(schema.required ?? []);
  return Object.entries(schema.properties ?? {})
    .filter(([name]) => !HIDDEN.has(name))
    .map(([name, prop]) => ({ name, required: required.has(name), type: typeText(prop, schema.$defs ?? {}), description: resolve(prop, schema.$defs ?? {}).description ?? '', prop }));
}

/** An example body, from the required fields. */
export function exampleBody(type, schema) {
  const body = { command_type: type };
  for (const row of fieldRows(schema).filter((r) => r.required)) {
    const p = resolve(row.prop, schema.$defs ?? {});
    const first = p.anyOf?.find((o) => o.type !== 'null');
    const q = first ? resolve(first, schema.$defs ?? {}) : p;
    body[row.name] = q.enum ? q.enum[0] : q.type === 'integer' ? 1 : q.type === 'array' ? [] : q.type === 'boolean' ? true : q.type === 'object' ? {} : `<${row.name}>`;
  }
  return JSON.stringify(body);
}

/**
 * When the game would refuse an evade now, say so and why, from the encounter's own `evade_rejections`. A listed command
 * can still be refused, and during a chase the party is already fleeing.
 */
export function evadeNote(view, say) {
  const rejections = view.encounter?.evade_rejections ?? {};
  const entries = Object.entries(rejections);
  if (!entries.length) return '';
  const refused = entries.filter(([, list]) => list.length);
  if (!refused.length) return '';
  if (refused.length === entries.length) return `  [refused now: ${say(refused[0][1])}${refused[0][1].length ? '' : ''}]`;
  return `  [refused now for drop ${refused.map(([k]) => k).join(', ')}: ${say(refused[0][1])}]`;
}

/**
 * When the game would refuse a turning by everyone now, say so and why, from the encounter's own `turn_undead_rejections`
 * (the same view field `evade_rejections` is for evade). While a pursuit runs the session refuses it for every member. When
 * only some members can turn, the line names them, so a refusal for the rest is not a surprise.
 */
export function turnNote(view, say) {
  const entries = Object.entries(view.encounter?.turn_undead_rejections ?? {});
  const refused = entries.filter(([, list]) => list.length);
  if (!refused.length) return '';
  const names = new Map((view.party ?? []).map((m) => [m.id, m.name]));
  if (refused.length === entries.length) {
    const reasons = [...new Set(refused.map(([, list]) => say(list)))];
    return `  [refused now: ${reasons.join('; ')}]`;
  }
  const can = entries.filter(([, list]) => !list.length).map(([id]) => names.get(id) ?? id);
  return `  [can turn now: ${can.join(', ')}; refused for the rest: ${say(refused[0][1])}]`;
}

/** The names nearest to a mistyped one: names that contain it or that it contains first, then the closest by edit distance. */
export function nearestNames(name, names, count = 4) {
  const t = String(name).toLowerCase();
  const distance = (a, b) => {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
      let prev = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j += 1) {
        const keep = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = keep;
      }
    }
    return row[b.length];
  };
  return [...names]
    .map((n) => ({ n, score: n.includes(t) || t.includes(n) ? -1 : distance(t, n) }))
    .sort((a, b) => a.score - b.score || a.n.localeCompare(b.n))
    .slice(0, count)
    .map((x) => x.n);
}

export function createHelp(client) {
  const cache = new Map();
  const detail = async (type) => {
    if (!cache.has(type)) cache.set(type, await client.get(`/v1/rules/commands/${type}`));
    return cache.get(type);
  };

  return {
    detail,

    /** Commands legal now, with their fields. */
    async legal(sessionId, view, say = (list) => list.map((r) => r.code).join(', ')) {
      const legal = await client.get(`/v1/sessions/${sessionId}/commands`);
      const out = [];
      out.push(`The party is ${view.mode}. Commands legal now (send one with: do '<json>'). A * marks a required field.`);
      const play = legal.commands.filter((c) => c.kind === 'play');
      for (const c of play) {
        const d = await detail(c.command_type);
        const rows = fieldRows(d.json_schema);
        let line = `  ${c.command_type}: ${rows.length ? rows.map((r) => `${r.name}${r.required ? '*' : ''} (${r.type.length > 70 ? r.type.slice(0, 67) + '...' : r.type})`).join(', ') : 'no fields'}`;
        if (c.command_type === 'evade') line += evadeNote(view, say);
        if (c.command_type === 'turn_undead') line += turnNote(view, say);
        out.push(line);
      }
      const referee = legal.commands.filter((c) => c.kind !== 'play').map((c) => c.command_type);
      if (referee.length) out.push(`Referee commands (only under the referee's hat, with ref do): ${referee.join(', ')}`);
      if (view.mode === 'battle') out.push('In a battle, declare a round with: battle <orders>. The orders are listed in play/README.md and by `battle` with no orders.');
      const spells = spellLines(view);
      if (spells.length) {
        out.push('Spells the party has memorized, with the mode each takes:', ...spells);
        out.push('  Out of battle, cast_spell takes character_id, spell_id, mode (the mode key), and targets. In battle, a cast order is: battle Bo="cast <spell> [mode] [targets]".');
      }
      out.push('For one command: help <command_type>. For one field of it: help <command_type> <field>. For every command by mode: help --all.');
      return out;
    },

    /** Every play command, grouped by the mode it is legal in. */
    async all() {
      const page = await client.get('/v1/rules/commands?limit=200');
      const play = page.items.filter((c) => c.kind === 'play');
      const out = ['Every play command, by the mode it is legal in (help <command_type> gives its fields):'];
      for (const mode of ['town', 'exploring', 'encounter', 'battle']) {
        out.push(`  ${mode}: ${play.filter((c) => c.allowed_modes.includes(mode)).map((c) => c.command_type).join(', ')}`);
      }
      out.push('A command is legal only in the modes listed; the party\'s mode is the last word of the scene\'s first line.');
      return out;
    },

    /** The names of every command, for a mistyped one. */
    async names() {
      const page = await client.get('/v1/rules/commands?limit=200');
      return page.items.map((c) => c.command_type);
    },

    /** One command's fields, or one field in full. */
    async command(type, field) {
      const d = await detail(type);
      const schema = d.json_schema;
      const out = [];
      if (!field) {
        out.push(`${d.command_type} (${d.kind}; legal in ${d.allowed_modes.join(', ')}): ${d.summary}`);
        for (const r of fieldRows(schema)) {
          out.push(`  ${r.name}${r.required ? ' (required)' : ''}: ${r.type}. ${sentence(r.description, 200)}`);
        }
        out.push(`Example: ${exampleBody(type, schema)}`);
        const nested = Object.keys(schema.$defs ?? {});
        if (nested.length) out.push(`Nested types: ${nested.join(', ')}. See one field in full with: help ${type} <field>.`);
        return out;
      }
      const row = fieldRows(schema).find((r) => r.name === field);
      if (!row) return [`${type} has no field "${field}". Its fields: ${fieldRows(schema).map((r) => r.name).join(', ')}.`];
      const defs = schema.$defs ?? {};
      out.push(`${type}.${field}${row.required ? ' (required)' : ''}: ${row.type}`);
      out.push(String(row.description).replace(/[ \t]+\n/g, '\n').trim());
      const seen = new Set();
      const nestedOf = (prop) => {
        const p = resolve(prop, defs);
        const candidates = [p, ...(p.anyOf ?? []).map((o) => resolve(o, defs)), p.items ? resolve(p.items, defs) : null].filter(Boolean);
        for (const c of candidates) {
          const target = c.$name && c.properties ? c : c.items ? resolve(c.items, defs) : null;
          if (target?.properties && !seen.has(target.$name)) {
            seen.add(target.$name);
            out.push(`  Each ${target.$name} has:`);
            for (const [name, prop2] of Object.entries(target.properties)) {
              out.push(`    ${name}${(target.required ?? []).includes(name) ? ' (required)' : ''}: ${typeText(prop2, defs)}. ${sentence(resolve(prop2, defs).description, 220)}`);
            }
          }
        }
      };
      nestedOf(row.prop);
      return out;
    },
  };
}
