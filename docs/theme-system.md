# Theme System

**Purpose:** Document AgencyOS's visual system as it exists today, name it, make it safe to preserve and roll back, and establish where an alternate visual style would go — without redesigning anything.

*Theme file: `app/theme/agencyos-theme.css`*
*Current theme name: **theme-current***
*Last updated: 2026-07-01*

---

## What This Is (and Isn't)

This is an organisation pass, not a redesign. Every page in AgencyOS renders exactly as it did before this pass — same colours, same layout, same navigation, same data. What changed is that the visual language now has a name, a single documented home, and a clear, low-risk path to add one alternate look later without scattering changes across a dozen files.

---

## Step 1 — Audit: The Current Visual System

AgencyOS's look is a dark, flat, border-based "command centre" aesthetic — no gradients beyond the hero text on `demo.html`, no drop shadows anywhere, elevation is done entirely with `background` + `border` layering (`--bg` → `--surface` → `--surface-2` → `--surface-3`).

### An important finding: two palettes currently coexist

Auditing every page and generated-page builder turned up two distinct, real color palettes in production — not just two names for the same colours. Neither is "wrong"; they're from different sprints and neither has been forced to match the other in this pass.

**Palette A — "Slate Blue"** (newer, Sprint 16–18 era; the more widely used of the two)

| Token | Value |
|---|---|
| `--bg` | `#0d0f14` |
| `--surface` | `#161a23` |
| `--surface-2` / `--surface-3` | `#1e2330` / `#252b3a` |
| `--border` | `#2a3047` |
| `--accent` | `#4f7cff` (blue) |
| `--green` / `--yellow` / `--red` | `#22c55e` / `#f59e0b` / `#ef4444` |
| `--purple` | `#a855f7` |
| `--text` / `--text-dim` / `--text-muted` | `#e2e8f0` / `#94a3b8` / `#64748b` |

Used by: `app/demo.html`, `app/index.html`, `app/client-command-center.html`, `app/content-command-center.html`, `app/generated/decision-queue.html`, `app/generated/problem-queue.html`, `app/generated/agent-jobs.html`.

**Palette B — "Indigo"** (older, Sprint 5–10 era)

| Token | Value |
|---|---|
| `--bg` | `#0f1117` |
| `--surface` | `#1a1d27` |
| `--surface2` / `--surface3` | `#22263a` / `#2a2f48` |
| `--border` | `#2d3150` |
| `--accent` | `#7c6af7` (purple/indigo) |
| `--green` / `--yellow` / `--red` | `#34d399` / `#fbbf24` / `#f87171` |
| `--blue` / `--orange` | `#60a5fa` / `#fb923c` |
| `--text` / `--muted` | `#e2e8f0` / `#8892b0` |

Used by: `app/briefings.html`, `app/live-data-status.html`, `app/generated/live-briefing.html`, `app/generated/live-client-command-center.html`, `app/generated/executive-summary.html`.

The two palettes also use slightly different variable-naming conventions (`--surface-2` vs `--surface2`, `--text-muted` vs `--muted`) — another sign they evolved independently rather than diverging on purpose.

