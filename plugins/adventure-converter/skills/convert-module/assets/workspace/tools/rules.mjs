// The numbers the game reads from a monster template and never derives, worked out from the
// server's own combat tables (ref/catalogs/tables.json, which tools/catalogs.mjs writes). The
// helpers in shared.mjs and the build's lint both use this, so they can't disagree.
//
// Observed at osrlib 2.13.0: a monster's attack row and experience row go by its hit dice, with a
// bonus to the dice counting as a step up ("3+"), and half a hit die or 1 hit die less a point
// counting as "less than 1". Its saves go by the level it saves as, which is its hit dice unless
// the stat block says otherwise.

// The save values of a monster that saves as `level` hit dice (0 for a normal human).
export function saveBand(combat, level) {
  return combat.monster_saves.find((row) => (row.min_hd === null || level >= row.min_hd) && (row.max_hd === null || level <= row.max_hd))?.saves ?? null;
}

// { thac0, attack_bonus, saves: { values, save_as }, xp } for hit dice { count, die, modifier, asterisks }.
export function derive(combat, { count, die = 8, modifier = 0, asterisks = 0 }) {
  const half = (die === 4 && count <= 1) || (count === 1 && modifier < 0);
  const rank = half ? 0.5 : count + (modifier > 0 ? 0.5 : 0);
  const attackRow = combat.attack_matrix.rows.find((row) => {
    const label = row.hd_label;
    let m;
    if (label === 'NH') return count === 0;
    if ((m = /^Up to (\d+)$/.exec(label))) return rank <= Number(m[1]);
    if ((m = /^(\d+)\+ to (\d+)$/.exec(label))) return rank > Number(m[1]) && rank <= Number(m[2]);
    if ((m = /^(\d+)\+ or more$/.exec(label))) return rank > Number(m[1]);
    return false;
  });
  const values = saveBand(combat, half ? 0 : count);
  const xpRow =
    half || count === 0
      ? combat.xp_awards[0]
      : (combat.xp_awards.find((row) => {
          let m;
          if ((m = /^(\d+)(\+?)$/.exec(row.label))) return count === Number(m[1]) && modifier > 0 === (m[2] === '+');
          // A range such as "9 to 10+", whatever dash the table prints between the numbers.
          if ((m = /^(\d+)\D+(\d+)\+$/.exec(row.label))) return count >= Number(m[1]) && count <= Number(m[2]);
          return false;
        }) ?? combat.xp_awards.at(-1));
  if (!attackRow || !values || !xpRow) return null;
  return {
    thac0: attackRow.thac0,
    attack_bonus: attackRow.attack_bonus,
    saves: { values: { ...values }, save_as: half ? 'NH' : String(count) },
    xp: xpRow.base + xpRow.bonus * asterisks,
  };
}
