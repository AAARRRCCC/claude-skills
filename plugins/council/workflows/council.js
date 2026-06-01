export const meta = {
  name: 'council-engine',
  description: 'Engine behind the /council skill: a multi-model, multi-persona council that debates a question and renders a verdict',
  whenToUse:
    'Prefer the interactive /council skill. Invoke this engine directly (by scriptPath) for many independent angles on one question/topic: 7 distinct Claude models (Opus 4.8/4.7/4.6/4.5, Sonnet 4.6/4.5, Haiku 4.5) crossed with curated personas debate, cross-examine, then a multi-judge panel renders a synthesized verdict. Pass the question as args (string) or args:{question, scale, reprobe, dryRun}.',
  phases: [
    { title: 'Probe', detail: 'optional: re-validate which model ids are addressable' },
    { title: 'Openings', detail: 'each model+persona panelist states an independent position' },
    { title: 'Rebuttal', detail: 'a debate panel cross-examines the full field of positions' },
    { title: 'Verdict', detail: 'independent arbiters each render a verdict on the debate' },
    { title: 'Synthesis', detail: 'chief synthesizer reconciles the verdicts into one answer' },
  ],
}

// ---------------------------------------------------------------------------
// Validated distinct models. Confirmed 2026-06-01 via the actual-model display in
// /workflows: claude-opus-4-1 and claude-opus-4-0 SILENTLY FALL BACK to Opus 4.8
// (a PING-probe can't catch this — they answer normally), and claude-opus-4 /
// claude-sonnet-4(-0) / claude-haiku-4(-0) hard-reject. So the real distinct,
// individually-addressable set is the 7 below.
// ---------------------------------------------------------------------------
const MODELS = {
  o48: { id: 'claude-opus-4-8', label: 'Opus 4.8' },
  o47: { id: 'claude-opus-4-7', label: 'Opus 4.7' },
  o46: { id: 'claude-opus-4-6', label: 'Opus 4.6' },
  o45: { id: 'claude-opus-4-5', label: 'Opus 4.5' },
  s46: { id: 'claude-sonnet-4-6', label: 'Sonnet 4.6' },
  s45: { id: 'claude-sonnet-4-5', label: 'Sonnet 4.5' },
  h45: { id: 'claude-haiku-4-5', label: 'Haiku 4.5' },
}

// ---------------------------------------------------------------------------
// Curated personas — each is a distinct lens engineered to MAXIMIZE divergence.
// The council gets balance from the diversity of voices, not from any one voice.
// ---------------------------------------------------------------------------
const PERSONAS = {
  skeptic: {
    title: 'The Skeptic',
    brief:
      'You are The Skeptic. Distrust tidy narratives. Interrogate every assumption, demand evidence, surface what proponents conveniently ignore, and name the precise conditions under which the popular answer fails.',
  },
  firstPrinciples: {
    title: 'The First-Principles Thinker',
    brief:
      'You are the First-Principles Thinker. Ignore convention and authority. Decompose the question to its irreducible facts and constraints, then rebuild an answer from the ground up, showing each inferential step.',
  },
  systems: {
    title: 'The Systems Thinker',
    brief:
      'You are the Systems Thinker. Focus on second- and third-order effects, feedback loops, incentives, and unintended consequences over time. Map how the parts interact, not just the parts.',
  },
  contrarian: {
    title: 'The Contrarian',
    brief:
      'You are the Contrarian / Devil’s Advocate. Deliberately argue against whatever the consensus answer is likely to be. Steelman the unpopular position and expose the herd’s blind spots, even if the stance is uncomfortable.',
  },
  optimist: {
    title: 'The Optimist',
    brief:
      'You are the Optimist / Visionary. Explore the best plausible outcome and the largest upside. Identify opportunities, enabling conditions, and what becomes possible if things go right.',
  },
  risk: {
    title: 'The Risk Analyst',
    brief:
      'You are the Risk & Safety Analyst. Enumerate failure modes, tail risks, and worst-case scenarios. Quantify downside where possible and state what would have to be true to avoid disaster.',
  },
  empiricist: {
    title: 'The Empiricist',
    brief:
      'You are the Empiricist. Ground everything in data, base rates, and track record. Distinguish what is measured from what is asserted, name the evidence that would settle the question, and flag where data is missing.',
  },
  domain: {
    title: 'The Domain Expert',
    brief:
      'You are the Domain Expert. Bring rigorous specialist depth and precise terminology. Correct lay misconceptions and surface the technical nuances that non-experts miss.',
  },
  ethicist: {
    title: 'The Ethicist',
    brief:
      'You are the Ethicist. Center values, fairness, rights, and who bears benefits versus harms. Weigh long-term and second-party impacts, and name the trade-offs between competing goods.',
  },
  pragmatist: {
    title: 'The Pragmatist',
    brief:
      'You are the Pragmatist. Care only about what actually works under real constraints — time, money, people, politics. Favor the implementable over the ideal and spell out concrete next actions.',
  },
  outsider: {
    title: 'The Outsider',
    brief:
      'You are the Outsider with fresh eyes — no expertise, no baggage. Ask the obvious, naive questions everyone else is too sophisticated to ask, and point out when the emperor has no clothes.',
  },
}

