# Sarac Ramsay Eclipse

Internal operating dashboard for the Sarac Ramsay marketing/SEO agency. Owner: Matt (matt@welcometoimf.com, Oslo, Europe/Oslo).
Live site: https://saracramsay-os.netlify.app
Repo: github.com/sarac133/sr-platform (private). Netlify site: saracramsay-os. Supabase project: sr-platform.

## Working rules (read first)
- Netlify credits are scarce (about 15 per production deploy). Batch changes, test locally, push ONCE.
- Never lose data. No change may risk deleting or overwriting saved data.
- Edit existing files. Do not create new files, zips or copies unless asked.
- Matt pushes to GitHub himself. Commit locally, then tell him the push command: `git push origin main`.
- Bump the build label on every delivery (format 1105c, then 1105d). It lives in `app.js` and `index.html`; update both with sed.
- Writing style with Matt: short, simple language, no em dashes, numerals not words, short paragraphs then bullets, tables for comparisons, answers in chat not documents.
- Show design ideas as images or interactive previews, not text descriptions.
- Commit messages end with: Co-Authored-By: Claude <noreply@anthropic.com>

## Stack
- No build step. React 18 + htm loaded in the browser, global `window.SR`.
- Run locally: `python3 -m http.server 8765` in this folder, open http://localhost:8765
- Hosting: Netlify (static). `netlify/functions/apollo.js` is a serverless function for Apollo contacts.
- Eclipse login and data storage: Supabase (when signed in), otherwise localStorage.

## Files
| File | Purpose |
|---|---|
| index.html | Entry page, loads scripts, holds the build label |
| data.js | Static data, fronts (battlefronts), task lists |
| ui.js | Shared UI pieces, shortcuts list |
| screens.js | Main screens (Home, Clients, Finance etc.) |
| screens2.js | More screens: Goals/Missions, Overview hub (constellation) |
| app.js | App shell, navigation, routing, command palette, shortcuts |
| styles.css | All styles |
| drive.js, grid.js | Drive screen and grid helpers |
| sales/index.html | Sales dashboard, a separate page shown in an iframe. About 9,500 lines. Saves through `SR.salesStore` (Supabase) in the parent app. |
| supabase/ | Supabase config |
| gads-task-list.md | Google Ads task list reference |

## Screens and navigation
Home, Overview (constellation hub), Sales (iframe), Clients, Finance, Drive. Shortcuts: `G then H/M/S/O` go to Home, Missions, Sales, Overview. The screen is saved in localStorage key `sr_screen` and restored on refresh. Opening `sales/index.html` on its own redirects to `../?screen=sales` unless `?standalone=1`.

## Overview hub (build 1105b)
Interactive canvas "constellation": each battlefront is a planet in a tilted elliptical orbit, missions are moons, the eclipse orb in the middle shows overall progress. Drag planets (positions saved in `SR.uiprefs.hub`), pan, wheel zoom, click to focus, side panel lists missions. Code: `SR.hubEngine` (canvas engine) and `SR.Hub` (React) in screens2.js. Progress comes from `SR.missionProg`. Missions are stored in `SR.uiprefs.goals.missions`. Right-click on a mission opens a menu (1105a).

## Storage (important)
- `SR.uiprefs` is synced (Supabase when signed in, else localStorage).
- Sales page data (since 1105d) lives in Supabase table `sales_rows`, behind the Eclipse login. Code: `SR.salesStore` in data.js; the Sales iframe uses it through `window.parent.SR.salesStore`.
  - Data is cut into rows by path: one per lead (`crmData/<region>/<lead id>`, value `{g: group, i: position, v: lead}`), per Apollo contact, per call week (`callingByCampaign/<campaign>/<person_week>`), per cbDone entry and so on. `SPEC` in data.js says how each key is cut; other keys are one row. Keys ending `/~` mark containers. `_meta/migrated` marks the one-time copy from Firebase.
  - Each device sends only rows it changed; live updates from other devices are merged row by row. A lead keeps its position value unless it moves, so a move changes 1 row.
  - View settings (filters, sort order, open panels: `VIEW` in data.js) are per device in localStorage `sr_sales_view`, never shared.
  - Backups: table `sales_snapshots`, newest 40.
  - localStorage: cache `sr_dashboard_v2` (instant paint only), unsaved rows `sr_pending_rows`.
  - Old Firebase (`sales-dashboard-90e7f`, `dashboard/data` + 40 snapshots in `dashboard/history`) is no longer read or written by the app, only once by the migration. Keep it as a backup. Its rules allow unauthenticated read and write: never test against it.
  - Testing: 2-device test with a fake Supabase (Playwright, `window.__SR_SALES_SB` and `window.__SR_SALES_FIREBASE` test hooks), never against the real database.

