# Approach memo

A short note on why this repo is structured the way it is — and what I'd do differently in week one.

## What the role really is

Reading the JD carefully, this is a *measurement strategy* role disguised as a dashboard role. The hiring manager doesn't need someone to make charts — they need someone who can walk into a room with Campus Strategy & Design leaders and answer: *"what should we measure, and which numbers do we trust?"*

The dashboard is the visible artifact. The framework is the actual deliverable.

## Three things I'd do in the first 30 days

**1. Stand up the metrics framework before anything else.**
Lock five metrics with explicit definitions, calculation logic, and decision use cases. Get sign-off from Campus Strategy on these definitions before building a single chart. The biggest failure mode in workspace analytics is reporting numbers that mean different things to different audiences — the framework prevents that.

**2. Score the data sources honestly.**
The JD calls this out specifically: "evaluate current data sources and tools to determine what can be reliably measured today." This is where credibility is earned or lost. I'd publish a one-page readiness scorecard for OpenBlue, sensors, badge, HR, reservations, Wi-Fi — and use it to set realistic expectations about which decisions can be backed by evidence today vs. which need investment first.

**3. Ship the smallest decision-ready dashboard set possible.**
Four views, not fourteen. Each tied to a real planning question. The discipline is in saying no to interesting-but-not-actionable views. Every chart on the dashboard should answer a question Campus Strategy actually asks at the table.

## Why OpenBlue as authoritative source matters

OpenBlue (Johnson Controls' platform) is the system of record for space inventory at most large enterprise deployments. Treating it as authoritative — and reconciling everything else to it — eliminates the "which seat count is right?" conversation. Without that anchor, every metric becomes negotiable, and the analytics function loses credibility quickly.

## Where I'd push back on scope

The JD wants both *operational dashboards* and a *12-18 month roadmap*. These usually compete for attention. I'd negotiate explicit phasing in the first week:

- **Months 0-3:** Framework + readiness scorecard + 4-view baseline dashboard (Phase 1)
- **Months 4-9:** Layered analysis — team allocation, space type performance (Phase 2)
- **Months 10-15:** Forward-looking — demand forecasting, design feedback loop (Phase 3)
- **Months 15-18:** Sustainment — handoff to permanent FM analytics team

The roadmap in this repo reflects that sequencing.

## What's not in this demo

A few things I'd build in a real engagement that aren't here:

- **Stakeholder interview synthesis** — a one-page distillation of what each leader cares about, used to validate framework relevance.
- **Governance model** — who can change a metric definition, who approves new metrics, how change is communicated.
- **Tableau and/or Power BI deliverables** — this demo uses web tech for portability; in a real engagement the dashboards would be Tableau or Power BI per the client's stack. The metric logic in `schema.sql` would be identical.
- **A sustainment doc** — written for the permanent team, covering data lineage, refresh cadences, and known-issue tracking.

## On the technology

The Next.js + Supabase stack here is for the demo. In an enterprise setting, the front-end would be Power BI or Tableau (per JD), and the data layer would land OpenBlue feeds into Snowflake / Databricks / Redshift via the API connector pattern. The metric views in `schema.sql` translate cleanly to any of those engines — Postgres dialect was chosen for portability.

---

Built by Umesh Narayanappa for review.
