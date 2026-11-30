# OSR plugins

A plugin marketplace for AI-powered Old-School Renaissance tabletop RPG tools for [Copilot CLI](https://docs.github.com/copilot/how-tos/copilot-cli), [Claude Code](https://code.claude.com/docs), and other harnesses that can use [agent skills](https://agentskills.io/home).

## Install

```bash
# Add the marketplace and install a plugin
/plugin marketplace add mmacy/osr-plugins
/plugin install bx-referee@osr-plugins
/reload-plugins
```

### Local development

```bash
git clone https://github.com/mmacy/osr-plugins.git
cd osr-plugins
claude --plugin-dir ./plugins/bx-referee
```

## Plugins

### [B/X Referee](plugins/bx-referee/README.md)

<table>
<tr>
<td width="75%">

Your coding agent acts as the referee by running adventures from adventure module files (PDF or Markdown), resolving encounters, adjudicating combat, and tracking party state while you make the characters' decisions.

```console
/plugin install bx-referee@osr-plugins
```

Type `Let's play OSE.` or `/bx-referee:referee` to start playing.

</td>
<td width="25%" align="center">
<img src="plugins/bx-referee/skills/referee/references/ose-compatible-logo.png" alt="Old-School Essentials compatibility logo: 'Designed for use with Old-School Essentials' in red and white text on a black background" width="360">
</td>
</tr>
</table>

### [Ironsworn Referee](plugins/ironsworn-referee/README.md)

A solo/co-op play tool for [Ironsworn](https://ironswornrpg.com) by Shawn Tomkin. The agent identifies which move triggers from your fiction, calls a deterministic Python CLI for every dice roll and oracle, and narrates outcomes from the move's own text. No prepared module needed — Ironsworn's content emerges from your character's vows and oracle rolls.

```console
/plugin install ironsworn-referee@osr-plugins
```

Type `Let's play Ironsworn.` or `/ironsworn-referee:referee` to start playing.

### [Adventure Converter](plugins/adventure-converter/README.md)

Your coding agent leads a team of subagents that turns a published adventure module, as a PDF you own, into an adventure for [bxvtt](https://github.com/mmacy/bxvtt) and other apps that read the [osrlib](https://github.com/mmacy/osrlib-python) adventure format. Builders convert each part of the module, reviewers audit it against the source, and blind playtesters play it until it is fun. The module can be written for B/X, Old-School Essentials, AD&D, Dungeon Crawl Classics, or another rule system.

```console
/plugin install adventure-converter@osr-plugins
```

Type `Convert ~/modules/my-module.pdf into a bxvtt adventure.` or `/adventure-converter:convert-module ~/modules/my-module.pdf` to start.

## Extensions

### [OSR Game Client](.github/extensions/osr-game-client/README.md)

<table>
<tr>
<td width="75%">

A Copilot CLI extension that spawns a native webview for OSR referee plugins in this repository. It brings the table state, party roster, locations, dice, rules lookup, and referee chat into one desktop window.

```console
/osr-game-client
```

</td>
<td width="25%" align="center">
<img src=".github/extensions/osr-game-client/assets/screenshot.png" alt="OSR Game Client screenshot showing session state, party roster, and referee chat" width="360">
</td>
</tr>
</table>