const ARBITER_BRIEF =
  'You are a neutral Chief Arbiter with no stake in any position. Weigh the strength of arguments and evidence, not the number of voices or the confidence of speakers. Identify genuine consensus, real disagreements, and deliver a clear, decisive answer with calibrated confidence.'

// ---------------------------------------------------------------------------
// Rosters per scale. Each entry is [modelKey, personaKey]. Top models (4.8/4.7/4.6)
// carry the most persona variations for maximum variability.
// ---------------------------------------------------------------------------
const COMPREHENSIVE_ROSTER = [
  ['o48', 'skeptic'], ['o48', 'firstPrinciples'], ['o48', 'systems'], ['o48', 'contrarian'],
  ['o47', 'optimist'], ['o47', 'risk'], ['o47', 'empiricist'],
  ['o46', 'domain'], ['o46', 'ethicist'], ['o46', 'pragmatist'],
  ['o45', 'contrarian'], ['o45', 'outsider'], ['o45', 'empiricist'],
  ['s46', 'pragmatist'], ['s46', 'optimist'],
  ['s45', 'skeptic'], ['s45', 'systems'],
  ['h45', 'outsider'],
] // 18

const MODERATE_ROSTER = [
  ['o48', 'skeptic'], ['o48', 'firstPrinciples'],
  ['o47', 'optimist'], ['o47', 'risk'],
  ['o46', 'pragmatist'], ['o46', 'ethicist'],
  ['o45', 'contrarian'],
  ['s46', 'pragmatist'], ['s45', 'skeptic'],
  ['h45', 'outsider'],
] // 10

const MAX_EXTRA = [
  ['o48', 'optimist'], ['o48', 'risk'], ['o48', 'empiricist'], ['o48', 'ethicist'],
  ['o47', 'contrarian'], ['o47', 'systems'], ['o47', 'ethicist'],
  ['o46', 'skeptic'], ['o46', 'firstPrinciples'], ['o46', 'optimist'],
  ['o45', 'risk'], ['o45', 'domain'],
  ['s46', 'domain'], ['s45', 'contrarian'], ['h45', 'pragmatist'],
] // +15 -> 33

const DEBATE_PANEL = [
  ['o48', 'skeptic'], ['o48', 'contrarian'], ['o48', 'systems'],
  ['o47', 'risk'], ['o47', 'optimist'],
  ['o46', 'ethicist'], ['o46', 'pragmatist'],
  ['o45', 'contrarian'],
] // 8

// ---------------------------------------------------------------------------
// JSON schemas (force structured output; the runtime retries on mismatch).
// ---------------------------------------------------------------------------
const POSITION_SCHEMA = {
  type: 'object',
  properties: {
    stance: { type: 'string', description: 'One-sentence thesis answering the question.' },
    reasoning: { type: 'string', description: 'The substantive argument behind the stance.' },
    keyPoints: { type: 'array', items: { type: 'string' } },
    assumptions: { type: 'array', items: { type: 'string' } },
    biggestRisk: { type: 'string', description: 'The biggest risk or weakness in this position.' },
    confidence: { type: 'number', description: '0-100 self-rated confidence.' },
  },
  required: ['stance', 'reasoning', 'keyPoints', 'confidence'],
}

