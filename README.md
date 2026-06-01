# claude-skills

AAARRRCCC's personal [Claude Code](https://claude.com/claude-code) **plugin marketplace** — one place to bank reusable skills and pull them onto any machine.

## Add this marketplace

```
/plugin marketplace add AAARRRCCC/claude-skills
```

## Install a plugin

```
/plugin install council@claude-skills
```

Update later with `/plugin marketplace update claude-skills` then re-install.

## Plugins

### `council`
Interactive `/council` skill that convenes a multi-model council on any question: **7 distinct Claude models** (Opus 4.8 / 4.7 / 4.6 / 4.5, Sonnet 4.6 / 4.5, Haiku 4.5) crossed with curated personas (Skeptic, Contrarian, First-Principles, Systems, Optimist, Risk, Empiricist, Domain Expert, Ethicist, Pragmatist, Outsider). The flow:

1. Clarifies your real question conversationally.
2. Offers run options (scale / output / emphasis) via the AskUserQuestion tool.
3. Runs **opening positions → cross-examination debate → independent multi-arbiter verdicts → chief synthesizer**.
4. Presents the verdict in your chosen format, surfacing confidence and any minority report.

The skill bundles its `council.js` engine workflow and resolves it portably via `CLAUDE_PLUGIN_ROOT`, so no machine-specific paths are required.

## Repo layout

```
.claude-plugin/
  marketplace.json          # marketplace manifest (lists all plugins)
plugins/
  council/
    .claude-plugin/
      plugin.json           # plugin manifest
    skills/
      council/SKILL.md      # the /council skill
    workflows/
      council.js            # bundled engine workflow
```

## Adding a new skill later

1. `plugins/<name>/.claude-plugin/plugin.json` — plugin manifest (name, version, description).
2. `plugins/<name>/skills/<name>/SKILL.md` — the skill (plus any `workflows/`, `commands/`, `agents/`).
3. Add an entry to the `plugins` array in `.claude-plugin/marketplace.json`.
4. Commit and push. Then `/plugin marketplace update claude-skills` to pull it.
