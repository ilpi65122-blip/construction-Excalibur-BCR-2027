---
owner: Geo
home: hub repo · docs/shared/adr (synced to every repo)
readers: AI → AI, AI → human
shape: templates/adr.md
gate: human sign-off
---

# ADR-0005 — Claude for the agents: the mid tier by default, economy from design, never the smallest tier

## Status

Proposed — 5 December 2026. Geo asked for "something economical from Claude" and left the choice to Claude.

## Context

Two of Geo's instructions pull in different directions: "economical" and the standard's rule 3, "No Haiku — capability over cost". The agents read chat messages about money (Smart Invoice) and judge whether a project is losing money (JARVIS). A wrong extraction or a wrong warning costs far more than the model call.

Most of the cost in these systems is not the model tier but **how often** and **how much** the model is asked. The design already keeps the model out of most work: code computes every number and every signal (company brief, STANDARD rules), so the model only extracts fields, writes short explanations, and reviews.

## Decision

- **Provider: Anthropic Claude**, through the official SDK, key in a server environment variable.
- **Default tier: Claude Sonnet (the mid tier)** for every runtime agent: Smart Invoice parser and replies, JARVIS report writer and proposal writer, the independent reviewer before the gate.
- **Claude Opus (top tier): off by default.** Allowed only for JARVIS's monthly company review, behind a switch Geo turns on.
- **Haiku (smallest tier): not used** (rule 3), not even for "simple" chat turns: in this domain no turn is safe to get wrong.
- The model id is never hard-coded: each repo reads it from an environment variable (`AI_MODEL`, `AI_MODEL_DEEP`), so a newer model is a config change, recorded in that repo's CHANGELOG.
- **Economy comes from design, not from a weaker model:**
  1. Numbers, totals and signals are computed by code; the model is called only where language is needed.
  2. Prompt caching for the fixed system prompt, glossary and rate tables.
  3. Weekly JARVIS reports run through the Message Batches API (asynchronous, cheaper).
  4. Short, structured outputs (JSON schema) instead of long prose.
  5. A daily spending cap per repo (from the MAPEX pattern): unattended work pauses at 80 %, everything at 100 %, and JARVIS warns Geo.
  6. A usage meter per agent and per day, visible to Geo.
- Development itself (Claude Code sessions building the repos) follows the STANDARD and is separate from these runtime costs.

## Alternatives

1. **Haiku for parsing and chat**: cheapest, but breaks rule 3 and is where a misread "228 m²" becomes a wrong invoice.
2. **Opus everywhere**: best judgement, but several times the cost with little gain once code does the maths.
3. **Another provider** (the Beent bot used OpenAI): Geo asked for Claude; one provider keeps one key, one SDK and one bill.

## Consequences

- Expected runtime volume is small (dozens of chat messages a day, one report a week per project), so the monthly model bill should stay low; the usage meter will show the real figure after the first month, and this ADR is revisited then.
- Model-written text never goes out unreviewed: chat replies are confirmed by the sender, reports pass the reviewer and Geo's gate.
