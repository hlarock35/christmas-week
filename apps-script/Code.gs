/** @OnlyCurrentDoc */
const DATES = ["12-21", "12-22", "12-23", "12-24", "12-25", "12-26", "12-27", "12-28"];
const ROLES = ["head", "sous", "clean1", "clean2", "dessert", "app"];
const CREW = ["head", "sous", "clean1", "clean2"];
const ROSTER = ["Mom", "Dad", "Garrett", "Rachel", "Erika", "Addison", "Harris", "Chloe"];
const MAX_KEYS = 12;

function tab_(title, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(title);
  if (!sh) {
    sh = ss.insertSheet(title);
    sh.appendRow(header);
    sh.setFrozenRows(1);
  }
  return sh;
}
const signupSheet_ = () => tab_("Signups", ["key", "date", "role", "name", "at"]);
const checkSheet_ = () => tab_("Checks", ["key", "by", "at"]);
const pantrySheet_ = () => tab_("Pantry", ["key", "by", "at"]);

function rows_(sh, cols) {
  const n = sh.getLastRow() - 1;
  return n < 1 ? [] : sh.getRange(2, 1, n, cols).getValues();
}
const iso_ = v => v instanceof Date ? v.toISOString() : String(v);

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function state_(extra) {
  const signups = rows_(signupSheet_(), 5).map(r => ({ date: String(r[1]), role: String(r[2]), name: String(r[3]) }));
  const marks = sh => rows_(sh, 3).map(r => ({ key: String(r[0]), by: String(r[1]), at: iso_(r[2]) }));
  return json_(Object.assign({ ok: true, signups, checks: marks(checkSheet_()), pantry: marks(pantrySheet_()) }, extra || {}));
}

function doGet() {
  return state_();
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function signup_(date, role, name) {
  return withLock_(() => {
    const sh = signupSheet_();
    const rows = rows_(sh, 5);
    const holder = rows.find(r => r[0] === date + "~" + role);
    if (holder) return state_(String(holder[3]) === name ? {} : { ok: false, error: "taken", by: String(holder[3]) });
    if (CREW.includes(role)) {
      const other = rows.find(r => r[1] === date && CREW.includes(String(r[2])) && String(r[3]) === name);
      if (other) return state_({ ok: false, error: "busy", role: String(other[2]) });
    }
    // Leading apostrophe keeps Sheets from turning "12-21" into a date.
    sh.appendRow([date + "~" + role, "'" + date, role, name, new Date()]);
    return state_();
  });
}

function unsign_(date, role, name) {
  return withLock_(() => {
    const sh = signupSheet_();
    const at = rows_(sh, 5).findIndex(r => r[0] === date + "~" + role && String(r[3]) === name);
    if (at >= 0) sh.deleteRow(at + 2);
    return state_();
  });
}

// A row exists only while the item is marked; unmarking deletes it.
function mark_(sh, keys, on, name) {
  return withLock_(() => {
    const existing = rows_(sh, 1).map(r => String(r[0]));
    if (on) {
      keys.filter(k => !existing.includes(k)).forEach(k => sh.appendRow(["'" + k, name, new Date()]));
    } else {
      for (let i = existing.length - 1; i >= 0; i--) if (keys.includes(existing[i])) sh.deleteRow(i + 2);
    }
    return state_();
  });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "bad_request" }); }
  const name = String(req.name || "");
  if (!ROSTER.includes(name)) return json_({ ok: false, error: "bad_request" });

  if (req.action === "signup" || req.action === "unsign") {
    if (!DATES.includes(req.date) || !ROLES.includes(req.role)) return json_({ ok: false, error: "bad_request" });
    return req.action === "signup" ? signup_(req.date, req.role, name) : unsign_(req.date, req.role, name);
  }

  if (req.action === "check" || req.action === "pantry") {
    const keys = Array.isArray(req.keys) ? req.keys.map(String) : [];
    if (!keys.length || keys.length > MAX_KEYS || keys.some(k => !k || k.length > 160)) return json_({ ok: false, error: "bad_request" });
    return mark_(req.action === "check" ? checkSheet_() : pantrySheet_(), keys, req.on === true, name);
  }

  return json_({ ok: false, error: "bad_request" });
}
