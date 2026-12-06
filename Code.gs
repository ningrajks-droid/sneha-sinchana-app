/* =====================================================================
   Sneha Sinchana — Google Apps Script backend  (v8: server-side login & permissions)

   Free services only: Google Sheets (database) + Google Drive (backups)
   + Ably free plan (optional real-time push; without it the app checks every 30 s).

   Script Properties (Apps Script > Project Settings > Script Properties):
     SYNC_KEY       = long secret phrase, 24+ characters. Lives ONLY here. Nobody types it in the app.
     ADMIN_PIN      = 6 digits. First PIN of the Super Admin (used once, when the database is empty).
     ABLY_KEY_NAME  = (optional) Ably API key name  e.g. appId.keyId
     ABLY_SECRET    = (optional) Ably API key secret
   SPREADSHEET_ID / BACKUP_FOLDER_ID are created automatically.

   Who can do what (checked HERE, on the server, on every request):
     Login            : Super Admin -> "Super Admin" + admin PIN.  Everyone else (Director, Kajanji,
                        Admin, Member) -> own mobile number + own PIN.
     Save / commit    : Super Admin, Kajanji, Admin only. Ordinary members and Directors are read-only.
     Backup / Restore : Super Admin ONLY (Kajanji / Admin / Director cannot).
     Money data       : when a Kajanji exists (and is not marked absent), ordinary Admins cannot change ledger/payments - the server ignores it.
     PIN rules        : exactly 6 digits and not a weak PIN (111111, 123456, 000000, 121212 ...).
     Users, roles, PINs: only the Super Admin can add/remove users, change roles or set PINs.
   Credentials (salt/hash) and recovery codes never leave this server.
   ===================================================================== */

var TZ_ = 'Asia/Kolkata';
var CHANNEL_ = 'sneha-default';
var SESSION_MS_ = 12 * 60 * 60 * 1000;     // login stays valid for 12 hours
var CHUNK_ = 40000;                        // a Google Sheets cell holds at most 50,000 characters

/* ---------- small helpers ---------- */
function props_() { return PropertiesService.getScriptProperties(); }
function secret_() {
  var k = props_().getProperty('SYNC_KEY');
  if (!k || String(k).length < 24) throw E_('setup', 'SYNC_KEY Script Property ಇಲ್ಲ ಅಥವಾ 24 ಅಕ್ಷರಕ್ಕಿಂತ ಕಡಿಮೆ ಇದೆ.');
  return String(k);
}
function E_(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
function fail_(code, msg, extra) { var o = { ok: false, error: code, message: msg || '' }; if (extra) for (var k in extra) o[k] = extra[k]; return o; }
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v) { return String(v || '').replace(/\D/g, '').slice(-10); }
function today_() { return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd'); }
function rid_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 12); }
function clone_(o) { return JSON.parse(JSON.stringify(o)); }
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join(''); }
// same scheme the app always used: SHA-256 of  salt|pin  (so old backup files keep working)
function hash_(pin, salt) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(salt) + '|' + String(pin), Utilities.Charset.UTF_8)); }
function same_(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function okPin_(p) { return /^\d{6}$/.test(String(p || '')); }
// weak PINs: same digit, straight runs (123456 / 654321 / 012345), repeats (121212 / 123123), mirror (123321), common ones
function weakPin_(p) {
  p = String(p || ''); if (!/^\d{6}$/.test(p)) return false;
  var d = p.split('').map(Number), i, up = true, down = true, same = true;
  for (i = 1; i < 6; i++) {
    if (d[i] !== d[i - 1]) same = false;
    if (d[i] !== (d[i - 1] + 1) % 10) up = false;
    if (d[i] !== (d[i - 1] + 9) % 10) down = false;
  }
  if (same || up || down) return true;
  if (p.slice(0, 2) === p.slice(2, 4) && p.slice(2, 4) === p.slice(4, 6)) return true;   // 121212
  if (p.slice(0, 3) === p.slice(3, 6)) return true;                                       // 123123
  if (p.slice(0, 3) === p.slice(3, 6).split('').reverse().join('')) return true;         // 123321
  return ['112233', '159753', '147258', '258369', '123789', '789456', '987123', '100000', '000001', '102030', '121314', '520520', '143143', '007007', '696969', '786786', '112211', '223344'].indexOf(p) >= 0;
}
function strongPin_(p) { return okPin_(p) && !weakPin_(p); }
var WEAKMSG_ = 'ಈ PIN ತುಂಬಾ ಸುಲಭ (ಉದಾ: 111111, 123456, 000000, 121212). ಬೇರೆ 6 ಅಂಕಿಯ PIN ಆರಿಸಿ.';

/* ---------- signed login tokens (HMAC with SYNC_KEY) ---------- */
function mac_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret_())); }
function mkToken_(u) {
  var p = Utilities.base64EncodeWebSafe(JSON.stringify({ m: u.mobile, v: u.ver || 1, e: Date.now() + SESSION_MS_ }), Utilities.Charset.UTF_8);
  return p + '.' + mac_(p);
}
function readToken_(t) {
  t = String(t || ''); var i = t.indexOf('.'); if (i < 1) return null;
  var p = t.slice(0, i), sig = t.slice(i + 1);
  if (!same_(sig, mac_(p))) return null;
  var o; try { o = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p)).getDataAsString('UTF-8')); } catch (e) { return null; }
  if (!o || !o.m || !(Number(o.e) >= Date.now())) return null;
  return o;
}