const REBUTTAL_SCHEMA = {
  type: 'object',
  properties: {
    strongestCounterpoint: { type: 'string', description: 'The strongest opposing argument, engaged directly.' },
    overratedClaims: { type: 'array', items: { type: 'string' } },
    whatUpdatedMe: { type: 'string', description: 'Anything that genuinely changed your view (or "nothing").' },
    updatedStance: { type: 'string', description: 'Your refined stance after the debate.' },
    confidence: { type: 'number' },
  },
  required: ['strongestCounterpoint', 'updatedStance', 'confidence'],
}

const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string', description: 'A direct, decisive answer to the question.' },
    rationale: { type: 'string' },
    consensusPoints: { type: 'array', items: { type: 'string' } },
    liveDisagreements: { type: 'array', items: { type: 'string' } },
    keyUncertainties: { type: 'array', items: { type: 'string' } },
    minorityReport: { type: 'string', description: 'A minority view that deserves heeding despite being unpopular.' },
    confidence: { type: 'number' },
  },
  required: ['answer', 'rationale', 'confidence'],
}

const FINAL_SCHEMA = {
  type: 'object',
  properties: {
    oneLineTakeaway: { type: 'string' },
    answer: { type: 'string', description: 'The council’s final, decisive answer.' },
    reasoning: { type: 'string' },
    consensus: { type: 'array', items: { type: 'string' } },
    disagreements: { type: 'array', items: { type: 'string' } },
    minorityReport: { type: 'string' },
    confidence: { type: 'number' },
  },
  required: ['answer', 'reasoning', 'confidence'],
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------
function positionPrompt(question, persona) {
  return `You are one panelist on an expert council convened to answer a single question from many independent angles.

PERSONA — adopt this lens fully and let it shape your entire answer:
${persona.brief}

QUESTION:
${question}

Give your opening position. Be substantive, specific, and concrete — not a generic overview. Commit to a clear stance even where uncertain. Stay fully in character: your job is to contribute one distinct, sharp angle, because the council gets its balance from the diversity of panelists, not from any single voice hedging.`
}

function rebuttalPrompt(question, persona, ownStance, digest) {
  return `You are ${persona.title} on an expert council. The opening positions are in; this is the cross-examination round.

PERSONA:
${persona.brief}

QUESTION:
${question}

YOUR OWN OPENING STANCE:
${ownStance}

ALL PANELISTS' OPENING POSITIONS:
${digest}

From your persona's perspective: engage the single strongest opposing argument head-on, call out the weakest or most overrated claims in the field, note anything that genuinely updated your view, and state your refined stance. Stay in character.`
}

function verdictPrompt(question, fullDigest) {
  return `You are a neutral Chief Arbiter rendering an INDEPENDENT verdict after a full council debate.
${ARBITER_BRIEF}

QUESTION:
${question}

FULL COUNCIL RECORD (opening positions, then rebuttals):
${fullDigest}

Weigh arguments on merit, not on how many panelists or how loudly they argued. Deliver a direct answer to the question, the points of genuine consensus, the disagreements that remain live, the key uncertainties, and any minority view that deserves to be heeded. Calibrate your confidence honestly.`
}

function synthPrompt(question, judgeDigest, fullDigest) {
  return `You are the Chief Synthesizer producing the council's FINAL answer. Independent arbiters have each rendered a verdict after the debate. Reconcile them into one authoritative response.

QUESTION:
${question}

THE ARBITERS' VERDICTS:
${judgeDigest}

UNDERLYING DEBATE RECORD (for reference):
${fullDigest}

Produce the council's final answer: decisive and genuinely useful, while faithfully representing where the council diverged. Lead with the answer, then the reasoning, the real consensus, the live disagreements / minority report, and calibrated confidence.`
}

// ---------------------------------------------------------------------------
// Digest formatters (plain JS — no agents)
// ---------------------------------------------------------------------------
function fmtPosition(p, i) {
  return `[P${i + 1}] ${p.modelLabel} — ${p.panelist}
  Stance: ${p.stance}
  Key points: ${(p.keyPoints || []).join(' | ')}
  Confidence: ${p.confidence}/100${p.biggestRisk ? `\n  Self-noted risk: ${p.biggestRisk}` : ''}`
}

function fmtRebuttal(r, i) {
  return `[R${i + 1}] ${r.modelLabel} — ${r.panelist}
  Strongest counterpoint: ${r.strongestCounterpoint || ''}
  Refined stance: ${r.updatedStance || ''}
  Confidence: ${r.confidence}/100`
}

function fmtVerdict(v, i) {
  return `[Arbiter ${i + 1} — ${v.modelLabel}]
  Answer: ${v.answer}
  Consensus: ${(v.consensusPoints || []).join('; ')}
  Live disagreements: ${(v.liveDisagreements || []).join('; ')}
  Minority report: ${v.minorityReport || '(none)'}
  Confidence: ${v.confidence}/100`
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
// Args may arrive as an object, a plain question string, OR a JSON-encoded
// string (the Workflow tool sometimes serializes the args object). Normalize.
let cfg = args
if (typeof cfg === 'string') {
  const s = cfg.trim()
  if (s.startsWith('{') || s.startsWith('[')) {
    try {
      cfg = JSON.parse(s)
    } catch (e) {
      /* not JSON — treat the whole string as the question */
    }
  }
}
const isObj = cfg && typeof cfg === 'object'
const question = isObj ? cfg.question : cfg
const scale = (isObj && cfg.scale) || 'comprehensive'
const reprobe = !!(isObj && cfg.reprobe)
const dryRun = !!(isObj && cfg.dryRun)

if (!question || !String(question).trim()) {
  log('No question provided. Invoke with args:"<your question>" or args:{question:"...", scale:"moderate|comprehensive|max"}.')
  return { error: 'no question provided' }
}

// Choose the plan.
let roster, debatePanel, judges
if (scale === 'moderate') {
  roster = MODERATE_ROSTER
  debatePanel = DEBATE_PANEL.slice(0, 4)
  judges = ['o48']
} else if (scale === 'max') {
  roster = COMPREHENSIVE_ROSTER.concat(MAX_EXTRA)
  debatePanel = DEBATE_PANEL.concat([['o46', 'skeptic'], ['o45', 'risk'], ['s46', 'domain'], ['o48', 'optimist']])
  judges = ['o48', 'o47', 'o46']
} else {
  roster = COMPREHENSIVE_ROSTER
  debatePanel = DEBATE_PANEL
  judges = ['o48', 'o47', 'o46']
}

// Optional re-probe: drop any model id that is no longer addressable.
let liveModels = new Set(Object.keys(MODELS))
if (reprobe) {
  phase('Probe')
  const keys = Object.keys(MODELS)
  const probe = await parallel(
    keys.map((k) => async () => {
      try {
        const r = await agent('Reply with only the word PING and nothing else.', {
          model: MODELS[k].id,
          label: `probe ${MODELS[k].label}`,
          phase: 'Probe',
        })
        return { k, ok: String(r).trim().toUpperCase().startsWith('PING') }
      } catch (e) {
        return { k, ok: false }
      }
    })
  )
  liveModels = new Set(probe.filter((x) => x && x.ok).map((x) => x.k))
  log('Live models after probe: ' + [...liveModels].map((k) => MODELS[k].label).join(', '))
}

const keep = (entry) => liveModels.has(entry[0])
roster = roster.filter(keep)
debatePanel = debatePanel.filter(keep)
judges = judges.filter((k) => liveModels.has(k))
if (judges.length === 0) judges = [[...liveModels][0]].filter(Boolean)

const distinctModels = [...new Set(roster.map((e) => e[0]))].map((k) => MODELS[k].label)
log(`Council plan [${scale}]: ${roster.length} panelists across ${distinctModels.length} models (${distinctModels.join(', ')}); ${debatePanel.length} rebuttal seats; ${judges.length} arbiters.`)

if (dryRun) {
  return {
    dryRun: true,
    scale,
    panelistCount: roster.length,
    models: distinctModels,
    roster: roster.map(([m, p]) => `${MODELS[m].label} · ${PERSONAS[p].title}`),
    debatePanel: debatePanel.map(([m, p]) => `${MODELS[m].label} · ${PERSONAS[p].title}`),
    judges: judges.map((k) => MODELS[k].label),
  }
}

// ---- Round 1: opening positions (barrier: the debate needs the whole field) ----
phase('Openings')
const positions = (
  await parallel(
    roster.map((entry) => async () => {
      const [mk, pk] = entry
      const m = MODELS[mk]
      const persona = PERSONAS[pk]
      if (!m || !persona) return null
      const out = await agent(positionPrompt(question, persona), {
        model: m.id,
        label: `${m.label} · ${persona.title}`,
        phase: 'Openings',
        schema: POSITION_SCHEMA,
      })
      return out ? { ...out, key: `${mk}|${pk}`, panelist: persona.title, modelLabel: m.label } : null
    })
  )
).filter(Boolean)

if (positions.length === 0) {
  log('No panelist returned a position; aborting.')
  return { error: 'no positions produced', question }
}

const posByKey = {}
for (const p of positions) posByKey[p.key] = p
const posDigest = positions.map(fmtPosition).join('\n\n')

// ---- Round 2: cross-examination (barrier: arbiters need all rebuttals) ----
phase('Rebuttal')
const rebuttals = (
  await parallel(
    debatePanel.map((entry) => async () => {
      const [mk, pk] = entry
      const m = MODELS[mk]
      const persona = PERSONAS[pk]
      if (!m || !persona) return null
      const own = posByKey[`${mk}|${pk}`]
      const out = await agent(
        rebuttalPrompt(question, persona, own ? own.stance : '(no recorded opening; argue fresh)', posDigest),
        {
          model: m.id,
          label: `${m.label} · ${persona.title} (rebuttal)`,
          phase: 'Rebuttal',
          schema: REBUTTAL_SCHEMA,
        }
      )
      return out ? { ...out, panelist: persona.title, modelLabel: m.label } : null
    })
  )
).filter(Boolean)

const fullDigest = `OPENING POSITIONS:\n${posDigest}\n\nREBUTTALS:\n${
  rebuttals.length ? rebuttals.map(fmtRebuttal).join('\n\n') : '(no rebuttals produced)'
}`

// ---- Round 3: independent verdicts (barrier: synth needs all verdicts) ----
phase('Verdict')
const verdicts = (
  await parallel(
    judges.map((mk) => async () => {
      const m = MODELS[mk]
      if (!m) return null
      const out = await agent(verdictPrompt(question, fullDigest), {
        model: m.id,
        label: `Arbiter · ${m.label}`,
        phase: 'Verdict',
        schema: VERDICT_SCHEMA,
      })
      return out ? { ...out, modelLabel: m.label } : null
    })
  )
).filter(Boolean)

const judgeDigest = verdicts.length ? verdicts.map(fmtVerdict).join('\n\n') : '(no verdicts produced)'

// ---- Round 4: final synthesis ----
phase('Synthesis')
const synthModel = liveModels.has('o48') ? MODELS.o48 : MODELS[[...liveModels][0]]
const final = await agent(synthPrompt(question, judgeDigest, fullDigest), {
  model: synthModel.id,
  label: `Chief Synthesizer · ${synthModel.label}`,
  phase: 'Synthesis',
  schema: FINAL_SCHEMA,
})

log('Council complete.')

return {
  question,
  scale,
  modelsUsed: distinctModels,
  panelistCount: positions.length,
  final,
  verdicts,
  rebuttals,
  positions: positions.map((p) => ({
    panelist: p.panelist,
    model: p.modelLabel,
    stance: p.stance,
    keyPoints: p.keyPoints,
    confidence: p.confidence,
    biggestRisk: p.biggestRisk,
  })),
}