**This pass does not merge them.** Forcing every page onto one palette would be a real visual change to pages this task was explicitly told not to redesign. Both are preserved exactly as-is; see [Step 4](#step-4--visual-consistency-what-was-and-wasnt-done) for what "consistency" means given this reality.

### Other repeated patterns found in the audit

| Element | Pattern |
|---|---|
| Typography | `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` everywhere; monospace (`'SF Mono', Menlo, ...`) for code/IDs |
| Cards | `background: var(--surface)`, `1px solid var(--border)`, radius ~10px |
| Badges/pills | Small caps, `letter-spacing`, radius ~20px, a `-dim` background tint of the relevant status colour |
| Borders | Every surface separation uses a 1px `var(--border)` line — never a shadow |
| Shadows | **None.** `box-shadow` is essentially unused across the whole app — confirmed by audit, not assumed |
| Spacing | Card/section padding commonly 14–24px; page gutters commonly 24–28px |
| Nav | A small pill-style nav bar (`.agencyos-nav`) repeated across all `app/generated/*.html` pages, current page marked with `.current` |
| Live/static labels | Live pages: green "⚡ Live local generated from read-only GHL/Meta data." tag. Static pages: yellow "⚠ Static concept page — not live data." banner |
| Buttons | Minimal — mostly link-styled nav items and badge-style actions; no heavy filled CTA buttons |
| Alert states | Colour-coded by severity: red = critical/danger, orange/yellow = warning, green = success/healthy, blue/accent = info, grey/muted = neutral/not-applicable |
| Command-centre feel | Dense data tables, monospace IDs, kanban-style status columns, everything dark-mode-first |

---

## Step 2 — The Current Theme: `theme-current`

The existing look — both palettes, all layout, all patterns above — is named **`theme-current`**. This is the default and the only fully-designed theme. Nothing about it changes as a result of this pass.

"Current" was chosen over "classic" or "blueprint" because it names what the token file actually guarantees: whatever the current look is, at any point in time, is what `theme-current` means. It's not a snapshot of one specific past design — it's the live definition of "the AgencyOS look."

---

## Step 3 — Shared Theme Tokens

`app/theme/agencyos-theme.css` is the single canonical token file. It defines a `:root` block using Palette A's ("Slate Blue") values, plus:

- Semantic aliases requested for the token system: `--success` → green, `--warning` → yellow, `--danger` → red, `--info` → accent (each with a `-dim` variant, matching the existing `-dim` pattern already used for badge backgrounds)
- Shape tokens reflecting radii already in real use: `--radius-sm` (6px), `--radius-md` (10px, the dominant card radius), `--radius-lg` (14px), `--radius-pill` (20px)
- `--shadow` / `--shadow-card`, both `none` — documenting the audit finding that AgencyOS's current look uses no shadows, so a future alternate theme can introduce them without every card needing a manual edit
- Naming aliases (`--surface2` → `--surface-2`, `--muted` → `--text-muted`) so either naming convention resolves correctly if a future file uses one

**This file does not change any page's rendered appearance today.** See the next section for why.

---

## Step 4 — Visual Consistency: What Was, and Wasn't, Done

Every page listed in the task — `app/demo.html`, all six `app/generated/*.html` builders' output, `app/content-command-center.html`, and the other static pages — now `<link>`s to `app/theme/agencyos-theme.css` in its `<head>`, before its own inline `<style>` block.

**What this achieves:** every page now shares one token vocabulary and one file as the eventual convergence point, and the mechanism for a future alternate theme (see Step 7) reaches every page from a single edit.

**What this deliberately does not do:** every page listed above *also still has its own local `:root` block*, unchanged, declared after the `<link>`. In plain CSS, a page's own `:root` always overrides an external stylesheet's `:root` for any variable it redefines. Since every existing page already fully defines its own tokens, linking the shared file changes nothing rendered — confirmed by checking computed `getPropertyValue()` on live pages before and after this change; every value matched exactly.

This is the honest reading of "make pages more visually consistent where practical": the *plumbing* for consistency is now in place and shared, without forcing the two real, currently-different palettes to collide — that would be a redesign of five pages this task explicitly said not to redesign.

---

## Step 5 — Rollback

Rolling back is always one of these, and never more:

1. **Undo the whole pass:** delete `app/theme/agencyos-theme.css` and remove the one `<link rel="stylesheet" href=".../theme/agencyos-theme.css" />` line (plus the `data-theme="current"` attribute, harmless either way) from each page. Since every page's own `:root` block is untouched and still present, removing the link changes nothing — it was never the thing rendering the colours.
2. **Roll back an alternate theme test:** remove `data-theme="alternate"` from `<html>` (or set it back to `data-theme="current"`). Since the alternate theme (once built) only exists inside a `[data-theme="alternate"]` selector in the one shared file, removing the attribute instantly reverts every page to `theme-current` — no per-page edits needed.
3. **Roll back a bad edit inside the shared file itself:** `app/theme/agencyos-theme.css`'s `:root` block is the only thing that could regress `theme-current` going forward (if someone edits it directly instead of adding to the `[data-theme="alternate"]` block). `git diff`/`git checkout` on that one file is sufficient — nothing else needs touching.

**What to never do when testing an alternate look:** don't hand-edit colours inside individual page `<style>` blocks. That's exactly the "scattered across many files" failure mode this pass exists to prevent. Every alternate-theme value belongs inside `[data-theme="alternate"]` in the one shared file.

---

## Step 6 — Where Theme Styles Live, and How Generated Pages Receive Them

| | |
|---|---|
| Token file | `app/theme/agencyos-theme.css` — hand-authored, committed, no build step |
| Static pages | Link it directly: `<link rel="stylesheet" href="theme/agencyos-theme.css" />` |
| Generated pages (`app/generated/*.html`) | Their **builder scripts** (`scripts/build-*.js`) contain the `<link rel="stylesheet" href="../theme/agencyos-theme.css" />` line inside the HTML template literal — edit the builder script, not the generated `.html` output, which is gitignored and gets overwritten on every run |
| How a generated page "receives" the theme | Same as any static page: the browser loads the linked stylesheet like any other CSS file. No build step, no bundler — this matches AgencyOS's existing "no build step" rule for everything under `app/` |

---

## How to Switch or Test an Alternate Theme

1. Populate the (currently empty) `[data-theme="alternate"]` block in `app/theme/agencyos-theme.css` with the new token values.
2. On the page(s) you want to preview, change `<html lang="en" data-theme="current">` to `<html lang="en" data-theme="alternate">`.
3. Reload. Only pages you flipped to `data-theme="alternate"` show the new look — everything else stays on `theme-current`.
4. To test everywhere at once temporarily, you could flip the attribute on every page — but do this as a deliberate, reviewed step, not by default, and revert before committing.

**One catch to know about, honestly:** pages that still declare their own local `:root` block (which is every page today — see Step 4) will keep overriding the shared file's tokens regardless of `data-theme`, because a local `:root` beats an external stylesheet's selectors in specificity terms once both apply to `:root`. Fully previewing an alternate theme on a given page therefore requires removing that page's local `:root` block (which is exactly the "consistency convergence" mentioned in Step 4, done deliberately and reviewed per-page when it's actually wanted — not automatically forced by this pass).