/* ---------- brute-force protection: 5 wrong tries -> 10 minutes lock ---------- */
function cacheId_(id) { return String(id).replace(/[^A-Za-z0-9_]/g, '_').slice(0, 60); }
function isLocked_(id) { return !!CacheService.getScriptCache().get('lk_' + cacheId_(id)); }
function noteFail_(id) {
  var c = CacheService.getScriptCache(), k = 'fc_' + cacheId_(id), n = Number(c.get(k) || 0) + 1;
  if (n >= 5) { c.put('lk_' + cacheId_(id), '1', 600); c.remove(k); } else c.put(k, String(n), 600);
}
function clearFail_(id) { CacheService.getScriptCache().remove('fc_' + cacheId_(id)); }

/* ---------- Google Sheet database (one tab, JSON in chunks) ---------- */
function db_() {
  var p = props_(), id = p.getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.create('Sneha Sinchana Cloud Database'); p.setProperty('SPREADSHEET_ID', ss.getId()); return ss;
}
function tab_() { var ss = db_(), sh = ss.getSheetByName('default'); if (!sh) sh = ss.insertSheet('default'); return sh; }
function readHead_() { var sh = tab_(), h = sh.getRange(1, 1, 1, 2).getValues()[0]; return { revision: Number(h[0]) || 0, commitId: String(h[1] || '') }; }
function read_() {
  var sh = tab_(), last = sh.getLastRow(), head = readHead_();
  if (last < 2) return { revision: head.revision, commitId: head.commitId, data: null };
  var parts = sh.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0] || ''); });
  var data = JSON.parse(parts.join(''));
  return { revision: head.revision, commitId: head.commitId, data: data };
}
function write_(revision, commitId, data) {
  var sh = tab_(), raw = JSON.stringify(data), rows = [];
  for (var i = 0; i < raw.length; i += CHUNK_) rows.push([raw.slice(i, i + CHUNK_)]);
  if (!rows.length) rows = [['null']];
  sh.clearContents();
  sh.getRange(1, 1, 1, 2).setValues([[revision, commitId || '']]);
  sh.getRange(2, 1, rows.length, 1).setValues(rows);
  sh.setFrozenRows(1);
}

/* ---------- initial data (Super Admin only) ---------- */
function adminPin_() {
  var p = props_().getProperty('ADMIN_PIN');
  if (!okPin_(p)) throw E_('setup', 'ADMIN_PIN Script Property (6 ಅಂಕಿ) ಹೊಂದಿಸಿ.');
  if (weakPin_(p)) throw E_('weakpin', 'ADMIN_PIN ತುಂಬಾ ಸುಲಭ. ' + WEAKMSG_);
  return String(p);
}
function ownerRecord_(pin, ver) {
  var salt = rid_();
  return { mobile: 'SUPERADMIN', username: 'Super Admin', name: 'Super Admin', role: 'ADMIN', owner: true, systemOwner: true, salt: salt, hash: hash_(pin, salt), ver: ver || 1, status: 'ACTIVE', defaultCredSet: true, ownerLoginInitialized: true };
}
function seed_() {
  return { users: [ownerRecord_(adminPin_(), 1)], members: [], entries: [], settings: { monthly: 1000, rate: 1.5 }, groupNameKn: 'ಸ್ನೇಹ ಸಿಂಚನ', groupNameEn: 'Sneha Sinchana', recovery: {} };
}
function loadState_() {
  var s = read_();
  if (!s.data) { s.data = seed_(); s.fresh = true; }
  if (!s.data.users) s.data.users = [];
  if (!s.data.recovery) s.data.recovery = {};
  return s;
}
function persistFresh_(s) { // first ever login: store the seed so the revision counter starts
  if (!s.fresh) return;
  s.revision = Math.max(1, s.revision + 1); s.commitId = 'SEED';
  write_(s.revision, s.commitId, s.data); s.fresh = false;
}

