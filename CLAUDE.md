# Sarac Ramsay Eclipse

Internal operating dashboard for the Sarac Ramsay marketing/SEO agency. Owner: Matt (Oslo, Europe/Oslo).
Live site: https://saracramsay-os.netlify.app
Repo: github.com/sarac133/sr-platform (private). Netlify site: saracramsay-os. Supabase project: sr-platform.
Build history and the reasons behind past decisions: `docs/HISTORY.md` (read only when needed, never loaded by default).

## Working rules (read first)
- Netlify credits are scarce (about 15 per production deploy). Batch changes, test locally, push ONCE.
- Never lose data. No change may risk deleting or overwriting saved data.
- Edit existing files. Do not create new files, zips or copies unless asked.
- Matt pushes to GitHub himself. Commit locally, then tell him the push command: `git push origin main`.
- Bump the build label on every delivery (1112b, then 1112c...). It is the `?v=` on every file in `public/index.html`, the `?v=` on `sales.css` in `public/sales/index.html`, and the fallback in `public/js/app.js` (`SR.BUILD || '1112b'`). Update all with sed.
- After each delivery add 1 line to the History list in `docs/HISTORY.md`. Do not add history to this file.
- This file describes the app as it is now. When something changes, edit its line here; never append a dated note.
- Writing style with Matt: short, simple language, no em dashes, numerals not words, short paragraphs then bullets, tables for comparisons, answers in chat not documents.
- Show design ideas as images or interactive previews, not text descriptions.
- Commit messages end with: Co-Authored-By: Claude <noreply@anthropic.com>

## Stack
- No build step. React 18 + htm from unpkg, global `window.SR`. Each .js file is wrapped in `(function (SR) {...})`.
- `index.html` lets htm templates use `style="a:b;c:d"` strings (they are split on `;`), so data URLs in styles must be style objects.
- Run locally: `python3 -m http.server 8765 --directory public` in this folder, open http://localhost:8765
- Storage: Supabase when signed in (`SR.store` in data.js), otherwise localStorage (`sr_state_v1`). Supabase config is `window.SR_CONFIG` in index.html (the anon key is public by design; safety is the row level security in `supabase/schema.sql`).
- Hosting: Netlify, publishes only `public/`. Everything in `public/` can be opened by anyone, so notes, SQL and docs stay outside it. Functions in `netlify/functions/`: `apollo.js` (Apollo contacts, signed-in team only) and `gcal-*.js` (Google Calendar connect, sync, callbacks).

## Files
Below, a bare name like ui.js means the file in `public/js/`, `sales/` means `public/sales/`.

