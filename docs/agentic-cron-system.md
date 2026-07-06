# Agentic Cron / Scheduled Agent System

**Purpose:** Define what an "agentic cron job" is in AgencyOS, how it differs from a normal scheduled task, and the safety model that governs every job in the registry.

*Sprint: 18 — Agentic Cron / Scheduled Agent Layer*
*Registry: `data/jobs/agencyos-jobs.example.json`*
*Runner: `scripts/run-agent-job.js`*
*Current operating mode: manual trigger only — see [below](#current-operating-mode-manual-trigger-only)*
*Last updated: 2026-07-01*

---

## What an Agentic Cron Job Is

A normal cron job runs a command on a schedule and that's the whole story — it does one mechanical thing (back up a database, rotate a log file) and the output is the action itself.

An **agentic cron job** is different in kind, not just in implementation. It runs an agent or pipeline step on a schedule, but the output is never a completed external action — it's a **briefing, a queue, or a draft** that a human reviews before anything touches a real system. The schedule controls when AgencyOS *looks* and *prepares*, never when it *acts*.

This sprint formalises that distinction by giving every scheduled unit of work a structured definition: what it reads, what it produces, who owns it, whether it's allowed to write anywhere (the answer is currently always no), and what happens if it fails.

---

## How This Differs From a Normal Cron Job

| | Normal cron job | Agentic cron job (AgencyOS) |
|---|---|---|
| Trigger | Time-based | Time-based, or on-demand |
| What it does | Executes one task to completion | Reads data, reasons over it, produces a draft |
| Output | The action itself (file written, email sent, record updated) | A briefing, queue, or draft — never a completed action |
| Failure mode | Job fails, maybe retries, maybe pages someone | Job fails, logs the failure, never partially executes a real-world action |
| Who acts on the result | The job itself | A human, after reviewing the output |
| Write access | Often yes | No — `writeback_allowed` is `false` for every job in this sprint |

---

## The Safety Model: Read → Reason → Draft → Queue → Human Approval

Every agentic job in AgencyOS follows the same five-stage shape, regardless of what it's about:

```
1. Read     — pull from local, already-normalized data (GHL, Meta, content pipeline, etc.)
2. Reason   — apply detection logic or an AI agent to find what matters
3. Draft    — produce a specific, evidence-backed output (briefing text, queue item, draft message)
4. Queue    — write the output to a local file or generated page — nothing leaves the machine
5. Approve  — a human reads it, in app/generated/* or a doc, and decides what to do
```

No job in the registry skips stage 5. This is the same model already established for the [Problem-to-Action Loop](problem-to-action-loop.md) and the [Stale Client Contact Agent](../agents/stale-client-contact-agent.md) — this sprint generalises it from "one agent's approval model" to "every scheduled job's approval model."

---

## Why No Writeback Is Allowed Yet

Every job in `data/jobs/agencyos-jobs.example.json` has `"writeback_allowed": false`. This is not a per-job decision — it's a system-wide constraint, enforced in code: `scripts/run-agent-job.js` refuses to run any job where `writeback_allowed` is `true`, regardless of what the job claims to do.

The reasoning is the same as already documented for GHL/Meta writeback in the Problem-to-Action Loop's [prerequisite checklist](problem-to-action-loop.md#how-future-writeback-could-work-safely): an audit trail, an approval UI, sandbox testing, a written scope document, prompt-injection guardrails, rate limiting, and a rollback procedure all need to exist *before* any job is allowed to touch a live system — and none of them exist yet. Until they do, `writeback_allowed: true` is reserved for a future sprint that builds those prerequisites first, not a flag you flip on an existing job.

---

## How Scheduled Agents Should Be Observed and Audited

Every job run is logged to `data/jobs/runs/` (gitignored — local execution history only) as a structured JSON record: job ID, start/end timestamps, status, and any error output. This gives a plain audit trail without needing a database or external logging service.

The job registry itself tracks `last_run` and `last_status` per job so `app/generated/agent-jobs.html` (built from the registry plus the run logs) can show, at a glance: what ran, when, whether it succeeded, and whether it's due for the next manual review.

**Observation, not autonomy.** The dashboard exists so a human can audit what the scheduled layer has been doing — it is a window into the system, not a control panel that takes further action. Nothing on the dashboard is clickable in a way that triggers an external effect.

---

## What "Scheduled" Means in This Sprint

No real OS-level cron entry, system scheduler, or recurring trigger is installed by this sprint. `schedule` and `cadence` fields in the job registry are descriptive metadata — they say *when a job is intended to run* so a human (or a future, separately-reviewed scheduling layer) can act on that intent. Every job in this sprint is run manually, on demand, via `scripts/run-agent-job.js` or `scripts/run-agentic-daily.js`.

This is intentional. Wiring up an actual unattended scheduler is a meaningfully different decision — it means AgencyOS does something without a human present to react to it — and deserves its own explicit review, the same way live writeback does.

---

## Current Operating Mode: Manual Trigger Only

**Status as of 2026-07-01:** An in-app scheduled trigger (a cron-based session wake-up, pointed at `npm run jobs:daily`) was attempted for the daily job sequence — deliberately *not* as a call to Cowork or any general-purpose agent product, but as a dumb alarm clock that would run the exact same existing command. The scheduling backend returned a 404 (unreachable) on every call, including on retry and on a basic `list_triggers` check.

**What actually happened:**
- An in-app trigger was **attempted**. It was **not created** — every attempt failed before any trigger was registered anywhere.
- No OS-level cron entry or launchd job was installed as a fallback. This was an explicit decision, not an oversight: falling back to a bigger, harder-to-reverse standing system change just because the smaller option failed would defeat the point of asking first.
- Nothing was left half-configured. There is no trigger, no crontab entry, no launchd plist anywhere related to AgencyOS.

**Current safe operating mode: manual trigger only.**

```bash
npm run jobs:daily   # run the full daily job sequence + rebuild the jobs dashboard
npm run open:all     # open the foyer + all generated pages + static pages + docs
```

Run these by hand, on whatever cadence makes sense (each morning, before a client review, before a Rich demo). Nothing about the job registry, the runner, or the dashboard requires scheduling to be useful — scheduling is a convenience layer on top of an already-complete manual system, not a dependency of it.

**Future option — not yet implemented, requires explicit approval first:**
- macOS `launchd` (the native scheduler on this machine) or a real crontab entry, running `npm run jobs:daily` on a fixed schedule
- Either would be a genuine standing system-level change (persists across reboots, runs without a human present) and must go through the same explicit-approval gate as any other persistent configuration change — not something to install as a fallback when a nicer option breaks
- If/when approved, the job registry's `schedule` fields (e.g. `"0 6 * * *"`) already describe the intended cadence for each job — the registry doesn't need to change, only the trigger mechanism

---

## Job Registry Fields

Each entry in `data/jobs/agencyos-jobs.example.json` has:

| Field | Meaning |
|---|---|
| `job_id` | Stable identifier, used as the CLI argument to `run-agent-job.js` |
| `job_name` | Human-readable name |
| `agent` | Which agent or build script this job runs |
| `schedule` | Descriptive cron-style expression — not an installed trigger |
| `cadence` | `daily` / `weekly` / `on_demand` — used to group jobs for orchestration |
| `inputs` | What local files or data sources the job reads |
| `outputs` | What local files or pages the job produces |
| `owner` | Who reviews this job's output |
| `approval_required` | Always `true` in this sprint |
| `writeback_allowed` | Always `false` in this sprint — enforced by the runner |
| `risk_level` | `low` / `medium` / `high` — informs review priority, not execution behaviour |
| `last_run` | Timestamp of the most recent run (updated by the runner) |
| `last_status` | `success` / `failed` / `never_run` |
| `failure_policy` | What happens if the job errors (e.g. "log and stop, no retry") |
| `escalation_policy` | Who to notify and how, if the job fails repeatedly |

---

## Safety Model Summary

- Read-only — every job reads local, already-normalized data or calls existing GET-only scripts
- No writeback — enforced by `run-agent-job.js`, not just documented
- No posting, no sending — no job calls any external messaging, social, or CRM-write API
- No CRM mutations, no campaign changes — same constraint as every prior sprint
- No secrets — job definitions contain no credentials; scripts read `.env` the same way existing scripts already do
- No live data committed — `data/jobs/agencyos-jobs.example.json` is example/template data; `data/jobs/runs/` is gitignored
- All external actions remain human-approved — this sprint does not change that in any way, it only adds structure around *when* AgencyOS looks and prepares
- No scheduled trigger exists — in-app trigger attempted, backend unreachable, nothing was created; no OS-level cron/launchd installed as a fallback; current mode is manual-only (`npm run jobs:daily`, `npm run open:all`)

---

*See also: [Problem-to-Action Loop](problem-to-action-loop.md) | [AgencyOS Manifesto](agencyos-manifesto.md) | [Stale Client Contact Agent](../agents/stale-client-contact-agent.md)*