/* ---------- users & roles ---------- */
function findByMobile_(users, mobile) { for (var i = 0; i < users.length; i++) if (users[i].mobile === mobile) return users[i]; return null; }
function authUser_(token, data) {
  var t = readToken_(token); if (!t) return null;
  var u = findByMobile_(data.users || [], t.m);
  if (!u || u.status !== 'ACTIVE' || !u.hash) return null;
  if ((u.ver || 1) !== t.v) return null;
  return u;
}
function isDirector_(u, data) {
  if (!u || !u.memberId) return false;
  var d = today_();
  var act = (data.posts || []).filter(function (p) {
    var title = [p.key || '', p.title || '', p.titleKn || '', p.titleEn || ''].join(' ');
    var dir = (p.key === 'Director' || /director|ನಿರ್ದೇಶಕ/i.test(title));
    return dir && (!p.start || p.start <= d) && (!p.end || p.end >= d);
  }).sort(function (a, b) { return String(b.start || '').localeCompare(String(a.start || '')); });
  return !!(act[0] && act[0].memberId === u.memberId);
}
function canBackup_(u, data) { return !!(u && u.owner); }   // Backup / Restore / Export: Super Admin ONLY
function meOf_(u, data) {
  return { mobile: u.mobile, name: u.owner ? 'Super Admin' : u.name, role: u.role, owner: !!u.owner, kajanji: !!(u.kajanji && u.role === 'ADMIN'), memberId: u.memberId || '', canBackup: canBackup_(u, data) };
}
// what clients may see: no salts, hashes, session versions or recovery codes
function publicData_(data) {
  var d = clone_(data);
  (d.users || []).forEach(function (u) { delete u.salt; delete u.hash; delete u.ver; delete u.setPin; });
  d.recovery = {};
  return d;
}
function adminCount_(users) { return users.filter(function (u) { return u.role === 'ADMIN' && !u.owner && u.status === 'ACTIVE'; }).length; }
function adminMax_(members) { return Math.floor(members.filter(function (m) { return m.status === 'ACTIVE'; }).length * 0.3); }

function matchStored_(stored, u) {
  var i;
  if (u.mobile === 'SUPERADMIN' || u.owner || u.systemOwner) { for (i = 0; i < stored.length; i++) if (stored[i].owner) return stored[i]; }
  if (u.memberId) { for (i = 0; i < stored.length; i++) if (stored[i].memberId && stored[i].memberId === u.memberId && !stored[i].owner) return stored[i]; }
  for (i = 0; i < stored.length; i++) if (stored[i].mobile === clean_(u.mobile) && !stored[i].owner) return stored[i];
  return null;
}
function credOk_(u) { return u && typeof u.salt === 'string' && u.salt && /^[0-9a-f]{64}$/.test(String(u.hash || '')); }

