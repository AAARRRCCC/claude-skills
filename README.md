# claude-skills

AAARRRCCC's personal [Claude Code](https://claude.com/claude-code) **plugin marketplace** — one place to bank reusable skills and pull them onto any machine.

## Add this marketplace

```
/plugin marketplace add AAARRRCCC/claude-skills
```

## Install a plugin

```
/plugin install council@claude-skills
/plugin install teach@claude-skills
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

### `teach`
Interactive `/teach` skill — a **Socratic teaching loop** for any Claude Code session. Instead of summarizing what happened, it quizzes you until you've actually internalized it. The flow:

1. Sources a session: searches `~/.claude/projects/` by topic, or loads a transcript/`.md` file directly.
2. Builds a concrete concept checklist (the problem, the solution & why, broader context) at `sessions/teaching/YYYY-MM-DD-<slug>.md`.
3. Quizzes you **one item at a time**, drilling into *why* decisions were made, and marks each `[x]` live as you confirm it.
4. Won't declare "complete" until every item is locked in. Solo mode (quiz yourself) by default; `--student <name>` flips it into teaching mode to help you walk someone else through it.

Original "Learn Quiz" prompt by Suzanne (Anthropic); skill adapted from [@alexknowshtml/claude-skills](https://github.com/alexknowshtml/claude-skills/blob/main/teach/SKILL.md).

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
  teach/
    .claude-plugin/
      plugin.json           # plugin manifest
    skills/
      teach/SKILL.md        # the /teach skill
```

## Adding a new skill later

1. `plugins/<name>/.claude-plugin/plugin.json` — plugin manifest (name, version, description).
2. `plugins/<name>/skills/<name>/SKILL.md` — the skill (plus any `workflows/`, `commands/`, `agents/`).
3. Add an entry to the `plugins` array in `.claude-plugin/marketplace.json`.
4. Commit and push. Then `/plugin marketplace update claude-skills` to pull it.