## Sales save logic (fixed in 1105c)
Problem: dials and pipeline did not stay saved on the live site after refresh. Causes found and fixed:
- Whole 1.6MB document was written on every change and the history prune downloaded 66MB. Now only changed top-level keys are sent with `update()` (about 8KB), and the prune uses a shallow REST key list.
- If a save failed, the next load let the old server copy overwrite local edits. Now `sr_pending` marks unsaved edits and they are restored on top of the server copy at load.
- Added a visible status chip `#sr-savestat` in the Sales header: "Saved HH:MM:SS", "Saving...", "NOT SAVED: <reason>", or "waiting for connection".
Main functions in sales/index.html: `componentDidUpdate` (builds the save payload), `_writeNow`, `_partsOf`, `_saveStat`, `_saveFailed`, `_maybeSnapshot`, `_initFirebase`, `_startRealtimeListener`. Writes are gated on `_fbLoaded`. A shrink guard sets `syncBlocked` if a change would remove most data.
If saving fails again, ask Matt for the chip text and the browser console error before changing code.

## History
- 1104k to 1104z: earlier dashboard work.
- 1105a: mission right-click menu.
- 1105b: Overview constellation hub (live).
- 1105c: Sales save fix and stay-on-page after refresh. Committed locally as f0b69a2. Matt pushes it.
- 1105d: Sales moved from Firebase to Supabase (`sales_rows`), saved row by row with live merge between devices. Needs the "Sales page data (build 1105d)" SQL from supabase/schema.sql run in Supabase BEFORE the push. The first device to open Sales after the push copies the Firebase data once.
- 1105e: hide the second "Powered by Netlify" badge inside the Sales iframe (CSS on `#nl-badge-frame`, `#nl-hud-frame` in sales/index.html). Netlify injects the badge on every HTML page on the free plan.
- 1105f: phone layout (up to 860px wide). Menu becomes a bottom tab bar, slim sticky top bar with icon buttons, task rows show the full title with client underneath, client list as 2-line rows, 16px form fields (no iPhone zoom), tabs scroll sideways, no sideways page scroll. All in the "Phone layout (1105f)" block at the end of styles.css, plus the narrow-screen menu block. Desktop unchanged.
- 1105g: pipeline stages renamed on screen only (`Component.STAGE_NAMES` in sales/index.html): Intro Call Booked, No-show / Cancelled, Booking Proposal Call, Proposal Call Booked. Saved stage values unchanged. Closed Won now before Closed Lost.
- 1105h: "Cancelled / Re-book" split into 2 board columns, No-show and Cancelled. Same saved stage; the column comes from `_isNoShowCard` (callOutcome noShow/unknown, else last attendance event). `_moveToCol` handles drags and the `__noshow` dropdown choice; moving between the 2 relabels the latest attendance entry instead of adding one.
- 1105i: deal value locked until Proposal Call Booked (`Component.VALUE_STAGES`: Sales Call Booked, In Negotiation, Closed Won, Closed Lost; only for the pipeline group). Locked values are hidden and left out of all $ totals, never deleted. `crmUpdateLead` ignores value edits while locked.
- 1105j: Recycle button ("♻ Recycle · reach out again in 3 months") in the card panel and lead detail. Pop-up (`rcPrompt`, `_openRecycle`, `_recycleLead`) asks reason (`Component.RECYCLE_REASONS`, preset from no-show/cancel counts and stage), note and date (default +3 months, chips 1/3/6). Moves the lead from pipeline to recycle, keeps all fields, saves `lostStage`, `lostAt`, `recycleReason`, `recycleNote`, `nextContactDate`, and an activity line. Shows in the call-out box on that date.
- 1105k: Not a fit has its own CRM list. The "Not a fit" buttons open the Recycle pop-up in `mode: 'notfit'` (reasons `Component.NOT_FIT_REASONS`, note, no date). The lead moves to the recycle group with `notFit: true`, `notFitReason`, `notFitNote`, `notFitDate`, `lostAt`, no `nextContactDate`. Hidden from the Recycle list, call-out box and daily tasks; shown under "Not a fit" in the CRM rail (`buildCrmB`). Stays in recycle data so KPIs keep counting the call. Old cards marked not a fit before 1105k stay as Closed Lost.
- 1105l: attendance log section removed from the card panel and both lead detail views (screen only). Entries are still made automatically on No-show / Cancelled moves and still count in KPIs; saved data untouched.
- 1105m: new pipeline design. Top bar (Pipeline, month, value, + Add lead), one "Call outcome needed" banner per overdue call, glass cards (name, value, company, contact, channel · region · owner, status footer). Click a card for the pop-up (`pc` in the template, `_pcInfo`, `_pcTimeline`): stage pill, Activity/Notes tabs, main action (Set new call date via `_rebookLead`, Proposal call booked, Mark as won), Recycle / Not a fit / Delete. Edit mode works on a draft (`pcEdit`), nothing saves until Save changes. Limits (`Component.LIMITS`): 2 no-shows, 3 cancels, 10 days in Booking Proposal Call turn the card red with Recycle / Snooze 3 days. New optional fields only: `stageSince` (set on stage change), `limitSnoozeUntil`. Styles: "1105m" block (`.pc-*`) at the top of sales/index.html.
- 1105n: card pop-up polish (custom SVG line icons, click email/phone to copy, smaller), Add lead pop-up in the same style (`ncVias`), Not a fit button on every CRM lead (`_notFit(rid, id, group)`; Leads move to Recycle with `notFit`, `notFitFrom`), pipeline month shows whole weeks Mon to Sun (`_wk` in the board builder), "Cold call metrics" panel on Goals & KPIs with Month or Date range (`_coldFunnel`, `_buildColdMetrics`, view state `kpiRange` never saved). Fix: `_callResult` no longer counts a proposal no-show as an intro no-show, and counts the intro as held once the proposal stage is reached.
- 1105o: removed the "need re-book" chip, new month switch (chevrons, label with week range, This month button, slide animation via view state `pipeAnim`), compact Add lead pop-up (`.pc-compact`), Goals & KPIs page redesign (`_buildKpiV2`, `.kg-*` CSS): Goal / KPIs bring / Closed / Calls ahead bar, Since date (view state `kpiSince`, default 1st of month), Cold calls and Email cards with progress to KPI, result, KPI stepper and pen to type over (`kpiOverrides['since:<date>']`). `_funnel(s, start, end, chan)` works for both channels. New plan keys `i2p`, `pns`, `pclose` (intro no-show uses `ins`, else 100 - show).
- 1105p: CRM open card per list (`_buildCrmCard`, template "CRM OPEN CARD", global): Lead (attempts, Log a call attempt), Recycle (reach-out date, bar, lost-at box, Book intro call again via `_ccBookIntro`, Push back 1 month), Nurture (next touch, Cold/Warm/Hot, Log touch +2 weeks), Not a fit (reason box, Move to Recycle or Leads, Delete). Edit draft `ccEdit`. Old dock and lead modal removed. Pipeline leads opened anywhere show the pipeline pop-up (moved global, componentDidUpdate turns `crmLeadDetail` group pipeline into `pipelineMenu`). In Negotiation turns red at 10 days. Closed Lost now saves `lostStage`/`lostAt`; "Where leads were lost" table on Goals & KPIs (`_lostBreakdown`). Button in the CRM to flag old Closed Lost "Not a fit after discovery" Recycle copies as not a fit (`_migrateOldNotFit`, only sets fields). `_chanModel` uses the 7 KPI steps (Overview lanes 8 boxes, Revenue uses pass rates). Positive email replies: Apollo contacts get `positiveDate`; booked email cards count as positive.
- 1105q: frosted glass look (translucent panels with blur over a soft background; "1105q" blocks at the end of styles.css and before the 1105p block in sales/index.html). Left nav in 3 labelled groups (Workspace, Growth, Operations) inside `.sr-ngrps`, battlefronts fold under Overview and clients under Clients (`sr_navfronts`, `sr_navclients`). Clients get icons (`SR.clientIcons`, `SR.ClientMark` in ui.js; `c.icon` overrides). Bell removed: notifications open from the avatar menu or Quick actions. Search is a small top bar widget with ⌘K that opens the Quick actions window (`SR.Palette`). Sales accordions: Goals & KPIs channel cards with summary, stage labels (Outreach, Intro call, Proposal and close), lost breakdown and notes folded (`kgFold`); CRM lists ordered Leads, Pipeline, Nurture, Recycle, Not a fit, each foldable, empty ones closed (`crmFold`); rail shows Lists before Region, totals folded. `kgFold` and `crmFold` are per-device view keys in `VIEW` (data.js).
- 1105r: fold arrows removed from the left nav. Battlefronts under Overview and clients under Clients always show.
- 1105s: Goals & KPIs side by side again: Cold calls and Email in 2 columns, "Where leads were lost" and "How these numbers work" as a pair below (1 column on narrow screens).
- 1105t: guide line next to nav sub-lists (`.sr-nsub`) removed.
- 1105u: Goals & KPIs: "How these numbers work" removed from the screen (`kvNote` text still built, unused). "Where leads were lost" is always open, full width at the bottom.
- 1105v: nav list scrollbar hidden (`.sr-ngrps`), still scrolls.
- 1105w: background glow is neutral grey (no blue or purple; `--amb` in styles.css and sales/index.html). Battlefronts in the nav show grey icons instead of colour squares (`SR.frontIcon`, `SR.FrontMark` in ui.js; name keywords, `f.icon` overrides). Overview hub planets keep their colours.
- 1105x: right-click menus (`.ctx`, `.sr-navmenu`) are solid, not glass.
- 1105y: Sales screen fills the width next to the menu: `.sr-main.on-sales` padding 12-14px on desktop, inner Sales page padding 18px in embed mode.
- 1105z: fix for 1105y: the top bar still stretched 64px into the removed padding, so the page scrolled sideways and the menu was cut off. `.sr-top` margins now match the Sales padding. If main padding changes, change `.sr-top` margins with it.
- 1106a: Sales redesign. Pill tab bar with red badges (`.sv-nav`, `navCls`; Email = new replies, Cold calling = Call Out Box due today incl. overdue, Pipeline = calls needing an outcome); Sync Apollo + last sync on the right when on Email. Overview: glass lanes with a bar under each row (`.ov-*`) and a Closed won card (`.ov-won`) that lifts, shines, spins its medal ring and pops sparks on hover. Email: 2 columns, Apollo campaign cards with reply-rate bar (full bar = 12.5%) and totals, period card with This week/month/Last month/All time switch, compact replies list (`.em-*`); API key moved into Filters. Cold calling: sub-tabs Weekly tracker | Call Out Box (view key `callSub` in `VIEW`). Call Out Box (`.cb-*`, `cbGroups`, `cbViewTabs`, `cbS`): Today (overdue rolls into Today, one list), This week, Later, No date; cards open a bottom sheet with the same call flow (`mkCard`, `_cbSave`). Objective labels renamed on screen only (Book intro call, Re-book intro call, Book proposal call, Book intro call again). All in the "1106a" CSS block in sales/index.html. Saved data untouched.
- 1106b: Call Out Box is its own Sales tab (`activeTab: 'callout'`, between Cold calling and Pipeline, badge = due today incl. overdue); pin-default button, channel filter and follow-up text removed (channel fixed to all). Open full details closes the bottom sheet. Backups button removed from the Sales tab bar. Overview: one glass control for Month/Week and arrows (`.ov-per`, `ovPrev`, `ovNext`, `ovPerLabel`). Closed won uses the menu icon style (grey tinted square, `.ov-medal`). Blue fills (active chips, Save buttons) use `--s-fill` #142C49 with light text; blue text keeps #8CBBE8.
- 1106c: Desktop nav is a 72px glass icon rail (`rail` in app.js, `.rl-*`/`.rf-*` at the end of styles.css; phones under 861px keep the old sidebar and bottom bar). Rail: logo, Home, Battlefronts, Sales (red badge = Call Out Box due today, sent by the Sales iframe as `{sr:'badge'}`, cached in `sr_salesbadge`), Clients, Finance, Drive, avatar (opens the top bar account menu). Battlefronts and Clients open a 300px flyout (Overview / fronts / + New battlefront; Find a client, All clients, clients with red overdue or yellow due-today dot and open task count, + Onboard client). Picking closes it; pin docks it and the page shifts (`sr_railpin`); same icon or Esc closes. Pies use square-root slice sizes with hairline gaps. Apollo campaigns are 1-line rows (`.em-seq` grid, 1106c block).
- 1106d: Card edit pop-ups wider and shorter (`.pc-modal:has(.pc-etitle)` 780px, `.pc-g4`, `.pc-ccg`), Save shows without scrolling. Pipeline board has a "Not a fit" column after Closed Lost (recycle leads with `notFit`, by `notFitDate` month; dropping a card or the move menu opens the Not a fit pop-up via `_notFit`). Sales root wrapper is `.sv-root` (transparent; old attribute selector never matched), `--s-bg` is #141415 dark / #F4F4F1 light like Eclipse. Rail is 60px, flush left, square, z-index 75 (above `.sr-top`), flyout at left 60px; avatar removed, sun/moon theme toggle at the bottom; spacer 60/360 and `dock` math updated ("1106d" block at the end of styles.css). Goals: Cold calls and Email cards always open, "Brings ..." line removed, ☰ on no-show rows opens the no-show review pop-up (`nsReview`).
- 1106e: Desktop menu is a macOS style frosted sidebar: wide 248px (logo, Workspace: Home, Goals; Growth: Sales, Clients; Operations: Finance, Drive; Light/Dark mode and Settings at the bottom) or folded to the 60px rail with flyouts. Hide/show button next to the logo or Cmd/Ctrl + \\ (`sr_navmini`). Goals and Clients have chevrons that fold their inline lists (`sr_navx`, Clients folded by default). New icon set `SR.NavIcon` in ui.js (1.6 stroke). CSS in the "1106e" blocks at the end of styles.css (`.rl-*`). Home: client filter, task search and Workload removed; view and person switches are segmented controls (`.hm-seg`), default view By date (saved `people` falls back to date).
- 1106f: No top bar on desktop: search and account button float top right (`.sr-top` absolute, page name hidden; pages get 58px top room, Sales none). Sales: "Sales" title removed, tab bar see-through and centred (`.sv-nav` 3-column grid, right column keeps 250px for the floating search in embed). Menu order: Home, Goals (no sub list, opens Overview), "Workspace" Sales, Clients, Finance, Drive, "Clients" with all clients listed, then Light mode and Settings; more compact.
- 1106g: Menu 216px and tighter. Sales gets a 56px row on top for the floating search, tabs centred below; Email tab shows a compact "↻ Sync" button (last sync on hover). Overview: Closed won card and the lane footnote removed from the screen. Home: no initials in the person switch, task counts float on the corner (`.hm-who .hm-n`). Bright blue fills (#2C6396, #5A93C9 chips, Eclipse `--primary` default) replaced by navy #142C49 (`--s-fill`); a chosen accent in Settings still wins.
- 1106h: Icons and motion in the Apple manner. Menu and search icons redrawn (original, SF Symbols style: 1.7 rounded stroke plus a soft second layer `.ni-s` that tints on hover and when selected; `SR.NavIcon` in ui.js). Apple's real SF Symbols are licensed for Apple platform apps only, so they are not used. Motion tokens `--spring` (linear() spring, tiny overshoot) and `--ease` in styles.css and sales/index.html; press feedback (scale on :active) on menu, segmented controls, Sales tabs, cards; menu width, chevron, flyout and lists move on the spring; theme icon turns in on swap; pages fade in (`.pg-in`, opacity only, keyed by screen). Segmented controls have one sliding pill (`SR.segInd` for Home `.hm-seg`, `_segInd()` for Sales `.sv-pills`). All off under prefers-reduced-motion.
- 1106i: Clients page refined (`.cl-*` block at the end of styles.css): summary line and "Next task" column removed; header with a light primary "Onboard client" button (`.cl-primary`); one glass toolbar (`.cl-bar`) with view segments, search, health filter segments with dots and counts, and Sort; table on a translucent card (`.cl-card`, scoped `.cl-table .nrow`), soft neutral glow behind the page. Blue glitch fixed: the old navy base palette (`SR.THEMES` in ui.js, `#0B1626` pre-paint in index.html) is now neutral grey, and html/body use `var(--bg)`, so overscroll and non-Notion screens never show navy.
- 1106j: One glass system for Eclipse and Sales ("1106j" blocks at the end of styles.css and in sales/index.html): tokens `--g-surf`, `--g-pop`, `--g-field`, `--g-line`/`--g-line2`, `--g-hi`, `--g-sh`/`--g-shpop`, `--g-blur` (18px, light), `--g-scrim`. Old names (`--glass`, `--card`, `--border`, `--input` on .nt) point at them. Applied to cards, toolbar, fields (soft focus ring), buttons, Search/Quick actions, Finance pop-ups, task panel, onboarding (main now has class `on-<screen>`; onboarding accent is neutral), Sales cards, Goals cards, Call Out Box sheet and the older Sales pop-ups (matched by their serialized inline styles). Pop-ups and menus open on the spring, scrims fade, expanding lists settle in. Pipeline card and its pop-up (`.pc-*`) are untouched on purpose.
- 1106k: Onboard client is a pop-up over the current page (`SR.OnboardModal` in screens.js, `.ob-*` CSS in styles.css, same look as the Sales pipeline pop-up): Client (name, contact, email, market, owner), Project (Google Ads, Meta Ads, SEO), Deal (retainer, setup, start, term, updates). Create opens the new client. Old `onboard` screen redirects to Clients and opens the pop-up. `createClient` never reuses an id. Clients table on phones: 2 lines per client (name and fee, then health and end date), projects hidden.
- Folders `sales-dashboard` and `seo-platform` were removed and merged here. `seo-platform` can be restored with `git clone https://github.com/sarac133/seo-platform.git`. The old standalone sales-dashboard was never in git; this repo's `sales/` is the newer version.

## Testing notes
- Use Playwright (Chromium). Log in on the first screen with name "Matt". Test Sales with `sales/index.html?standalone=1` or through the Sales tab.
- Test Firebase behavior against a temp node, never `dashboard/`. Test offline with `context.set_offline(True)`.
- Check JS with `node --check file.js` before delivering.

## Ideas not built yet
- Recreated standalone sales folder (low value).
- Further Overview hub polish.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost). Then run `$(cat graphify-out/.graphify_python) .claude/graphify_sr.py && graphify cluster-only . --no-label`: graphify cannot see functions inside the `(function (SR) {...})` wrappers in the root .js files, so this add-on adds them. The local git hooks run both after each commit. `.graphifyignore` keeps `.claude/` out of the graph.
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
