// Battle orders: short orders in, one `resolve_battle_round` command out.
//
//   battle "attack g1" Bo="cast sleep g1" Cy=hold
//
// A bare order is the default for everyone who has to declare and isn't named. `name=order` (or `name:order`)
// names one member, by name, by id, or by the number in the id. `front=order` and `back=order` name the members
// in melee reach and the others. Anyone left without an order holds, and the output says so.
//
// Orders (words after the verb may come in any order, and a group is `g1`, `1`, `group-0001`, or its label):
//   attack [group] [close] [with <weapon>] [backstab]   strike or shoot; `close` moves up first
//   advance [group]                                    move toward the group without attacking
//   hold                                               do nothing this round
//   retreat                                            fall back as a body; the whole party must retreat to flee
//   withdraw [swap <member>]                           fighting withdrawal, optionally swapping places
//   turn                                               present a holy symbol to turn undead
//   throw <item> [group]                               throw a splash weapon, such as oil_flask
//   use <item> [target ...]                            use a magic item by its item id
//   cast <spell> [mode] [target ...] [reversed]        cast a memorized spell; targets are a group or monster ids
//   hide                                               hide (only a class that can)
//   {"action": ...}                                    a raw declaration, for anything else

const pad4 = (n) => String(n).padStart(4, '0');

export class OrderError extends Error {}

const live = (m) => !(m.conditions ?? []).includes('dead');