---

## What Not to Touch When Experimenting Visually

- Don't edit colours inside individual page `<style>` blocks — use `[data-theme="alternate"]` in the shared file
- Don't change page routes, file names, or the generated-page builder scripts' HTML structure/content
- Don't touch data generation logic (`scripts/normalize-*.js`, `scripts/build-client-intelligence.js`, `scripts/build-decision-queue.js`'s decision logic, `scripts/run-agent-job.js`, the job registry) — none of that is a visual concern and none of it was touched by this pass
- Don't commit `app/generated/*.html` — it's gitignored, generated fresh by its builder script every run
- Don't remove either existing palette's local `:root` block "to clean things up" without it being an explicit, separately-reviewed decision — that's a real visual change, not organisation

---

## Alternate Theme Brief — "Warm Editorial" (supplied 2026-07-01)

**Status: brief received, first pass implemented in `[data-theme="alternate"]`, preview-only on `app/demo.html`. Not yet the default anywhere.**

- **Reference image / site / product:** Not a specific product clone — a general direction: warm, intellectual, restrained, human-centered. Explicitly avoids the cold blue/black "enterprise AI" look in favour of a softer editorial design language. Named touchstone: "Japanese organic."
- **Colour direction:** Warm, muted, earthy. Cream, off-white, soft beige, taupe, stone gray, charcoal, and clay/rust-orange accents. Calm and premium rather than futuristic or digital.
- **Mood:** Thoughtful, intelligent, calm, trustworthy, quietly premium, slightly editorial — "a considered thinking partner," composed and human-centered without being playful.
- **Typography direction:** Editorial and refined. A polished serif or humanist display face paired with a simple sans for UI. Avoid geometric, techy, or futuristic type.
- **UI feel:** Minimal, spacious, soft, focused — generous white space, subtle borders, calm surfaces, rounded-but-not-playful corners, restrained interaction states. Feels like a writing/research tool, not a flashy AI dashboard.
- **Anything to avoid:** Neon colours, heavy gradients, cyberpunk visuals, glossy 3D, dark-mode-first futurism, loud animation, hard tech clichés, cluttered dashboards, robotic imagery, playful mascots. Should not feel gimmicky, cold, or startup-hype driven.

### How the brief was translated into tokens