// Super Admin only: build the user list from the app's list. Credentials come from the server's own copy,
// from a new PIN typed by the Super Admin (setPin), or (restore only) from the backup file.
function usersForOwner_(stored, incoming, allowFileCreds) {
  var res = [], seen = {}, ownerDone = false, oldOwner = null, i;
  for (i = 0; i < stored.length; i++) if (stored[i].owner) oldOwner = stored[i];
  (incoming || []).forEach(function (u) {
    if (!u || typeof u !== 'object') return;
    var s = matchStored_(stored, u);
    var isOwnerRec = !!(s && s.owner) || (!oldOwner && (u.owner || u.systemOwner || u.mobile === 'SUPERADMIN'));
    if (isOwnerRec && ownerDone) return;
    var n = {
      mobile: isOwnerRec ? 'SUPERADMIN' : clean_(u.mobile),
      name: isOwnerRec ? 'Super Admin' : String(u.name || '').slice(0, 120),
      role: isOwnerRec ? 'ADMIN' : (u.role === 'ADMIN' ? 'ADMIN' : 'MEMBER'),
      status: isOwnerRec ? 'ACTIVE' : (u.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE')
    };
    if (!isOwnerRec && n.mobile.length !== 10) return;
    if (u.memberId) n.memberId = String(u.memberId);
    if (isOwnerRec) { n.owner = true; n.systemOwner = true; n.username = 'Super Admin'; n.defaultCredSet = true; n.ownerLoginInitialized = true; ownerDone = true; }
    else if (u.kajanji) n.kajanji = true;
    if (seen[n.mobile]) throw E_('dupmobile', 'ಒಂದೇ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಎರಡು ಬಾರಿ ಇದೆ: ' + n.mobile);
    seen[n.mobile] = 1;
    if (u.setPin !== undefined && u.setPin !== null && u.setPin !== '') {
      if (!okPin_(u.setPin)) throw E_('badpin', 'PIN ನಿಖರವಾಗಿ 6 ಅಂಕಿ ಇರಬೇಕು.');
      if (weakPin_(u.setPin)) throw E_('weakpin', WEAKMSG_);
      n.salt = rid_(); n.hash = hash_(u.setPin, n.salt); n.ver = ((s && s.ver) || 1) + 1;
    } else if (allowFileCreds && credOk_(u)) { n.salt = u.salt; n.hash = u.hash; n.ver = ((s && s.ver) || 1) + 1; }   // restore: the backup file's logins win
    else if (s && credOk_(s)) { n.salt = s.salt; n.hash = s.hash; n.ver = s.ver || 1; }
    res.push(n);
  });
  if (!ownerDone) { if (oldOwner) res.unshift(clone_(oldOwner)); else res.unshift(ownerRecord_(adminPin_(), 1)); }
  return res;
}
// recovery codes follow the user when the Super Admin changes a member's mobile number
function recoveryFor_(oldRec, oldUsers, newUsers) {
  var out = {};
  newUsers.forEach(function (n) {
    var s = matchStored_(oldUsers, n);
    if (s && s.mobile !== n.mobile && oldRec && oldRec[s.mobile]) out[n.mobile] = oldRec[s.mobile];
    else if (oldRec && oldRec[n.mobile]) out[n.mobile] = oldRec[n.mobile];
  });
  return out;
}
// everybody except the Super Admin: users and members are fixed; the only change allowed is ACTIVE -> INACTIVE (member exit)
function usersForAdmin_(stored, incoming) {
  var res = clone_(stored);
  res.forEach(function (u) {
    if (u.owner) return;
    var x = findByMobile_(incoming || [], u.mobile);
    if (x && x.status === 'INACTIVE') u.status = 'INACTIVE';
  });
  return res;
}
function membersForAdmin_(stored, incoming) {
  var res = clone_(stored || []), by = {};
  (incoming || []).forEach(function (m) { if (m && m.id) by[m.id] = m; });
  res.forEach(function (m) { var x = by[m.id]; if (x && x.status === 'INACTIVE') m.status = 'INACTIVE'; });
  return res;
}

// ---- money (ledger/payments) rights, enforced on the server ----
var MONEY_KEYS_ = ['ledger', 'entries', 'loanTx', 'expenses', 'ifLoans', 'exits', 'rates', 'summary', 'seeds', 'edits', 'settings', 'financialTx', 'joins', 'otherIncome', 'opening'];
function hasKajanji_(users) { return (users || []).some(function (u) { return u.kajanji && u.role === 'ADMIN' && u.status === 'ACTIVE'; }); }
// Super Admin and Kajanji may always change money data. An ordinary Admin may only when there is no Kajanji,
// or the Kajanji is marked absent. Decided from the SERVER's copy, so a tampered browser cannot cheat.
function canMoney_(u, old) {
  if (u.owner) return true;
  if (u.kajanji && u.role === 'ADMIN') return true;
  return !hasKajanji_(old.users) || !!(old.settings && old.settings.kajanjiAbsent);
}
function moneySig_(d) { return JSON.stringify(['ledger', 'entries', 'loanTx', 'expenses', 'ifLoans', 'exits', 'financialTx', 'joins', 'otherIncome', 'opening'].map(function (k) { var v=d[k]; return Array.isArray(v)?v.map(function (x) { return x && x.id; }):v; })); }
function validShape_(d) {
  return d && typeof d === 'object' && Array.isArray(d.members) && Array.isArray(d.entries);
}
function mergeCommit_(me, old, inc) {
  if (!validShape_(inc)) throw E_('badshape', 'ಡೇಟಾ ರಚನೆ ಸರಿಯಿಲ್ಲ.');
  var d = clone_(inc);
  if (me.owner) {
    d.users = usersForOwner_(old.users || [], inc.users || [], false);
    d.recovery = recoveryFor_(old.recovery, old.users || [], d.users);
    if (adminCount_(d.users) > adminCount_(old.users || []) && adminCount_(d.users) > adminMax_(d.members))
      throw E_('adminlimit', 'ಅಡ್ಮಿನ್ ಮಿತಿ (ಸದಸ್ಯರ 30%) ತಲುಪಿದೆ.');
  } else {
    d.users = usersForAdmin_(old.users || [], inc.users || []);
    d.recovery = old.recovery || {};
    d.members = membersForAdmin_(old.members || [], inc.members || []);
    if (!canMoney_(me, old)) {
      d._moneyBlocked = moneySig_(inc) !== moneySig_(old);
      MONEY_KEYS_.forEach(function (k) { if (old[k] === undefined) delete d[k]; else d[k] = clone_(old[k]); });
    }
  }
  return d;
}
function mergeRestore_(me, old, inc) {
  if (!validShape_(inc)) throw E_('badshape', 'ಬ್ಯಾಕಪ್ ಫೈಲ್ ಸರಿಯಿಲ್ಲ.');
  var d = clone_(inc);
  if (me.owner) {
    d.users = usersForOwner_(old.users || [], inc.users || [], true);
    var rec = {};
    d.users.forEach(function (n) { var r = inc.recovery && inc.recovery[n.mobile]; if (r && typeof r.salt === 'string' && /^[0-9a-f]{64}$/.test(String(r.hash || ''))) rec[n.mobile] = { salt: r.salt, hash: r.hash }; });
    d.recovery = rec;
  } else {
    d.users = old.users || []; d.recovery = old.recovery || {};
  }
  return d;
}

/* ---------- Ably (optional) ---------- */
function ablyOn_() { var p = props_(); return !!(p.getProperty('ABLY_KEY_NAME') && p.getProperty('ABLY_SECRET')); }
function ablyAuth_() { var p = props_(); return 'Basic ' + Utilities.base64Encode(p.getProperty('ABLY_KEY_NAME') + ':' + p.getProperty('ABLY_SECRET')); }
function ablyPublish_(event, data) {
  if (!ablyOn_()) return;
  try {
    var res = UrlFetchApp.fetch('https://rest.ably.io/channels/' + encodeURIComponent(CHANNEL_) + '/messages', { method: 'post', contentType: 'application/json', payload: JSON.stringify({ name: event, data: data }), headers: { Authorization: ablyAuth_() }, muteHttpExceptions: true });
    return res.getResponseCode() >= 200 && res.getResponseCode() < 300;
  } catch (e) { return false; }
}
function ablyToken_(u) {
  var cap = {}; cap[CHANNEL_] = ['subscribe'];
  var res = UrlFetchApp.fetch('https://rest.ably.io/keys/' + encodeURIComponent(props_().getProperty('ABLY_KEY_NAME')) + '/requestToken', { method: 'post', contentType: 'application/json', payload: JSON.stringify({ clientId: 'u-' + cacheId_(u.mobile), capability: JSON.stringify(cap), ttl: 3600000 }), headers: { Authorization: ablyAuth_() }, muteHttpExceptions: true });
  if (res.getResponseCode() < 200 || res.getResponseCode() >= 300) throw E_('ably', 'Ably token request failed');
  return JSON.parse(res.getContentText());
}

/* ---------- Google Drive backups (the owner's Google account) ---------- */
function backupFolder_() {
  var p = props_(), id = p.getProperty('BACKUP_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var f = DriveApp.createFolder('Sneha Sinchana Backups'); p.setProperty('BACKUP_FOLDER_ID', f.getId()); return f;
}
function snapJson_(rev, cid, data) { return JSON.stringify({ groupId: 'default', revision: rev, commitId: cid || '', savedAt: new Date().toISOString(), data: data }); }
function putFile_(folder, name, json) {
  var it = folder.getFilesByName(name);
  if (it.hasNext()) { var f = it.next(); f.setContent(json); return f; }
  return folder.createFile(name, json, MimeType.PLAIN_TEXT);
}
var KEEP_DAILY_ = 30, KEEP_BEFORE_RESTORE_ = 10;
// keep only the newest N files whose name matches re; older ones go to the Drive Bin (recoverable for 30 days)
function pruneFiles_(folder, re, keep) {
  var names = [], it = folder.getFiles(), f;
  while (it.hasNext()) { f = it.next(); if (re.test(f.getName())) names.push({ n: f.getName(), f: f }); }
  names.sort(function (a, b) { return a.n < b.n ? 1 : (a.n > b.n ? -1 : 0); });   // newest first (names carry the date)
  for (var i = keep; i < names.length; i++) { try { names[i].f.setTrashed(true); } catch (e) { } }
}
function backup_(rev, cid, data) {
  var folder = backupFolder_(), json = snapJson_(rev, cid, data);
  var latest = putFile_(folder, 'Sneha_Sinchana_LATEST.json', json);
  var dayName = 'Sneha_Sinchana_' + today_() + '.json', isNewDay = !folder.getFilesByName(dayName).hasNext();
  putFile_(folder, dayName, json);
  putFile_(folder, 'Sneha_Sinchana_MONTH_' + today_().slice(0, 7) + '.json', json);   // one file per month, kept FOREVER (never deleted)
  if (isNewDay) { try { pruneFiles_(folder, /^Sneha_Sinchana_\d{4}-\d{2}-\d{2}\.json$/, KEEP_DAILY_); pruneFiles_(folder, /^Sneha_Sinchana_BEFORE_RESTORE_.*\.json$/, KEEP_BEFORE_RESTORE_); } catch (e) { } }
  return { ok: true, name: latest.getName(), url: latest.getUrl(), modifiedTime: latest.getLastUpdated().toISOString() };
}
function preRestoreCopy_(rev, cid, data) {
  var stamp = Utilities.formatDate(new Date(), TZ_, 'yyyyMMdd-HHmmss');
  backupFolder_().createFile('Sneha_Sinchana_BEFORE_RESTORE_' + stamp + '.json', snapJson_(rev, cid, data), MimeType.PLAIN_TEXT);
}
function latestFile_() { var it = backupFolder_().getFilesByName('Sneha_Sinchana_LATEST.json'); return it.hasNext() ? it.next() : null; }

/* ---------- actions ---------- */
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(25000); } catch (e) { return fail_('busy', 'ಸರ್ವರ್ ಬ್ಯುಸಿ ಇದೆ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.'); }
  try { return fn(); } finally { lock.releaseLock(); }
}
function pack_(s, me) { return { ok: true, revision: s.revision, commitId: s.commitId, data: publicData_(s.data), me: meOf_(me, s.data) }; }

