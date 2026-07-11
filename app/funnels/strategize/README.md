# Strategize Benchmark Funnels

## Purpose

Three ScoreApp-style calculator landing pages for Chris McBreen (Strategize Partner). Each matches one of his three cold Meta ad angles. They replace the ScoreApp platform — fully self-contained HTML, no build step, no external dependencies, deployable anywhere (GHL funnel custom code, Netlify, Cloudflare Pages, or any static host).

## The Three Funnels

| Page | Ad angle | Inputs | Result revealed |
|---|---|---|---|
| `profit-leakage.html` | "Are you losing $100K+ in real profit this year?" | Turnover bracket, gross margin, staff count, net profit bracket | Profit gap vs 20% net benchmark |
| `productivity-benchmark.html` | "Is one underperforming technician costing you thousands?" | Revenue, techs on tools, owner-on-tools | Missing productivity vs $450K/tech benchmark |
| `wage-wastage.html` | "Is your labour mix bleeding your business dry?" | Revenue, wage % of sales, seniors vs apprentices | Wage wastage vs 14% benchmark + mix saving |

## Funnel Mechanic (agreed with Chris)

1. Lead enters 3–4 numbers. No lead details asked yet.
2. Result is calculated and shown **blurred** behind a lock badge.
3. Lead capture gate: name, email, mobile, location (timezone auto-captured from browser).
4. Only after submitting does the scary "$X missing" number unlock.
5. Full PDF report is held back — CTA pushes the free 25-minute strategy session.

## GHL Integration — Before Launch

Each page has a `CONFIG` block at the top of its `<script>`:

1. **`GHL_WEBHOOK_URL`** — In Chris's GHL sub-account: Automation → Workflows → new workflow → trigger **Inbound Webhook**. Paste the webhook URL into all three pages (use one workflow per calculator, or one shared workflow branching on the `calculator` field). The JSON payload contains:
   - `contact` — full_name, email, phone, location, timezone
   - `inputs` — the raw calculator inputs
   - `results` — the computed gap figures (map to GHL custom fields, e.g. `profit_gap`, so Chris's team sees the lead's number before the call)
   - `calculator` — which funnel the lead came from (drives tagging/pipeline)
2. **`BOOKING_URL`** — the GHL calendar link for the 25-minute strategy session.
3. Optional alternative: swap the native form for an embedded GHL form iframe (slot documented in `profit-leakage.html`). Webhook approach is preferred — it carries calculator inputs and results into GHL in one payload; an embedded form only captures contact details.

Webhook failures never block the result reveal — the payload is also logged to the browser console when `GHL_WEBHOOK_URL` is unset, so you can test end-to-end before wiring GHL.

## Adjusting Benchmarks

Benchmark constants sit at the top of each page's script (`BENCHMARK_NET`, `BENCHMARK_PER_TECH`, `BENCHMARK_WAGE_PCT`, senior/apprentice wage assumptions). Update them if Chris supplies sharper industry data.

## QA Checkpoint

Before launch: open each page on mobile width, run a full submission with test data, confirm the contact + custom fields land in GHL, and confirm the booking link opens the right calendar.