| Token role | Value chosen | Reasoning |
|---|---|---|
| `--bg` | `#F4EFE7` warm cream | "warm cream / off-white... main site and app surfaces" |
| `--surface` | `#FCFAF6` near-white | Paper-like card lift against the cream bg, not stark white |
| `--surface-2` / `--surface-3` | `#EDE6D8` / `#E3D9C6` stone | "taupe, stone, warm gray... UI dividers, supporting surfaces" |
| `--border` | `#DED2BB` soft stone | Subtle, matches "subtle borders, calm surfaces" |
| `--text` | `#2B241D` warm charcoal | "soft black / charcoal — high-legibility editorial feel" |
| `--text-dim` / `--text-muted` | `#5C5142` / `#948A76` | Warm gray / taupe secondary text tones |
| `--accent` | `#BB5E38` clay/terracotta | "rust, clay, terracotta orange — brand moments, buttons, highlights" |
| `--green` (success) | `#6E8F5A` muted sage | Earthy, organic — avoids a bright/neon "success green" |
| `--yellow` (warning) | `#B98A2E` muted ochre | Earthy warning tone, not a hazard-yellow |
| `--red` (danger) | `#9C3E2E` muted brick | Distinguishable from accent, still warm/earthy, not alarm-red |
| `--purple` / `--orange` / `--teal` / `--blue` | Muted mauve / golden clay / sage-teal / stone-blue | Secondary categorical colours desaturated to match the earthy palette |
| `--font-serif` | `'Fraunces', 'Iowan Old Style', Georgia, serif` | v1 used system-only serifs (Iowan Old Style/Palatino) — reviewed against a reference and rejected as too stiff/formal, not "organic." Replaced with **Fraunces** (Google Fonts), a warm "buttery" soft-serif built for exactly this brief. See "v1 → v2" below. |
| `--font` (UI) | Unchanged system sans stack | Already a humanist sans (San Francisco / Segoe UI) — fits "clean, legible... simple sans for UI" without inventing a new stack |
| `--shadow-card` | `0 1px 3px rgba(43,36,29,0.06)` | A whisper-soft lift for "premium, tactile" paper feel — deliberately not the "glossy 3D" the brief says to avoid |

### v1 → v2: what changed after review

The first pass (system-only serif + gradient-clipped hero text) was reviewed against a reference screenshot and rejected on two specific points, not a general redo:

1. **Font family.** Iowan Old Style/Palatino read as a stiff, formal literary serif — not the warm, organic, slightly irregular character in the reference. Replaced with **Fraunces**, loaded from Google Fonts (`app/demo.html`'s `<head>`; `rel="preconnect"` + a `css2` stylesheet link, `display=swap`). **This is AgencyOS's first external network request** — approved explicitly for this reason, since no system font matches this specific "organic soft-serif" quality. `theme-current` never loads or references it.
2. **Gradient hero text.** The v1 hero title used a `background-clip: text` gradient effect — itself the kind of "SaaS growth tool" gimmick the brief explicitly says to avoid. Replaced with flat, solid-colour type (`color: var(--text)` / `color: var(--accent)`), matching the plain, confident type treatment in the reference.

### What's live right now

- Token values live in `[data-theme="alternate"]` in `app/theme/agencyos-theme.css`, including narrowly-scoped rules (`h1`, `.hero-title`, `.nav-card`, `.secondary-card`) for the serif headline, the flat hero colour, and the soft card shadow — scoped entirely to `[data-theme="alternate"] ...`, so they have zero effect on `theme-current`.
- `app/demo.html` was converted to be fully theme-token-driven (its old local `:root` color block was removed) so it can actually respond to the `data-theme` attribute — verified pixel-identical to before under `data-theme="current"`.
- `app/demo.html`'s `<head>` links Fraunces (Google Fonts) unconditionally — it loads regardless of active theme, but is only ever applied to text under `[data-theme="alternate"]`.
- The alternate look was previewed live in-browser via a temporary `data-theme="alternate"` flip (not saved to any file) — see chat for the review.
- `app/demo.html`'s committed `data-theme` attribute is `"current"` — the alternate theme is **not** the default anywhere and won't render unless deliberately switched.

### Next steps if this direction is approved

1. Review the live preview together and iterate on the token values in `[data-theme="alternate"]` directly (still one file).
2. Once happy, decide whether to convert more pages to be theme-token-driven (remove their local `:root` blocks) so they can also respond to the toggle — each page done deliberately, one at a time, per the rollback model in this doc.
3. `theme-current` stays the default throughout — switching the whole app to "Warm Editorial" as the default would be a separate, explicit decision, not an automatic next step.

---

*See also: [AgencyOS Manifesto](agencyos-manifesto.md) | [AgencyOS Audit Brief](agencyos-audit-brief.md)*