const unquote = (text) => String(text).trim().replace(/^(["'])(.*)\1$/s, '$2').trim();

/** The party, as one line, for a message that says who can be named. */
export function partyRoster(view) {
  return (view.party ?? []).map((m, i) => `${m.name} (${i + 1}, ${m.id})`).join(', ');
}

/**
 * A party member from a name (any name, spaces included, matched without regard to case, or by its start), an id, or a
 * 1-based marching-order number. Returns null when nothing matches, and throws when a name matches more than one member.
 */
export function resolveMember(token, view) {
  const t = unquote(token).toLowerCase();
  const party = view.party ?? [];
  if (!t) return null;
  let found = party.filter((m) => m.id === t);
  if (!found.length && /^\d+$/.test(t)) found = party.slice(Number(t) - 1, Number(t));
  if (!found.length) found = party.filter((m) => m.name.toLowerCase() === t);
  if (!found.length) found = party.filter((m) => m.name.toLowerCase().startsWith(t));
  if (found.length > 1) throw new OrderError(`"${token}" matches more than one party member (${found.map((m) => m.name).join(', ')}). Use the full name, the id, or the marching-order number.`);
  return found[0] ?? null;
}

function resolveGroup(token, view) {
  const t = String(token).toLowerCase();
  const groups = view.encounter?.groups ?? [];
  const num = t.match(/^(?:group-|g)0*(\d+)$/)?.[1] ?? (/^\d+$/.test(t) ? t : null);
  if (num) return groups.find((g) => g.id === `group-${pad4(Number(num))}`) ?? null;
  const byLabel = groups.filter((g) => g.label?.toLowerCase() === t || g.label_plural?.toLowerCase() === t);
  return byLabel.length === 1 ? byLabel[0] : null;
}

function resolveMonster(token, view) {
  const t = String(token).toLowerCase();
  const all = (view.encounter?.groups ?? []).flatMap((g) => g.members ?? []);
  const num = t.match(/^(?:monster-|npc-|m)0*(\d+)$/);
  if (num) {
    const prefix = t.startsWith('npc') ? 'npc' : 'monster';
    return all.find((m) => m.id === `${prefix}-${pad4(Number(num[1]))}`)?.id ?? null;
  }
  return all.find((m) => m.id === t)?.id ?? null;
}

function ownSpell(member, word, view) {
  const w = String(word).toLowerCase().replace(/[-\s]/g, '_');
  const ids = [...new Set((member.memorized_spells ?? []).map((s) => s.spell_id ?? s))];
  const exact = ids.filter((id) => id === w || (view.spell_names?.[id] ?? '').toLowerCase().replace(/[-\s]/g, '_') === w);
  const pick = exact.length ? exact : ids.filter((id) => id.startsWith(w));
  return pick.length === 1 ? pick[0] : null;
}

/** Turn one member's order words into a declaration. */
export function parseOrder(text, member, view) {
  const raw = String(text).trim();
  if (raw.startsWith('{')) {
    let decl;
    try {
      decl = JSON.parse(raw);
    } catch (error) {
      throw new OrderError(`${member.name}'s order is not valid JSON: ${error.message}`);
    }
    return { character_id: member.id, ...decl };
  }
  const words = raw.split(/\s+/).filter(Boolean);
  const verb = (words.shift() ?? '').toLowerCase();
  const groups = (view.encounter?.groups ?? []).filter((g) => g.count > 0 && !g.fled);
  const decl = { character_id: member.id };

  const pickGroup = (list) => {
    for (let i = 0; i < list.length; i += 1) {
      const g = resolveGroup(list[i], view);
      if (g) {
        list.splice(i, 1);
        return g;
      }
    }
    if (groups.length === 1) return groups[0];
    throw new OrderError(`${member.name}'s ${verb} needs a group: ${groups.map((g) => `${g.id} (${g.label_plural ?? g.label})`).join(', ') || 'none is left'}.`);
  };
  const takeWord = (list, word) => {
    const i = list.findIndex((w) => w.toLowerCase() === word);
    if (i < 0) return false;
    list.splice(i, 1);
    return true;
  };

  switch (verb) {
    case 'attack':
    case 'shoot':
    case 'strike': {
      const rest = [...words];
      if (takeWord(rest, 'close')) decl.move = 'close';
      if (takeWord(rest, 'backstab') || takeWord(rest, 'back_stab')) decl.back_stab = true;
      const withAt = rest.findIndex((w) => w.toLowerCase() === 'with');
      if (withAt >= 0) {
        decl.weapon_id = rest[withAt + 1];
        rest.splice(withAt, 2);
      }
      decl.action = 'attack';
      decl.target_group_id = pickGroup(rest).id;
      return decl;
    }
    case 'charge':
    case 'close': {
      const rest = [...words];
      decl.action = 'attack';
      decl.move = 'close';
      decl.target_group_id = pickGroup(rest).id;
      return decl;
    }
    case 'advance': {
      const rest = [...words];
      decl.action = 'move';
      decl.move = 'close';
      decl.target_group_id = pickGroup(rest).id;
      return decl;
    }
    case 'hold':
    case 'wait':
      decl.action = 'hold';
      return decl;
    case 'retreat':
      decl.action = 'move';
      decl.move = 'retreat';
      return decl;
    case 'withdraw':
    case 'fall_back': {
      decl.action = 'move';
      decl.move = 'fighting_withdrawal';
      const swap = words.findIndex((w) => w.toLowerCase() === 'swap');
      if (swap >= 0) {
        const other = resolveMember(words[swap + 1] ?? '', view);
        if (!other) throw new OrderError(`${member.name}'s withdraw: "${words[swap + 1] ?? ''}" is not a party member.`);
        decl.replacement_id = other.id;
      }
      return decl;
    }
    case 'turn':
    case 'turn_undead':
      decl.action = 'turn_undead';
      return decl;
    case 'hide':
      decl.action = 'hide';
      return decl;
    case 'throw': {
      const rest = [...words];
      decl.action = 'use_item';
      decl.item_id = rest.shift();
      if (!decl.item_id) throw new OrderError(`${member.name}'s throw needs an item id, such as oil_flask.`);
      decl.target_group_id = pickGroup(rest).id;
      return decl;
    }
    case 'use': {
      const rest = [...words];
      decl.action = 'use_item';
      decl.item_id = rest.shift();
      if (!decl.item_id) throw new OrderError(`${member.name}'s use needs an item id.`);
      const targets = [];
      for (const w of rest) {
        const id = resolveMonster(w, view) ?? resolveMember(w, view)?.id;
        const g = resolveGroup(w, view);
        if (g && !id) decl.target_group_id = g.id;
        else if (id) targets.push(id);
        else throw new OrderError(`${member.name}'s use: "${w}" is not a group, a monster, or a party member.`);
      }
      if (targets.length) decl.targets = targets;
      return decl;
    }
    case 'cast': {
      const rest = [...words];
      decl.action = 'cast';
      const spellWord = rest.shift();
      if (!spellWord) throw new OrderError(`${member.name}'s cast needs a spell id. ${member.name} has: ${(member.memorized_spells ?? []).map((s) => s.spell_id ?? s).join(', ') || 'nothing memorized'}.`);
      const spellId = ownSpell(member, spellWord, view);
      if (!spellId) throw new OrderError(`${member.name} has no memorized spell "${spellWord}". Memorized: ${(member.memorized_spells ?? []).map((s) => s.spell_id ?? s).join(', ') || 'nothing'}.`);
      decl.spell_id = spellId;
      if (takeWord(rest, 'reversed')) decl.reversed = true;
      const modes = (decl.reversed ? view.reversed_spell_modes : view.spell_modes)?.[spellId] ?? [];
      const modeAt = rest.findIndex((w) => modes.some((m) => m.key === w));
      let mode = modes[0];
      if (modeAt >= 0) {
        mode = modes.find((m) => m.key === rest[modeAt]);
        rest.splice(modeAt, 1);
      } else if (modes.length > 1) {
        throw new OrderError(`${member.name}'s ${spellId} has more than one mode (${modes.map((m) => m.key).join(', ')}). Name one after the spell.`);
      }
      if (mode) decl.spell_mode = mode.key;
      const targets = [];
      for (const w of rest) {
        const g = resolveGroup(w, view);
        const monster = resolveMonster(w, view);
        const person = resolveMember(w, view);
        if (g && mode?.target_group !== 'none') decl.target_group_id = g.id;
        else if (monster) targets.push(monster);
        else if (person) targets.push(person.id);
        else throw new OrderError(`${member.name}'s cast: "${w}" is not a group, a monster id, or a party member.`);
      }
      if (!targets.length && !decl.target_group_id && mode) {
        if (mode.target_group !== 'none' && groups.length === 1) decl.target_group_id = groups[0].id;
        else if (mode.min_targets > 0) {
          const monsters = groups.flatMap((g) => (g.members ?? []).filter((m) => m.status === 'alive').map((m) => m.id));
          if (monsters.length === 1) targets.push(monsters[0]);
          else throw new OrderError(`${member.name}'s ${spellId} needs ${mode.target_group !== 'none' ? 'a group or ' : ''}target ids. Monsters: ${monsters.join(', ')}.`);
        }
      }
      if (mode?.one_target_per_missile && targets.length === 1) {
        const count = member.missile_counts?.[spellId];
        if (count > 1) while (targets.length < count) targets.push(targets[0]);
      }
      if (targets.length) decl.targets = targets;
      return decl;
    }
    default:
      throw new OrderError(
        `${member.name}'s order "${raw}" starts with "${verb}", which is not an order. Orders: attack, close, advance, hold, retreat, withdraw, turn, throw, use, cast, hide, or a raw JSON declaration.`,
      );
  }
}

/**
 * Split the battle arguments into a default order and per-member exceptions. An argument is an exception when it has
 * the form `who=order` or `who:order`. `who` may hold spaces and quotes. When `who` names nobody, this throws, so an
 * order is never dropped silently.
 */
export function splitOrderArgs(args, view) {
  const exceptions = [];
  const defaults = [];
  for (const arg of args) {
    const text = String(arg).trim();
    const m = text.startsWith('{') ? null : text.match(/^([^=:]+?)\s*[=:]\s*(.+)$/s);
    if (!m) {
      defaults.push(text);
      continue;
    }
    const who = unquote(m[1]);
    const selector = ['all', 'front', 'back', 'rest'].includes(who.toLowerCase());
    if (!selector && !resolveMember(who, view)) {
      throw new OrderError(`The order "${text}" names "${who}", who is not in the party, so no order was sent. Name a member by name, id, or marching-order number: ${partyRoster(view)}. Or use all, front, back, or rest.`);
    }
    exceptions.push({ who, order: unquote(m[2]) });
  }
  return { defaultOrder: defaults.join(' ').trim(), exceptions };
}

/**
 * Build the declarations for a round. Returns { declarations, notes } or throws OrderError.
 * `notes` are lines about what the helper filled in, so nothing is declared silently.
 */
export function buildRound(args, view) {
  const e = view.encounter;
  if (!e || !e.in_battle) {
    throw new OrderError(
      view.mode === 'encounter'
        ? 'The party is in an encounter but not yet in a battle. Join the battle with: do \'{"command_type":"engage_battle"}\', or choose another way out (parley, evade, wait, turn_undead). `help` lists what is legal now.'
        : `There is no battle to declare a round for (the party is ${view.mode}).`,
    );
  }
  const declarers = (e.declarers ?? []).map((id) => (view.party ?? []).find((m) => m.id === id)).filter(Boolean);
  const front = new Set(e.front_rank ?? []);
  const { defaultOrder, exceptions } = splitOrderArgs(args, view);
  const notes = [];
  const byMember = new Map();
  const assign = (member, order, strength) => {
    const had = byMember.get(member.id);
    if (!had || had.strength <= strength) byMember.set(member.id, { order, strength });
  };
  for (const ex of exceptions) {
    const who = ex.who.toLowerCase();
    if (who === 'all') declarers.forEach((m) => assign(m, ex.order, 1));
    else if (who === 'front') declarers.filter((m) => front.has(m.id)).forEach((m) => assign(m, ex.order, 2));
    else if (who === 'back') declarers.filter((m) => !front.has(m.id)).forEach((m) => assign(m, ex.order, 2));
    else if (who === 'rest') declarers.forEach((m) => assign(m, ex.order, 0));
    else {
      const member = resolveMember(ex.who, view);
      if (!declarers.some((d) => d.id === member.id)) notes.push(`${member.name} can't declare this round (${live(member) ? 'unable to act' : 'dead'}), so that order is skipped.`);
      else assign(member, ex.order, 3);
    }
  }
  const declarations = [];
  for (const member of declarers) {
    let chosen = byMember.get(member.id)?.order;
    if (!chosen) {
      if (defaultOrder) chosen = defaultOrder;
      else {
        chosen = 'hold';
        notes.push(`${member.name} has no order, so ${member.name} holds.`);
      }
    }
    declarations.push(parseOrder(chosen, member, view));
  }
  return { declarations, notes };
}

/** One line per declaration, in words, so every target is visible before the round is played. */
export function describeDeclarations(declarations, view) {
  const names = new Map((view.party ?? []).map((m) => [m.id, m.name]));
  // The distance is the declarer's own, from the group's `member_distance_feet`: the group's `distance_feet` is measured from
  // the party line, so it goes stale once a member has closed in. It is the fallback when the view has no member distances.
  const groupText = (id, memberId) => {
    const g = (view.encounter?.groups ?? []).find((x) => x.id === id);
    const feet = g?.member_distance_feet?.[memberId] ?? g?.distance_feet;
    return g ? `${id} (${g.count} ${g.count === 1 ? g.label : g.label_plural ?? g.label + 's'}, ${feet} feet)` : id;
  };
  return declarations.map((d) => {
    const who = `${names.get(d.character_id) ?? d.character_id} [${d.character_id}]`;
    const verb =
      d.action === 'attack' && d.move === 'close' ? 'close and attack'
      : d.action === 'move' && d.move === 'close' ? 'advance'
      : d.action === 'move' && d.move === 'fighting_withdrawal' ? 'fighting withdrawal'
      : d.action === 'move' ? d.move
      : d.action === 'use_item' ? 'use or throw'
      : d.action;
    const parts = [verb];
    if (d.weapon_id) parts.push(`with ${d.weapon_id}`);
    if (d.item_id) parts.push(d.item_id);
    if (d.spell_id) parts.push(`${d.spell_id}${d.spell_mode ? ` (mode ${d.spell_mode})` : ''}${d.reversed ? ' reversed' : ''}`);
    if (d.move && d.action !== 'move' && d.move !== 'close') parts.push(`move ${d.move}`);
    if (d.target_group_id) parts.push(`${verb === 'advance' ? 'toward' : 'at'} ${groupText(d.target_group_id, d.character_id)}`);
    if (d.targets?.length) parts.push(`targets ${d.targets.join(', ')}`);
    if (d.replacement_id) parts.push(`swapping with ${names.get(d.replacement_id) ?? d.replacement_id}`);
    if (d.back_stab) parts.push('as a back-stab');
    return `  ${who}: ${parts.join(' ')}`;
  });
}

const REACH_CODES = ['out_of_reach', 'too_far'];

/**
 * Check each order with the server's preview and replace the ones that can't be carried out, so one member's order
 * never sinks the round. An attack refused for distance becomes an advance on the same group. Every other refused
 * order becomes a hold. An advance that is refused too becomes a hold. Each substitution is returned as a line, and
 * the set of substituted members, so the output can show every change. The round still plays once.
 *
 * `preview(declarations)` resolves to the server's rejections keyed by member id. `say(rejections)` turns a list of
 * rejections into a sentence.
 */
export async function substituteRefused(declarations, view, preview, say) {
  const notes = [];
  const substituted = new Set();
  let decls = declarations.map((d) => ({ ...d }));
  const names = new Map((view.party ?? []).map((m) => [m.id, m.name]));
  const short = (d) => describeDeclarations([d], view)[0].replace(/^\s*[^:]+:\s*/, '');
  for (let pass = 0; pass < 3; pass += 1) {
    const rejections = await preview(decls);
    const bad = decls.filter((d) => (rejections[d.character_id] ?? []).length > 0);
    if (!bad.length) break;
    let changed = false;
    for (const d of bad) {
      const list = rejections[d.character_id];
      const name = names.get(d.character_id) ?? d.character_id;
      const reach = list.some((r) => REACH_CODES.some((c) => String(r.code).includes(c)));
      let next;
      if (d.action === 'attack' && reach && d.target_group_id) next = { character_id: d.character_id, action: 'move', move: 'close', target_group_id: d.target_group_id };
      else if (d.action === 'hold') continue;
      else next = { character_id: d.character_id, action: 'hold' };
      const verb = next.action === 'hold' ? 'holds' : 'advances';
      const why = say(list);
      notes.push(`${name}'s order (${short(d)}) can't be carried out: ${why}${/[.!?]$/.test(why) ? '' : '.'} ${name} ${verb} instead.`);
      decls = decls.map((x) => (x.character_id === d.character_id ? next : x));
      substituted.add(d.character_id);
      changed = true;
    }
    if (!changed) break;
  }
  return { declarations: decls, notes, substituted };
}