function actLogin_(p) {
  var raw = String(p.id || '').trim(), low = raw.toLowerCase().replace(/\s+/g, '');
  var id = (low === 'superadmin') ? 'SUPERADMIN' : clean_(raw), pin = String(p.pin || '');
  if (!id || !pin) return fail_('badlogin');
  if (isLocked_(id)) return fail_('locked');
  return withLock_(function () {
    var s = loadState_(), u = findByMobile_(s.data.users, id);
    if (!u || u.status !== 'ACTIVE' || !credOk_(u) || !same_(hash_(pin, u.salt), u.hash)) { noteFail_(id); return fail_('badlogin'); }
    clearFail_(id);
    persistFresh_(s);
    var r = pack_(s, u); r.token = mkToken_(u); return r;
  });
}
function actState_(p) {
  var s = loadState_(), u = authUser_(p.token, s.data);
  if (!u) return fail_('auth');
  if (p.since !== undefined && p.since !== null && Number(p.since) === s.revision && !s.fresh) return { ok: true, unchanged: true, revision: s.revision, me: meOf_(u, s.data) };
  return pack_(s, u);
}
function actCommit_(p) {
  var r = withLock_(function () {
    var s = loadState_(), me = authUser_(p.token, s.data);
    if (!me) return fail_('auth');
    if (me.role !== 'ADMIN') return fail_('forbidden', 'ಬದಲಾವಣೆ ಉಳಿಸಲು ನಿಮಗೆ ಅನುಮತಿ ಇಲ್ಲ.');
    if (s.fresh) persistFresh_(s);
    if (Number(p.expectedRevision) !== s.revision) { var c = pack_(s, me); c.ok = false; c.conflict = true; return c; }
    var merged = mergeCommit_(me, s.data, p.data);
    var blocked = !!merged._moneyBlocked; delete merged._moneyBlocked;
    var rev = s.revision + 1, cid = String(p.commitId || rid_());
    write_(rev, cid, merged);
    var ns = { revision: rev, commitId: cid, data: merged };
    var res = pack_(ns, me); res._merged = merged; if (blocked) res.moneyBlocked = true; return res;
  });
  if (r.ok && r._merged) {
    var merged = r._merged; delete r._merged;
    try { r.backupOk = !!backup_(r.revision, r.commitId, merged).ok; } catch (e) { r.backupOk = false; }
    ablyPublish_('changed', { revision: r.revision, commitId: r.commitId, deviceId: String(p.deviceId || '') });
  }
  return r;
}
function actChangePin_(p) {
  return withLock_(function () {
    var s = loadState_(), u = authUser_(p.token, s.data);
    if (!u) return fail_('auth');
    if (!okPin_(p.newPin)) return fail_('badpin', 'PIN ನಿಖರವಾಗಿ 6 ಅಂಕಿ ಇರಬೇಕು.');
    if (weakPin_(p.newPin)) return fail_('weakpin', WEAKMSG_);
    if (isLocked_(u.mobile)) return fail_('locked');
    if (!same_(hash_(String(p.oldPin || ''), u.salt), u.hash)) { noteFail_(u.mobile); return fail_('wrongcur'); }
    clearFail_(u.mobile);
    u.salt = rid_(); u.hash = hash_(p.newPin, u.salt); u.ver = (u.ver || 1) + 1; u.defaultCredSet = true;
    write_(s.revision, s.commitId, s.data);          // same revision: credentials are invisible to the app
    var r = { ok: true, token: mkToken_(u) }; return r;
  });
}
function actSetRecovery_(p) {
  return withLock_(function () {
    var s = loadState_(), u = authUser_(p.token, s.data);
    if (!u) return fail_('auth');
    var c = String(p.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6,16}$/.test(c)) return fail_('badcode');
    var salt = rid_(); s.data.recovery[u.mobile] = { salt: salt, hash: hash_(c, salt) };
    write_(s.revision, s.commitId, s.data);
    return { ok: true };
  });
}
function actForgot_(p) {
  var raw = String(p.id || '').trim(), low = raw.toLowerCase().replace(/\s+/g, '');
  var id = (low === 'superadmin') ? 'SUPERADMIN' : clean_(raw);
  if (!id) return fail_('recwrong');
  if (isLocked_(id)) return fail_('locked');
  if (!okPin_(p.newPin)) return fail_('badpin', 'PIN ನಿಖರವಾಗಿ 6 ಅಂಕಿ ಇರಬೇಕು.');
  if (weakPin_(p.newPin)) return fail_('weakpin', WEAKMSG_);
  return withLock_(function () {
    var s = loadState_(), u = findByMobile_(s.data.users, id), r = s.data.recovery[id];
    var c = String(p.code || '').trim().toUpperCase();
    if (!u || u.status !== 'ACTIVE' || !r || !same_(hash_(c, r.salt), r.hash)) { noteFail_(id); return fail_('recwrong'); }
    clearFail_(id);
    u.salt = rid_(); u.hash = hash_(p.newPin, u.salt); u.ver = (u.ver || 1) + 1;
    persistFresh_(s); write_(s.revision, s.commitId, s.data);
    return { ok: true };
  });
}
// committee members who are not admins may add their own report to a committee they belong to
function actCommitteeReport_(p) {
  var r = withLock_(function () {
    var s = loadState_(), u = authUser_(p.token, s.data);
    if (!u) return fail_('auth');
    var c = null, list = s.data.committees || [];
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(p.id)) c = list[i];
    if (!c) return fail_('notfound');
    if (u.role !== 'ADMIN' && !((c.memberIds || []).indexOf(u.memberId) >= 0 && u.memberId)) return fail_('forbidden', 'ಈ ಸಮಿತಿಯ ಸದಸ್ಯರಿಗೆ ಮಾತ್ರ.');
    var txt = String(p.text || '').trim().slice(0, 3000); if (!txt) return fail_('empty');
    var nm = u.owner ? 'Super Admin' : u.name;
    c.report = (c.report ? c.report + '\n\n' : '') + '[' + Utilities.formatDate(new Date(), TZ_, 'dd/MM/yyyy') + ' · ' + nm + ']\n' + txt;
    persistFresh_(s);
    var rev = s.revision + 1, cid = 'CR' + rid_();
    write_(rev, cid, s.data);
    var res = pack_({ revision: rev, commitId: cid, data: s.data }, u); return res;
  });
  if (r.ok) ablyPublish_('changed', { revision: r.revision, commitId: r.commitId, deviceId: String(p.deviceId || '') });
  return r;
}
function actAblyToken_(p) {
  var s = loadState_(), u = authUser_(p.token, s.data);
  if (!u) return fail_('auth');
  if (!ablyOn_()) return fail_('noably');
  return { ok: true, tokenRequest: ablyToken_(u) };
}

