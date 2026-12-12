# Christmas Week

Phone page the family uses for Christmas week at Mom and Dad's (Dec 21–28, 2026): who's cooking and cleaning each night, dessert/appetizer sign-ups, and shared grocery check-offs. Same stack as `../sippathon`.

- `docs/index.html`: the whole front end, self-contained, served by GitHub Pages from `/docs`. `SCRIPT_URL` at the top of the script points at the deployed Apps Script `/exec`. Empty = preview mode: a localStorage mock (`mock` object, key `cw.mock`) that mirrors Code.gs.
- `apps-script/Code.gs`: bound to the "Christmas Week" Google Sheet. `doGet` returns `{signups, checks, pantry}`. `doPost` actions are `signup`/`unsign` `{date, role, name}` and `check`/`pantry` `{keys[], on, name}`. A name must be in `ROSTER`, a date in `DATES` and a role in `ROLES`, or the request gets `bad_request`.
- Rules: one holder per slot (`taken`). One crew role (head, sous, clean1, clean2) per person per night (`busy`). Dessert and app stack. You can only unsign yourself. Check and pantry rows exist only while marked.
- The menu and grocery lists are hardcoded in `MEALS`, transcribed from Addison's `Christmas_Week_Menu.docx`. Item keys: `<date>|<slug>` for buy items, a bare `<slug>` for pantry items (shared across meals). The whole-week list merges identical item names per section, and checking that row checks every meal's key.
- Attendance is in `PEOPLE` (`from`/`to` are dinner dates, `late` = arrives after dinner that night). Diners are derived from attendance, so there are no diner slots. If someone's dates change, edit `PEOPLE` and `ROSTER` in Code.gs together.
- POSTs send JSON with no content-type header, which keeps them simple CORS requests that Apps Script can serve. After editing Code.gs, redeploy a new version or `/exec` keeps serving the old code.
- UI: an editorial "service sheet" look (Newsreader serif plus the system sans, hairline rules, one cranberry accent, no emoji, pills or shadows). Harris rejected the first emoji-heavy version as looking "super AI", so keep it that way. Tabs: Overview (week stats, arrivals in `MOVES`, expandable nights tracked in `expanded`), Day, Market, My station. Role names use the kitchen brigade: Head chef, Sous chef, Plongeur (dishes), Garde manger (appetizer), Pâtissier (dessert).
- Verify: parse the inline scripts with `new Function()`, then drive the page in headless Chrome over CDP at 390px wide.