| File | What it holds |
|---|---|
| public/index.html | Entry page (with public/manifest.webmanifest for the phone app): theme colour first, splash, fonts, React, Supabase, then the 7 scripts in order |
| public/js/data.js | Fixed data (team, templates, time zones), `SR.store` (Supabase / local), backups, Google Calendar calls, `SR.salesStore` |
| public/js/ui.js | Shared pieces: icons, task list and drawer, menus, command palette, Settings, profile, People panel, backups pane, themes |
| public/js/screens.js | Home and My tasks, Calendar, Clients, client onboarding, Workload |
| public/js/grid.js | Spreadsheet behaviour that runs inside the SEO workspace iframe (only uses what exists there) |
| public/js/screens2.js | Battlefronts and goals (`SR.GL`, `SR.GoalsView`, `SR.GoalForm`), Habits, client page, Finance, Results, Google Ads results, SEO workspace, shared pickers (`SR.Select`, `SR.Sheet`, `SR.DateField`, `SR.NumField`, `SR.Pop`) |
| public/js/drive.js | Drive screen |
| public/js/app.js | App shell: login phase, navigation, routing, shortcuts, undo, permissions |
| public/css/styles.css | All main app styles |
| public/images/ | App icons, logo, background. Phone icon = Glass disc: `apple-touch-icon.png` and `icon-maskable-512.png` fill the whole square (the phone rounds them), `icon-192/512.png` are rounded for computers. The same mark is drawn in `favicon.svg`, `LOGO_SVG` (ui.js), the splash (index.html) and the tab icon of `sales/index.html`: change all together |
| public/sales/index.html | Sales dashboard, its own app shown in an iframe (see Sales) |
| public/sales/sales.css | Sales styles |
| public/sales/support.js | Generated DC runtime for Sales. Its source (`dc-runtime`) is not in this repo: do not edit it |
| supabase/schema.sql | Tables and row level security. Matt runs new SQL blocks himself before the push |
| widgets/eclipse-widgets.js | All iPhone widgets in 1 script for the Scriptable app (tasks, habits, meeting, pipeline, sales, calls, revenue, invoices, mrr, clients, fronts, day; the widget's Parameter picks one). Always dark glass (`glass()`) with a small 3D object in each one, drawn from the real numbers (functions under OBJECTS: card stack, beads, wheels, layers, panels, tubes, calendar page). Red only means late or behind, green only a habit that is done. Not published: it is copied to the phone by hand. `widget_data()` in schema.sql gives it the trimmed data, read only and per role. The numbers are worked out in the script (between MODEL START and MODEL END) with copies of the app's rules for tasks, habits, Sales, Finance, client health and battlefronts: when a rule changes in the app, change it there too |
| netlify/functions/, netlify/lib/ | Server functions and the code they share |
| docs/gads-task-list.md | Google Ads task template written out (the app's copy is in data.js) |

## Screens and navigation
- Menu: Home (and My tasks), Battlefronts (goals of every battlefront, each battlefront page), Habits, Sales, Clients (client page, onboarding pop-up), Finance, Drive. Calendar, Results and the SEO workspace open from inside these.
- Roles can hide pages: a page a role cannot see leaves the menu and sends you Home.
- The open screen is saved in localStorage `sr_screen` (list `SCR` in app.js) and restored on refresh. Opening `sales/index.html` alone redirects to `../?screen=sales` unless `?standalone=1`.
- Shortcuts: `G` then `H/M/S/O` (Home, Home, Sales, Overview), `C` new task, `J/K` move, `X` tick, `E` open, `/` search, `?` help, Cmd/Ctrl+K palette, Cmd/Ctrl+Z undo, Cmd/Ctrl+\ fold the menu.
- Battlefronts page (`SR.GoalsView`): wheel (1 slice per goal, at most 14), then every goal as a list with subgoals and quarters indented. A click opens the goal page: ring, Progress, How we get there (needed calls worked back from the KPIs in Sales), Subgoals, habits, To do (real tasks with `t.goal`). The same view with a `scope` is the Overview tab of a battlefront and the Target tab of a client. New goals and edits use 1 pop-up (`SR.GoalForm`). Money goals only show for people who can see Finance.
- Client page > Account > Billing (`SR.AccountTab`): next invoice on top, then short groups of rows (`.ac-pr`): Still to pay, Paid (newest first, with the total) and Fees. Click a row to edit it. Long groups fold into 1 row. One-off set-ups use the same rows for their parts. Monthly rows make themselves (`SR.billNext` in screens.js): every month up to this one plus 1 unpaid ahead, until the contract ends; a deleted month stays deleted (`A.billSkip`). `SR.canPay` decides who a payment can be logged for.
- Goals are 1 flat list in `SR.uiprefs.goalList` (fields and kinds are written above `SR.GL` in screens2.js). Until the first edit it is read from the old `goals.bf` and `goals.missions`, which stay saved; the first save keeps a copy in `goalsOld`. `GL.save` copies the main goal of each battlefront back to `goals.bf[key].target` for the iPhone widget. `goalHist` keeps 1 value a day for numbers Eclipse only knows for today.

## Design system
- Light and dark themes. Font: Inter everywhere, including Sales. No other font families.
- One glass system for Eclipse and Sales. Tokens: `--g-surf`, `--g-pop`, `--g-field`, `--g-line`/`--g-line2`, `--g-hi`, `--g-sh`/`--g-shpop`, `--g-blur`, `--g-scrim`. Old names (`--glass`, `--card`, `--border`, `--input`) point at them.
- Motion: `--spring` and `--ease`. Pop-ups and menus open on the spring, press feedback on buttons and cards, nothing moves under reduced motion. Shared pieces in ui.js: `SR.fold(selector, fn)` for every row delete (fn removes the data first, then a copy of the row folds shut), `SR.grow(selector, fn)` for every row add (fn adds the data, then each new row opens a gap for itself; undo uses it too), `SR.foldTo(key, open, fn)` for every section that opens and closes (its content sits in 1 element with `data-fb=key`; `<details>` does this by itself), `SR.slideRef(el, index)` (ref on the content under a tab row, slides in from the side of the tab; the Sales tabs do it with `--tdir` and `fadeIn`), `SR.useFlip` (rows glide when a list is sorted), `_foldAnim` and `_growLead` in Sales (the same for its sections and new leads), `SR.morph(selector, fn)` (a pressed card grows into the header of the page fn opens, `.cp-head` or `.fr-head`, and the page opens at its top), `SR.popFrom(document, cards or buttons, pop-up)` (a pop-up grows out of the card or button that opened it, in Eclipse and Sales), `SR.titleIn(document, selector)` (the page title comes in word by word; a copy moves, the real title is never touched), `SR.edgeLight(document, cards)` (the edge of a card lights up where the mouse is: a new kind of card needs its class in the list and in the CSS rule with `--mx`), `SR.swapText(document, selectors)` (status words change with a blur: a new kind of status only needs its class in the list, in ui.js or at the top of `sales/index.html`), `SR.GoBtn` (button for work that takes a moment: spinner while `busy`, then a tick unless `bad`; Sales does the same with the `.go` classes and `_goDone`), `SR.skel(n, class, widths)` (soft placeholder rows in the shape of the real row; the Sales iframe fades over one, shown only when loading is slow, until `_showUp` calls `SR.salesUp`), `SR.pdrag` (lifted row, `.drop-gap` parts the list), `SR.themeWipe` (theme spreads from the button), `SR.calm()` (reduced motion on), `SR.Toasts` (toasts pile up, only the newest offers Undo because it restores a whole snapshot), `SR.swipe` (phone task rows: right = done, left = tomorrow), `SR.fadeMenus(document, selectors)` (every menu, dropdown and picker fades out on close, in Eclipse and Sales: a new kind of menu only needs its class in the list, at its call in ui.js or at the top of `sales/index.html`), `SR.useLift` (drag lift for clients: Lifecycle cards, and table rows under the "My order" sort), `SR.segRef` (ref on a tab row so its underline or pill slides), `.ic-sw` (2 icons, the second shows when the button has `.ok`). The Sales pipeline on phones shrinks and blurs the side columns (`pcDepth` in sales.css, CSS only). `SR.Odo` in screens2.js rolls the digits of the Finance totals and of the revenue chart (`RevCard`, paid money per month against the year before, same numbers as Money in).
- Charts over time use 1 shared chart in screens2.js: `SR.Lines` (solid line with a soft fill for the lead series, dashed for the comparison, hover and arrow keys) under `SR.chartHead` (label, big value, change chip; hovering swaps in that point). Used by `RevCard` and Race. `SR.revIn(el)` draws `RevCard` inside the Sales iframe (top of Sales > Revenue, `.rv-year`), only for people who can see Finance, and copies the chart styles from styles.css. The Sales forecast is its own chart in the same style, in 1 card with the levers and Update MRR (`.rv-plan2`). A lever shows a green mark at the value that reaches the goal and snaps to it while dragged (`_revGoal`, never with the arrow keys).
- Every dropdown uses the frosted pickers (`SR.Select` and friends), never a native select. Tooltips use `data-tip` (native titles do not show).
- CSS: edit the existing rule for a selector. Never add a new block at the end of styles.css to override an older one, and avoid `!important`. Remove styles whose class is no longer used.

## Data rules
- `SR.uiprefs` is synced (Supabase when signed in, else localStorage). View state (open panels, filters, folds) is never saved unless stated.
- Ids are never reused (clients, Sales regions). Deleted defaults never come back. Locked values are hidden, never deleted.
- Supabase tables: tasks, events, notifs, kv, profiles, sales_rows, sales_snapshots, backups, allowed_users, allowed_domains, google_accounts, google_tokens, gcal_links, gcal_channels, widget_keys (hash of each phone's widget key, 1 row per phone).
- Login: only people in `allowed_users` (checked by `is_allowed()`).
- Backups: the first device each day makes backup `YYYY-MM-DD` (newest 30). Restore first makes a "Before restore" backup and only upserts, never deletes. Settings > Backups.
- Old Firebase (`sales-dashboard-90e7f`) is no longer read or written, except the one-time migration. Keep it as a backup and never test against it.

## Sales
- `sales/index.html` runs on the DC runtime (`support.js`): the `<x-dc>` template and one `<script type="text/x-dc">` with `class Component extends DCLogic` hold the whole app, read from the page itself. Styles are in `sales/sales.css`.
- Data lives in Supabase `sales_rows` through `window.parent.SR.salesStore`, cut into rows by path (`SPEC` in data.js; one row per lead, Apollo contact, call week, cbDone entry...). Keys ending `/~` mark containers. Each device sends only the rows it changed, and live updates merge row by row.
- KPIs follow a 1-call sale: 3 outreach KPIs, `ins` (show-up rate) and `cl1` (clients closed out of calls held). Until `cl1` is typed in, it is worked out from the old proposal KPIs `i2p`, `pns` and `pclose`, which stay saved and only drive the forecast of deals already in the proposal stages.
- Email tab: Sync loads the campaigns, then the replies (Full sync is under Filters). Every sync message or error goes in the status chip of the top bar (`emSt`), never inside a card. Which reply is open is never saved.
- View settings (`VIEW` in data.js) are per device in localStorage `sr_sales_view`, never shared. Snapshots: `sales_snapshots`, newest 40. localStorage: cache `sr_dashboard_v2`, unsaved rows `sr_pending_rows`.
- Status text `#sr-savestat` at the right of the Sales tabs shows Saved / Saving / NOT SAVED (red, stays until a retry worked). If saving fails, ask Matt for the chip text and the console error before changing code.

## Testing
- Never test against the real database. Use local mode (no `SR_CONFIG`) or the fake hooks: `window.__SR_SALES_SB`, `window.__SR_SALES_FIREBASE`, `window.__SR_BK_SB`.
- In local mode the first screen asks for a name: type "Matt" and take over Matt's tasks.
- Test Sales with `sales/index.html?standalone=1` or through the Sales tab. Check JS with `node --check public/js/file.js` before delivering.
- After a CSS change, compare every screen before and after (desktop, phone, dark).

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost). Then run `$(cat graphify-out/.graphify_python) .claude/graphify_sr.py && graphify cluster-only . --no-label`: graphify cannot see functions inside the `(function (SR) {...})` wrappers in the `public/js/` files, so this add-on adds them. The local git hooks run both after each commit. `.graphifyignore` keeps `.claude/` out of the graph.
- graphify-out/ is git-ignored (local only). Old dated snapshot folders in it can be deleted.