/* ---- backup / restore: ONLY the Super Admin (checked on the server) ---- */
function needBackup_(p) {
  var s = loadState_(), u = authUser_(p.token, s.data);
  if (!u) return { err: fail_('auth') };
  if (!canBackup_(u, s.data)) return { err: fail_('forbidden', 'ಬ್ಯಾಕಪ್/ಮರುಸ್ಥಾಪನೆ ಹಕ್ಕು Super Admin ಒಬ್ಬರಿಗೆ ಮಾತ್ರ.') };
  return { s: s, u: u };
}
function actBackup_(p) {
  var g = needBackup_(p); if (g.err) return g.err;
  return withLock_(function () {
    var s = loadState_(); persistFresh_(s);
    var b = backup_(s.revision, s.commitId, s.data); return { ok: true, backup: b };
  });
}
function actBackupStatus_(p) {
  var g = needBackup_(p); if (g.err) return g.err;
  var f = latestFile_();
  return f ? { ok: true, exists: true, name: f.getName(), url: f.getUrl(), modifiedTime: f.getLastUpdated().toISOString() } : { ok: true, exists: false };
}
function actExport_(p) {
  var g = needBackup_(p); if (g.err) return g.err;
  var d = g.u.owner ? clone_(g.s.data) : publicData_(g.s.data);   // the Super Admin's file keeps the logins, so it can restore everything
  return { ok: true, full: !!g.u.owner, data: d };
}
function doRestore_(p, getData) {
  var g = needBackup_(p); if (g.err) return g.err;
  var r = withLock_(function () {
    var s = loadState_(), me = authUser_(p.token, s.data);
    if (!me || !canBackup_(me, s.data)) return fail_('forbidden');
    var incoming = getData(); if (incoming && incoming.err) return incoming.err;
    var merged = mergeRestore_(me, s.data, incoming.data);
    persistFresh_(s);
    try { preRestoreCopy_(s.revision, s.commitId, s.data); } catch (e) { }   // safety copy of what is being replaced
    var rev = s.revision + 1, cid = 'RESTORE-' + rid_();
    write_(rev, cid, merged);
    var meNew = me.owner ? (findByMobile_(merged.users, me.mobile) || me) : me;
    var res = pack_({ revision: rev, commitId: cid, data: merged }, meNew);
    res._merged = merged; res.restored = true; return res;
  });
  if (r.ok && r._merged) {
    var merged = r._merged; delete r._merged;
    try { backup_(r.revision, r.commitId, merged); } catch (e) { }
    ablyPublish_('changed', { revision: r.revision, commitId: r.commitId, deviceId: String(p.deviceId || ''), restored: true });
  }
  return r;
}
function actRestoreData_(p) { return doRestore_(p, function () { return { data: p.data }; }); }
function actRestoreDrive_(p) {
  return doRestore_(p, function () {
    var f = latestFile_(); if (!f) return { err: fail_('nobackup', 'Drive ನಲ್ಲಿ Backup ಸಿಗಲಿಲ್ಲ.') };
    var saved; try { saved = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { return { err: fail_('badshape', 'Backup ಫೈಲ್ ಸರಿಯಿಲ್ಲ.') }; }
    return { data: saved.data };
  });
}

/* ---------- web app entry points ---------- */
// The same project can serve the complete HTML app directly (HtmlService) or act as
// a JSON backend for a separately hosted index.html (Netlify/other HTTPS host).
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index').setTitle('Sneha Sinchana');
}
function dispatchAction_(p) {
  switch (p.action) {
    case 'login': return actLogin_(p);
    case 'state': return actState_(p);
    case 'commit': return actCommit_(p);
    case 'changePin': return actChangePin_(p);
    case 'setRecovery': return actSetRecovery_(p);
    case 'forgot': return actForgot_(p);
    case 'committeeReport': return actCommitteeReport_(p);
    case 'ablyToken': return actAblyToken_(p);
    case 'backup': return actBackup_(p);
    case 'backupStatus': return actBackupStatus_(p);
    case 'export': return actExport_(p);
    case 'restoreData': return actRestoreData_(p);
    case 'restoreDrive': return actRestoreDrive_(p);
    default: return fail_('badrequest', 'Unknown action');
  }
}
// Called by google.script.run when the app is opened directly from the Apps Script URL.
// All authorization and permission checks still happen in the same server functions.
function apiFromClient(p) {
  try {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return fail_('badrequest', 'Invalid request');
    return dispatchAction_(p);
  } catch (err) {
    return fail_(err && err.code ? err.code : 'server', String(err && err.message ? err.message : err));
  }
}
function doPost(e) {
  var p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return out_(fail_('badrequest', 'Invalid JSON')); }
  return out_(apiFromClient(p));
}

