/**
 * Rajhans Academy – Google Apps Script backend.
 * Stores staff logins, quiz attempts, progress and floor observations in this Google Sheet.
 * Setup: see SETUP-GUIDE.md. Run setup() once, then Deploy > New deployment > Web app.
 */

const SHEETS = {
  Staff: ["Code", "Name", "Role", "Outlet", "PIN", "Active"],
  Progress: ["Code", "Name", "Role", "Outlet", "Steps Passed", "Level", "XP", "Streak", "Last Active", "Average %", "Steps JSON", "Observation JSON"],
  Attempts: ["Timestamp", "Code", "Name", "Outlet", "Step", "Title", "Score", "Total", "Percent", "Passed", "XP", "Streak", "Level", "Missed Items"],
  Observations: ["Timestamp", "Staff Code", "Staff Name", "Observed By", "Score", "Total", "Pass", "Items Done"]
};
const TOTAL_STEPS = 21;

/** Run once from the editor: creates the tabs with headers and one sample manager. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(SHEETS[name]);
      sh.getRange(1, 1, 1, SHEETS[name].length).setFontWeight("bold").setBackground("#5c1f2b").setFontColor("#ffffff");
      sh.setFrozenRows(1);
    }
  });
  const staff = ss.getSheetByName("Staff");
  staff.getRange("A:A").setNumberFormat("@");
  staff.getRange("E:E").setNumberFormat("@");
  if (staff.getLastRow() === 1) staff.appendRow(["MGR01", "Restaurant Manager", "Manager", "Enjoy Restaurant", "1234", "Yes"]);
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const me = auth_(req.code, req.pin);
    let out;
    switch (req.action) {
      case "login": out = { user: publicUser_(me), progress: readProgress_(me.code) }; break;
      case "progress": out = { progress: readProgress_(me.code) }; break;
      case "attempt": out = saveAttempt_(me, req); break;
      case "dashboard": requireManager_(me); out = dashboard_(); break;
      case "observe": requireManager_(me); out = observe_(me, req); break;
      default: throw new Error("Unknown action");
    }
    return json_(Object.assign({ ok: true }, out));
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doGet() {
  return json_({ ok: true, app: "Rajhans Academy", time: new Date().toISOString() });
}

/* ---------- helpers ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(n) { return SpreadsheetApp.getActive().getSheetByName(n); }
function rows_(n) {
  const v = sheet_(n).getDataRange().getValues();
  const h = v.shift();
  return v.map((r, i) => { const o = { _row: i + 2 }; h.forEach((k, j) => o[k] = r[j]); return o; });
}
function publicUser_(u) { return { code: u.code, name: u.name, role: u.role, outlet: u.outlet }; }
function requireManager_(u) { if (!/manager|trainer|admin/i.test(u.role)) throw new Error("Only managers can open this."); }

function auth_(code, pin) {
  code = String(code || "").trim().toUpperCase();
  pin = String(pin || "").trim();
  if (!code || !pin) throw new Error("Enter your employee code and PIN.");
  const s = rows_("Staff").find(r => String(r.Code).trim().toUpperCase() === code);
  if (!s || String(s.PIN).trim() !== pin) throw new Error("Wrong employee code or PIN.");
  if (/^(no|n|false|inactive)$/i.test(String(s.Active).trim())) throw new Error("This login is not active. Contact your manager.");
  return { code: code, name: s.Name, role: s.Role || "Steward", outlet: s.Outlet || "Enjoy Restaurant" };
}

function progressRow_(code) { return rows_("Progress").find(r => String(r.Code).toUpperCase() === code); }

function readProgress_(code) {
  const p = progressRow_(code);
  if (!p) return null;
  let steps = {}, obs = null;
  try { steps = JSON.parse(p["Steps JSON"] || "{}"); } catch (e) {}
  try { obs = p["Observation JSON"] ? JSON.parse(p["Observation JSON"]) : null; } catch (e) {}
  return { steps: steps, xp: Number(p.XP) || 0, obs: obs };
}

function levelOf_(steps, obs) {
  const ok = id => steps[id] && steps[id].passed;
  if (ok("final") && obs && obs.pass) return "Gold";
  if (ok("final")) return "Silver";
  if (ok("t1") && ok("t2")) return "Bronze";
  return "Trainee";
}

function writeProgress_(u, steps, extra) {
  const sh = sheet_("Progress");
  const p = progressRow_(u.code);
  let obs = null;
  if (p && p["Observation JSON"]) { try { obs = JSON.parse(p["Observation JSON"]); } catch (e) {} }
  if (extra.obs) obs = extra.obs;
  const passedN = Object.keys(steps).filter(k => steps[k].passed).length;
  const bests = Object.keys(steps).map(k => Number(steps[k].best) || 0);
  const avg = bests.length ? Math.round(bests.reduce((a, b) => a + b, 0) / bests.length) : "";
  const row = [u.code, u.name, u.role, u.outlet, passedN, levelOf_(steps, obs),
    extra.xp != null ? extra.xp : (p ? p.XP : 0), extra.streak != null ? extra.streak : (p ? p.Streak : 0),
    extra.active || (p ? p["Last Active"] : ""), avg, JSON.stringify(steps), obs ? JSON.stringify(obs) : ""];
  if (p) sh.getRange(p._row, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

function saveAttempt_(u, a) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const now = new Date();
    sheet_("Attempts").appendRow([now, u.code, u.name, u.outlet, a.step, a.title, a.score, a.total, a.pct, a.passed ? "Yes" : "No", a.xp, a.streak, a.level, a.missed || ""]);
    const cur = readProgress_(u.code);
    const steps = cur ? cur.steps : {};
    const st = steps[a.step] || { best: 0, passed: false, tries: 0 };
    st.tries = (st.tries || 0) + 1;
    st.best = Math.max(Number(st.best) || 0, Number(a.pct) || 0);
    st.passed = !!(st.passed || a.passed);
    st.at = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd");
    steps[a.step] = st;
    writeProgress_(u, steps, { xp: Math.max(Number(a.xp) || 0, cur ? cur.xp : 0), streak: a.streak, active: st.at });
    return { saved: true };
  } finally { lock.releaseLock(); }
}

function observe_(mgr, req) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const code = String(req.staff || "").toUpperCase();
    const s = rows_("Staff").find(r => String(r.Code).toUpperCase() === code);
    if (!s) throw new Error("Staff member not found.");
    const now = new Date();
    sheet_("Observations").appendRow([now, code, s.Name, mgr.name + " (" + mgr.code + ")", req.score, req.total, req.pass ? "Yes" : "No", req.items || ""]);
    const u = { code: code, name: s.Name, role: s.Role, outlet: s.Outlet };
    const cur = readProgress_(code);
    writeProgress_(u, cur ? cur.steps : {}, { obs: { pass: !!req.pass, score: req.score, date: Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd"), by: mgr.name } });
    return { saved: true };
  } finally { lock.releaseLock(); }
}

function dashboard_() {
  const tz = Session.getScriptTimeZone();
  const today = new Date();
  const prog = {};
  rows_("Progress").forEach(p => prog[String(p.Code).toUpperCase()] = p);
  const staff = rows_("Staff").filter(s => !/^(no|n|false|inactive)$/i.test(String(s.Active).trim())).map(s => {
    const code = String(s.Code).toUpperCase(), p = prog[code];
    const last = p && p["Last Active"] ? (p["Last Active"] instanceof Date ? Utilities.formatDate(p["Last Active"], tz, "yyyy-MM-dd") : String(p["Last Active"])) : "";
    const days = last ? Math.floor((today - new Date(last + "T12:00:00")) / 86400000) : 999;
    return { code: code, name: s.Name, role: s.Role, outlet: s.Outlet, stepsPassed: p ? Number(p["Steps Passed"]) || 0 : 0,
      level: p ? p.Level || "Trainee" : "Trainee", avg: p && p["Average %"] !== "" ? Number(p["Average %"]) : null,
      last: last, behind: days >= 3 && !(p && Number(p["Steps Passed"]) >= TOTAL_STEPS) };
  }).sort((a, b) => b.stepsPassed - a.stepsPassed);
  const miss = {};
  rows_("Attempts").forEach(a => String(a["Missed Items"] || "").split(",").map(x => x.trim()).filter(String).forEach(n => miss[n] = (miss[n] || 0) + 1));
  const weak = Object.keys(miss).map(n => ({ name: n, n: miss[n] })).sort((a, b) => b.n - a.n).slice(0, 10);
  return { staff: staff, weak: weak, updated: Utilities.formatDate(today, tz, "d MMM yyyy, h:mm a") };
}
