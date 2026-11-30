---
name: adventure-format
description: >-
  Reference knowledge for writing adventures in the osrlib adventure format, the document that
  bxvtt, bxapi, and other osrlib apps run under B/X rules: which text reaches players and which
  reaches the referee, how the game engine behaves in ways the format's documentation doesn't
  say, the authoring patterns that make a module's content playable, how to turn a map image into
  a level, and how to carry a module written for another rule system (OSE, AD&D, Dungeon Crawl
  Classics, 5e) into B/X terms. Use when building, reviewing, or debugging an osrlib adventure
  document, or when converting a published module into one.
---

# The osrlib adventure format: what an author needs to know

An adventure is one JSON document: dungeons made of levels on a grid of 10-foot cells, areas with descriptions, features, encounters, and treasure, plus triggers, quests, flags, and the monsters and items the adventure brings with it. The rules server validates it and runs it. You write it as JavaScript source that the workspace's tools build, validate, lint, and check.

This skill is reference material. The procedure for building is in [build-adventure](../build-adventure/SKILL.md), and for reviewing in [review-conversion](../review-conversion/SKILL.md). Read the file below that fits what you are doing.

## Before you rely on anything here

Everything in these files was first observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0, on 2026-11-28. On 2026-11-29 a conversion run at osrlib 2.18.0, bxapi 0.10.0, and bxvtt 0.9.0 corrected what had changed: the probes were brought up to 2.18.0 (52 hold), and a statement still marked 2.13.0 or 0.7.0 was not rechecked. The engine and the apps change.

The format's own field descriptions are in `ref/catalogs/adventure-schema.json`, which `node tools/catalogs.mjs` saves from your server. Read a field's description there before you rely on a reference's account of it. A field that validates is not proof that the engine reads it (a breath weapon's `save_effect` validates and is never read at 2.18.0), so a probe or the engine's source settles a behaviour.

1. Check the versions your workspace recorded in `ref/catalogs/` against those.
2. Read `ref/probes.txt`, or run `node tools/probe.mjs`. Each probe tests one behaviour in [engine-behaviour.md](references/engine-behaviour.md) against your server. Where a probe prints "changed", the engine has moved: believe the probe, work out the new behaviour with a small experiment, and tell the lead.
3. Where your workspace's `DECISIONS.md` differs from a file here, `DECISIONS.md` wins.

## The references

| Read this | When |
| --- | --- |
| [who-reads-what.md](references/who-reads-what.md) | Before you write any text, and whenever you decide where a sentence of the module goes. It lists every text field, who sees it and when in bxvtt, and how to check another app. A secret in the wrong field is shown to the players. |
| [engine-behaviour.md](references/engine-behaviour.md) | Before you design an encounter, a treasure, a door, a trap, or a trigger, and whenever the game does something you didn't expect. It lists what the engine does that the format's documentation doesn't say, with the version, the upstream issue, the workaround, and the probe for each. |
| [patterns.md](references/patterns.md) | When the module says something the format has no field for: a chance on each visit, a creature that might be absent, a hidden thing, a fact only the referee can decide, a hire with no fee, a secret the players have no way to learn. It gives the pattern, an example, and when not to use it. |
| [maps.md](references/maps.md) | When you turn a map image, or a site with no map, into a level, and each time you change a mask. |
| [rule-systems.md](references/rule-systems.md) | At the survey, to identify the module's rule system and fill in `ref/RULE-SYSTEM.md`, and whenever you restate a monster, a save, a treasure, a spell, or an item from another rule system in B/X terms. One file per family is in [references/rule-systems/](references/rule-systems/). |

## The engine's own documentation

The format's fields, the trigger and quest model, and custom monsters and items are documented with the engine, at [github.com/mmacy/osrlib-python](https://github.com/mmacy/osrlib-python) under `docs/`. The rules server describes every schema at `/openapi.json`, and `node tools/catalogs.mjs` saves the catalogs of built-in monsters, items, and spells to `ref/catalogs/`. The helpers you write with are documented in `tools/README.md` in the workspace. These files don't repeat any of that. They hold what those sources leave out.

## The rules themselves

The adventure plays under B/X rules, and these skills don't restate them. The full rules text is the Old-School Essentials SRD that ships with the `bx-referee` plugin in the same marketplace as this one: `plugins/bx-referee/skills/referee/references/srd/`, with an index in `srd_map.md` and submaps for monsters, spells, and magic items beside it. Find it in a checkout of [mmacy/osr-plugins](https://github.com/mmacy/osr-plugins/tree/main/plugins/bx-referee/skills/referee/references), or in the installed `bx-referee` plugin. When a rule matters to a decision, such as what a save covers, how a spell works, or what a monster's entry says, read it there. Don't write a rule from memory into an adventure, a note, or a report.

Where the engine departs from the rules as written, [engine-behaviour.md](references/engine-behaviour.md) says so.

## Three rules that outrank the rest

- **Never implement a rule.** The engine decides what is legal and what happens. An adventure places content and states facts. It doesn't rebuild a rule from triggers.
- **A player never reads a secret.** Decide who reads each sentence before you write it.
- **The referee can only do what the app lets a referee do.** Don't write an instruction that needs a control the referee doesn't have.