/* ---------- run these by hand from the Apps Script editor ---------- */
// 1) Run once after adding the Script Properties: creates the Sheet + Drive folder and checks the settings.
function authorizeSnehaBackend() {
  secret_(); db_(); backupFolder_(); UrlFetchApp.fetch('https://rest.ably.io/time', { muteHttpExceptions: true });
  var s = loadState_(); if (s.fresh) { adminPin_(); }
  return 'OK: Sheet, Drive folder ready. Ably ' + (ablyOn_() ? 'ON' : 'OFF (app will check every 30 seconds)') + '.';
}
// 2) Forgot the Super Admin PIN and recovery code? Put the new 6-digit PIN in ADMIN_PIN, then run this.
function resetSuperAdminPin() {
  return withLock_(function () {
    var s = loadState_(), o = null; (s.data.users || []).forEach(function (u) { if (u.owner) o = u; });
    var pin = adminPin_();
    if (!o) { s.data.users.unshift(ownerRecord_(pin, 1)); }
    else { o.salt = rid_(); o.hash = hash_(pin, o.salt); o.ver = (o.ver || 1) + 1; o.status = 'ACTIVE'; }
    persistFresh_(s); write_(s.revision, s.commitId, s.data);
    return 'Super Admin PIN reset from ADMIN_PIN. Everyone must log in again.';
  });
}

// 3) Super Admin runs ONCE: makes Google take a Drive backup by itself every night (about 2 AM), even if nobody saves anything.
function setupDailyBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailyBackupJob') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyBackupJob').timeBased().everyDays(1).atHour(2).inTimezone(TZ_).create();
  return 'OK: nightly Drive backup is ON (around 2 AM).';
}
function dailyBackupJob() {
  withLock_(function () { var s = loadState_(); if (s.fresh) return; backup_(s.revision, s.commitId, s.data); });
}
// 4) Super Admin runs by hand: lists people whose CURRENT PIN is a weak one (so you can ask them to change it).
function findWeakPins() {
  var s = loadState_(), weak = [], a, b, c, d, e, f;
  var all = [];
  for (var n = 0; n < 1000000; n++) { var p = ('00000' + n).slice(-6); if (weakPin_(p)) all.push(p); }
  (s.data.users || []).forEach(function (u) {
    if (!credOk_(u)) return;
    for (var i = 0; i < all.length; i++) if (hash_(all[i], u.salt) === u.hash) { weak.push((u.owner ? 'Super Admin' : u.name + ' (' + u.mobile + ')')); break; }
  });
  return weak.length ? 'WEAK PIN: ' + weak.join(', ') : 'OK: no weak PINs found.';
}
