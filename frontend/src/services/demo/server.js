/**
 * DEMO MODE – a small in-browser stand-in for the MedSync Express API.
 *
 * Used only when the real backend is not running (or VITE_DEMO_MODE=true). It answers the same
 * endpoints with the same JSON shapes, applies the same rules (readiness plan, case stages,
 * rule-based risk, recovery scoring) and saves everything in this browser's localStorage.
 * When the real backend is running, this file is not used.
 */
import { buildSeed, DEFAULT_RULES } from './seed';
import { generatePlan, rescheduleItems } from '../planGenerator';
import { canTransition, readinessSummary } from '../workflow';
import { cancellationRisk, complicationRisk, recoveryPlanFor } from '../riskEngine';
import { scoreCheckin, isWorsening } from '../recoveryScoring';
import { addDays, diffDays, formatDate, todayISO } from '../../utils/date';
import { uid } from '../../utils/id';

const KEY = 'medsync-demo-db-v1';
const PREOP = ['LISTED', 'PREPARATION', 'READY', 'SCHEDULED'];
const RECOVERY = ['DISCHARGED', 'RECOVERY'];
const CLINICAL = ['surgeon', 'anaesthetist', 'coordinator'];
const STAFF = ['admin', ...CLINICAL];
const CANCEL_CATEGORIES = ['Patient preparation', 'Medical condition not optimised', 'Patient did not arrive', 'OT time / list overrun', 'Equipment or resources', 'Surgeon or staff unavailable'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const cnicDigits = (v = '') => String(v).replace(/\D/g, '');
/** CNIC or B-Form number: 13 digits, unique across patients. */
const checkCnic = (value, exceptId = null) => {
  const d = cnicDigits(value);
  assert(d.length === 13, 400, 'Enter the 13-digit CNIC or B-Form number (e.g. 37405-1234567-1)');
  assert(!db.patients.some((x) => x.cnic === d && x.id !== exceptId), 409, 'A patient with this CNIC is already registered');
  return d;
};
const files = new Map(); // uploaded files for this browser session (not saved)

export class DemoError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new DemoError(status, message); };
const assert = (cond, status, message) => { if (!cond) fail(status, message); };
const clone = (x) => JSON.parse(JSON.stringify(x));

let db = null;
function load() {
  if (db) return db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db || db.version !== 3) { db = buildSeed(); save(); }
  return db;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked */ } }
export function resetDemo() { db = buildSeed(); save(); }

// ---------- helpers ----------
const now = () => new Date().toISOString();
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, title: u.title, phone: u.phone || '', photo: u.photo || null, active: u.active, approval: u.approval, patientId: u.patientId, createdAt: u.createdAt });
const userById = (id) => db.users.find((u) => u.id === id);
const patientById = (id) => db.patients.find((p) => p.id === id);
const patientUserId = (patientId) => db.users.find((u) => u.patientId === patientId && u.role === 'patient')?.id;
const riskInput = (p) => (p ? { age: p.age, comorbidities: p.comorbidities || [], bmi: p.bmi, smoker: p.smoker, previousNoShow: p.previousNoShow } : null);
const notify = ({ userId, role, title, body = '', caseId = null, kind = 'info' }) => {
  if (!userId && !role) return;
  db.notifications.unshift({ id: uid('n'), date: todayISO(), title, body, kind, caseId, toUserId: userId || null, toRole: userId ? null : role, readBy: [], createdAt: now() });
};
const audit = (actor, action, target = '') => db.audit.unshift({ id: uid('aud'), date: todayISO(), actor: actor?.name || 'MedSync', action, target, createdAt: now() });
const log = (c, actor, text) => c.activity.unshift({ id: uid('act'), date: todayISO(), actor: actor?.name || actor || 'MedSync', text });
const caseOut = (c) => {
  const out = clone(c);
  const r = PREOP.includes(c.status) ? cancellationRisk(c, riskInput(patientById(c.patientId)), todayISO(), db.rules) : null;
  out.risk = r ? { ...r, source: 'rule-based' } : null;
  return out;
};
const getCase = (user, id) => {
  const c = db.cases.find((x) => x.id === id);
  assert(c, 404, 'Procedure not found');
  if (user.role === 'patient') assert(c.patientId === user.patientId, 403, 'You can only access your own records');
  return c;
};
const allow = (user, ...roles) => assert(roles.includes(user.role), 403, 'You do not have permission to perform this action');
const checkPassword = (pw) => assert(typeof pw === 'string' && pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw), 400, 'Password must be at least 8 characters with letters and numbers');
const patientOut = (p) => clone(p);
const formObject = (form) => {
  const o = {};
  if (!form) return o;
  for (const [k, v] of form.entries()) {
    if (k === 'symptoms') (o.symptoms ||= []).push(v);
    else o[k] = v;
  }
  return o;
};
const keepFile = (file) => {
  if (!file || typeof file === 'string') return null;
  const stored = uid('file');
  files.set(stored, file);
  return { fileName: file.name, url: `/files/${stored}` };
};
export const demoFile = (url) => files.get(url.split('/').pop()) || null;

// ---------- request handler ----------
export async function demoRequest(method, path, { body, form, token } = {}) {
  load();
  await new Promise((r) => setTimeout(r, 120)); // feel like a network call
  const [p, query = ''] = path.split('?');
  const q = Object.fromEntries(new URLSearchParams(query));
  const seg = p.split('/').filter(Boolean);
  const b = body || {};
  const today = todayISO();

  if (method === 'GET' && p === '/health') return { status: 'ok', today, time: now(), demo: true };

  if (method === 'POST' && p === '/auth/login') {
    const id = String(b.identifier ?? b.email ?? '').trim();
    let u;
    if (/^\d{13}$/.test(cnicDigits(id)) && !id.includes('@')) {
      const pt = db.patients.find((x) => x.cnic === cnicDigits(id));
      u = pt && db.users.find((x) => x.patientId === pt.id && x.role === 'patient');
    } else {
      u = db.users.find((x) => x.email === id.toLowerCase());
    }
    assert(u && u.password === b.password, 401, 'Incorrect e-mail/CNIC or password');
    assert(u.approval === 'approved', 403, 'Your account is waiting for administrator approval');
    assert(u.active, 403, 'Your account has been deactivated. Contact the administrator.');
    return startOtp(u, 'login');
  }
  if (method === 'POST' && p === '/auth/register') return register(b);
  if (method === 'POST' && p === '/auth/verify-otp') return verifyOtp(b);
  if (method === 'POST' && p === '/auth/resend-otp') return resendOtp(b);

  // ----- everything below needs a signed-in user -----
  const me = token?.startsWith('demo.') ? userById(token.slice(5)) : null;
  assert(me && me.active && me.approval === 'approved', 401, 'Session expired or invalid. Please sign in again.');

  const result = route(me, method, seg, b, form, q, today);
  save();
  return clone(result);
}

function register(b) {
  assert(b.name && b.name.trim().length >= 3, 400, 'Enter your full name');
  assert(/^\S+@\S+\.\S+$/.test(b.email || ''), 400, 'Enter a valid e-mail address');
  checkPassword(b.password);
  const email = b.email.toLowerCase().trim();
  assert(!db.users.some((u) => u.email === email && u.verified !== false), 409, 'An account with this e-mail already exists');
  db.users = db.users.filter((u) => !(u.email === email && u.verified === false));
  if (b.accountType === 'patient') {
    assert(cnicDigits(b.cnic).length === 13, 400, 'Enter your 13-digit CNIC or B-Form number');
    const pt = db.patients.find((x) => x.cnic === cnicDigits(b.cnic));
    const digits = (s = '') => s.replace(/\D/g, '');
    assert(pt && digits(pt.phone) === digits(b.phone), 400, 'CNIC and mobile number do not match a registered patient. Please contact the surgical ward.');
    assert(!db.users.some((u) => u.patientId === pt.id && u.verified !== false), 409, 'This patient record already has an account');
    db.users = db.users.filter((u) => !(u.patientId === pt.id && u.verified === false)); // an earlier sign-up that was never confirmed
    const u = { id: uid('u'), name: b.name.trim(), email, password: b.password, role: 'patient', title: 'Patient', active: true, approval: 'approved', verified: false, patientId: pt.id, createdAt: now() };
    db.users.push(u); audit(u, 'Patient account registered', pt.mrn); save();
    return startOtp(u, 'register');
  }
  assert(['surgeon', 'anaesthetist', 'coordinator'].includes(b.staffRole), 400, 'Choose your staff role');
  const u = { id: uid('u'), name: b.name.trim(), email, password: b.password, role: b.staffRole, title: (b.title || '').trim(), active: true, approval: 'pending', verified: false, patientId: null, createdAt: now() };
  db.users.push(u);
  notify({ role: 'admin', title: `Staff account awaiting approval: ${u.name}`, body: `${u.role} · ${u.email}` });
  audit(u, 'Staff account requested', u.name); save();
  return startOtp(u, 'register');
}

// ---------- one-time codes (demo: the code is shown on screen because no e-mail is sent) ----------
const OTP_TTL = 5 * 60 * 1000;
const OTP_RESEND = 60 * 1000;
const maskEmail = (e = '') => { const [n, d] = e.split('@'); return `${n.slice(0, 2)}${'*'.repeat(Math.max(1, n.length - 2))}@${d}`; };
const newCode = () => String(Math.floor(100000 + Math.random() * 900000));
const challengeOut = (c, u) => ({ otpRequired: true, challengeId: c.id, channel: 'email', sentTo: maskEmail(u.email), expiresInSec: 300, resendInSec: 60, devCode: c.code });
function startOtp(u, purpose) {
  db.otps = (db.otps || []).filter((c) => c.userId !== u.id && c.expiresAt > Date.now());
  const c = { id: uid('otp'), userId: u.id, purpose, code: newCode(), attempts: 0, expiresAt: Date.now() + OTP_TTL, sentAt: Date.now() };
  db.otps.push(c); save();
  return challengeOut(c, u);
}
const findChallenge = (id) => {
  const c = (db.otps || []).find((x) => x.id === id);
  assert(c && c.expiresAt > Date.now(), 400, 'This code has expired. Go back and sign in again.');
  return c;
};
function verifyOtp(b) {
  const c = findChallenge(b.challengeId);
  const u = userById(c.userId); assert(u, 400, 'Account not found');
  if (String(b.code || '').trim() !== c.code) {
    c.attempts += 1;
    if (c.attempts >= 5) { db.otps = db.otps.filter((x) => x.id !== c.id); save(); fail(400, 'Too many wrong codes. Go back and sign in again.'); }
    save(); fail(400, `Incorrect code. ${5 - c.attempts} attempt(s) left.`);
  }
  db.otps = db.otps.filter((x) => x.id !== c.id);
  u.verified = true;
  audit(u, c.purpose === 'register' ? 'E-mail verified with one-time code' : 'Signed in with one-time code', u.email); save();
  if (u.approval !== 'approved') return { pending: true, message: 'Your e-mail is verified. Your account is waiting for administrator approval.' };
  return { token: `demo.${u.id}`, user: pub(u) };
}
function resendOtp(b) {
  const c = findChallenge(b.challengeId);
  const left = Math.ceil((c.sentAt + OTP_RESEND - Date.now()) / 1000);
  assert(left <= 0, 429, `Please wait ${left} seconds before asking for a new code.`);
  Object.assign(c, { code: newCode(), attempts: 0, expiresAt: Date.now() + OTP_TTL, sentAt: Date.now() }); save();
  return challengeOut(c, userById(c.userId));
}

function route(me, method, seg, b, form, q, today) {
  const [res, id, sub, subId] = seg;
  const M = method;

  // ----- users -----
  if (res === 'users') {
    if (M === 'GET' && id === 'me') return { user: pub(me) };
    if (M === 'PATCH' && id === 'me') {
      if (b.name !== undefined) { assert(String(b.name).trim().length >= 3, 400, 'Enter your full name'); me.name = String(b.name).trim(); }
      if (b.title !== undefined && me.role !== 'patient') me.title = String(b.title).trim().slice(0, 80);
      if (b.phone !== undefined) { const ph = String(b.phone).trim(); assert(!ph || /^03\d{2}-?\d{7}$/.test(ph), 400, 'Use a mobile number like 0300-1234567'); me.phone = ph; }
      if (b.photo !== undefined) {
        assert(b.photo === null || (/^data:image\/(jpeg|png|webp);base64,/.test(b.photo) && b.photo.length <= 400000), 400, 'The photo must be a JPG, PNG or WebP image under 300 KB');
        me.photo = b.photo;
      }
      audit(me, 'Updated own profile', me.name);
      return { user: pub(me) };
    }
    if (M === 'GET' && id === 'directory') return db.users.filter((u) => (u.role !== 'patient' || u.id === me.id) && u.approval === 'approved').map((u) => ({ id: u.id, name: u.name, role: u.role, title: u.title, active: u.active, patientId: u.patientId }));
    allow(me, 'admin');
    if (M === 'GET' && !id) return db.users.map(pub);
    if (M === 'POST' && !id) {
      assert(b.name && /^\S+@\S+\.\S+$/.test(b.email || ''), 400, 'Enter a name and a valid e-mail address');
      checkPassword(b.password);
      assert(!db.users.some((u) => u.email === b.email.toLowerCase()), 409, 'email already exists');
      const u = { id: uid('u'), name: b.name, email: b.email.toLowerCase(), password: b.password, role: b.role, title: b.title || '', active: true, approval: 'approved', patientId: b.role === 'patient' ? b.patientId : null, createdAt: now() };
      db.users.push(u); audit(me, 'Added user', `${u.name} (${u.role})`); return pub(u);
    }
    if (M === 'PATCH' && id) {
      const u = userById(id); assert(u, 404, 'User not found');
      assert(!(u.id === me.id && (b.active === false || b.approval === 'pending')), 400, 'You cannot deactivate your own account');
      if (typeof b.active === 'boolean') u.active = b.active;
      if (['approved', 'pending'].includes(b.approval)) u.approval = b.approval;
      if (typeof b.title === 'string') u.title = b.title;
      audit(me, b.approval === 'approved' ? 'Approved user' : b.active === false ? 'Deactivated user' : 'Updated user', u.name);
      return pub(u);
    }
  }

  // ----- patients -----
  if (res === 'patients') {
    if (M === 'GET' && id === 'me') { allow(me, 'patient'); const pt = patientById(me.patientId); assert(pt, 404, 'No patient record linked'); return patientOut(pt); }
    if (M === 'GET' && !id) {
      allow(me, ...CLINICAL);
      const s = (q.q || '').toLowerCase();
      const sd = cnicDigits(s);
      return db.patients.filter((x) => !s || `${x.name} ${x.mrn} ${x.phone}`.toLowerCase().includes(s) || (sd.length >= 4 && (x.cnic || '').includes(sd)))
        .sort((a, c) => a.name.localeCompare(c.name))
        .map((x) => ({ ...patientOut(x), procedureCount: db.cases.filter((c) => c.patientId === x.id).length }));
    }
    if (M === 'POST' && !id) {
      allow(me, 'surgeon', 'coordinator');
      assert(b.name && b.name.trim(), 400, 'Enter the patient name');
      assert(Number(b.age) > 0 && Number(b.age) <= 120, 400, 'Enter age in years');
      assert(/^03\d{2}-?\d{7}$/.test(String(b.phone || '').trim()), 400, 'Use a mobile number like 0300-1234567');
      const cnic = checkCnic(b.cnic);
      const max = Math.max(1000, ...db.patients.map((x) => Number((x.mrn.match(/^MS-(\d+)$/) || [])[1]) || 0));
      const pt = { id: uid('pt'), mrn: `MS-${max + 1}`, cnic, name: b.name.trim(), age: Number(b.age), gender: b.gender || 'Other', phone: String(b.phone).trim(), city: b.city || '', language: b.language || 'ur', comorbidities: b.comorbidities || [], bmi: b.bmi, smoker: !!b.smoker, previousNoShow: !!b.previousNoShow, attendant: b.attendant || '', createdAt: now(), updatedAt: now() };
      db.patients.push(pt); audit(me, 'Registered patient', `${pt.name} (${pt.mrn})`); return patientOut(pt);
    }
    const pt = patientById(id); assert(pt, 404, 'Patient not found');
    if (M === 'GET') {
      assert(CLINICAL.includes(me.role) || me.patientId === id, 403, 'You do not have permission to view this patient');
      const history = db.cases.filter((c) => c.patientId === id).sort((a, c) => c.surgeryDate.localeCompare(a.surgeryDate))
        .map((c) => ({ id: c.id, procedureName: c.procedureName, surgeryDate: c.surgeryDate, stage: c.status, surgeon: userById(c.surgeonId)?.name || '', listedOn: c.listedOn, outcome: c.cancellation?.category || (c.closedOn ? `Recovered ${c.closedOn}` : null) }));
      return { ...patientOut(pt), history };
    }
    if (M === 'PUT') {
      allow(me, 'surgeon', 'coordinator');
      if (b.cnic !== undefined) pt.cnic = checkCnic(b.cnic, pt.id);
      ['name', 'age', 'gender', 'phone', 'city', 'language', 'comorbidities', 'bmi', 'smoker', 'previousNoShow', 'attendant'].forEach((k) => { if (b[k] !== undefined) pt[k] = b[k]; });
      pt.updatedAt = now(); audit(me, 'Updated patient', `${pt.name} (${pt.mrn})`); return patientOut(pt);
    }
  }

  // ----- procedure types -----
  if (res === 'procedure-types') {
    allow(me, ...STAFF);
    if (M === 'GET') return db.types;
    if (M === 'PUT' && id) {
      allow(me, 'admin');
      const t = db.types.find((x) => x.id === id); assert(t, 404, 'Procedure type not found');
      if (b.name !== undefined) t.name = b.name;
      if (b.durationMin !== undefined) t.durationMin = b.durationMin;
      if (Array.isArray(b.items)) t.items = b.items.map((it) => ({ ...it, patientTask: it.owner === 'patient' }));
      audit(me, 'Updated procedure template', t.name); return t;
    }
  }

  // ----- procedures -----
  if (res === 'procedures') {
    if (M === 'GET' && !id) return db.cases.filter((c) => me.role !== 'patient' || c.patientId === me.patientId).sort((a, c) => a.surgeryDate.localeCompare(c.surgeryDate)).map(caseOut);
    if (M === 'POST' && !id) return createCase(me, b, today);
    const c = getCase(me, id);
    if (M === 'GET' && !sub) return caseOut(c);
    if (M === 'PUT' && !sub) return updateCase(me, c, b, today);
    if (M === 'POST' && sub === 'transitions') return transition(me, c, subId, b, today);
    if (M === 'PUT' && sub === 'assessment') return assessment(me, c, b, today);
    if (M === 'POST' && sub === 'messages') {
      const text = (b.text || '').trim(); assert(text, 400, 'Message cannot be empty'); assert(me.role !== 'admin', 403, 'Administrators cannot send clinical messages');
      c.messages.push({ id: uid('msg'), date: today, from: me.id, text: text.slice(0, 2000) });
      if (me.role === 'patient') { c.lastPatientActivity = today; notify({ userId: c.surgeonId, title: `Message from ${me.name}`, body: text.slice(0, 80), caseId: c.id }); }
      else notify({ userId: patientUserId(c.patientId), title: `Message from ${me.name}`, body: text.slice(0, 80), caseId: c.id });
      return caseOut(c);
    }
    if (M === 'POST' && sub === 'standby' && !subId) return standby(me, c, b, today);
    if (M === 'POST' && sub === 'standby' && subId === 'fill') return fillSlot(me, c, b, today);
    if (M === 'POST' && sub === 'confirm-attendance') {
      allow(me, 'patient');
      const days = diffDays(c.surgeryDate, today);
      assert(PREOP.includes(c.status) && days >= 0 && days <= 3, 400, 'Attendance can be confirmed in the 3 days before surgery');
      c.confirmations = { patient: today }; c.lastPatientActivity = today;
      log(c, me, 'Confirmed attendance for surgery');
      notify({ role: 'coordinator', title: `${me.name} confirmed attendance`, body: `Surgery on ${formatDate(c.surgeryDate)}`, caseId: c.id });
      return caseOut(c);
    }
    if (M === 'PUT' && sub === 'alerts') {
      allow(me, 'surgeon');
      const a = c.alerts.find((x) => x.id === subId); assert(a, 404, 'Alert not found');
      assert(['advised', 'recalled', 'resolved'].includes(b.status), 400, 'Choose a response');
      assert(b.status === 'resolved' || (b.response && b.response.trim()), 400, 'Write a message to the patient');
      Object.assign(a, { status: b.status, response: (b.response || '').trim(), respondedBy: me.id, respondedOn: today });
      const verb = { advised: 'Sent advice', recalled: 'Recalled patient for review', resolved: 'Resolved alert' }[b.status];
      log(c, me, `${verb}${b.response ? `: ${b.response.trim()}` : ''}`);
      if (b.response && b.response.trim()) c.messages.push({ id: uid('msg'), date: today, from: me.id, text: b.response.trim() });
      if (b.status !== 'resolved') notify({ userId: patientUserId(c.patientId), kind: b.status === 'recalled' ? 'escalation' : 'info', title: b.status === 'recalled' ? 'Please come to the surgical clinic for a review' : 'Your doctor sent you advice', body: b.response, caseId: c.id });
      audit(me, verb, c.procedureName); return caseOut(c);
    }
  }

  // ----- readiness -----
  if (res === 'readiness') {
    if (M === 'POST' && !id) return addTask(me, b, today);
    const c = db.cases.find((x) => x.items.some((i) => i.id === id)); assert(c, 404, 'Task not found');
    const it = c.items.find((i) => i.id === id);
    if (M === 'PUT') return updateTask(me, c, it, b, today);
    if (M === 'POST' && sub === 'submission') return submitTask(me, c, it, form, today);
  }

  if (res === 'recovery' && M === 'POST') return checkin(me, form, today);

  // ----- notifications -----
  if (res === 'notifications') {
    const mine = db.notifications.filter((n) => n.toUserId === me.id || n.toRole === me.role);
    const dto = (n) => ({ id: n.id, date: n.date, title: n.title, body: n.body, kind: n.kind, caseId: n.caseId, read: n.readBy.includes(me.id), to: n.toUserId ? { userId: n.toUserId } : { role: n.toRole }, createdAt: n.createdAt });
    if (M === 'GET') return mine.slice(0, 200).map(dto);
    if (M === 'PUT' && id === 'read-all') { mine.forEach((n) => { if (!n.readBy.includes(me.id)) n.readBy.push(me.id); }); return { updated: mine.length }; }
    if (M === 'PUT' && sub === 'read') { const n = mine.find((x) => x.id === id); assert(n, 404, 'Notification not found'); if (!n.readBy.includes(me.id)) n.readBy.push(me.id); return dto(n); }
  }

  if (res === 'analytics' && M === 'GET') { allow(me, ...STAFF); return analytics(today); }
  if (res === 'settings' && id === 'rules') {
    if (M === 'GET') { allow(me, ...STAFF); return db.rules; }
    if (M === 'PUT') {
      allow(me, 'admin');
      assert(Array.isArray(b.reminderDaysBefore) && b.recovery?.high && b.risk, 400, 'Invalid rules document');
      assert(b.risk.high > b.risk.medium && b.risk.high < 1 && b.risk.medium > 0, 400, 'Risk thresholds must satisfy 0 < watch < high < 100%');
      db.rules = b; audit(me, 'Updated reminder & alert rules'); return db.rules;
    }
  }
  if (res === 'audit' && M === 'GET') { allow(me, 'admin'); return db.audit.slice(0, 500); }
  if (res === 'admin' && id === 'daily-checks' && M === 'POST') { allow(me, 'admin'); return dailyChecks(me, today); }
  if (res === 'ai' && id === 'status') return { configured: false, connected: false, using: 'rule-based', message: 'Demo mode: the rule-based estimate is used.' };

  fail(404, `Route not found: ${M} /${seg.join('/')}`);
}

// ---------- procedures ----------
function createCase(me, b, today) {
  allow(me, 'surgeon', 'coordinator');
  assert(DATE.test(b.surgeryDate || ''), 400, 'Choose a surgery date');
  assert(b.surgeryDate >= addDays(today, 3), 400, 'Allow at least 3 days for preparation');
  const pt = patientById(b.patientId); assert(pt, 400, 'Select a registered patient');
  const t = db.types.find((x) => x.id === b.procedureTypeId); assert(t && t.active !== false, 400, 'Select a procedure type');
  const surgeon = db.users.find((u) => u.id === b.surgeonId && u.role === 'surgeon' && u.active); assert(surgeon, 400, 'Select the responsible surgeon');
  assert(!db.cases.some((c) => c.patientId === pt.id && !['RECOVERED', 'CANCELLED'].includes(c.status)), 409, 'This patient already has an open procedure');
  const ana = db.users.find((u) => u.role === 'anaesthetist' && u.active && u.approval === 'approved');
  const id = uid('case');
  const items = generatePlan({ template: t, patient: pt, surgeryDate: b.surgeryDate, today, rules: db.rules }).map((it) => ({ ...it, procedureId: id, attachment: null }));
  const c = {
    id, patientId: pt.id, surgeonId: surgeon.id, anaesthetistId: ana?.id || null, coordinatorId: null, templateId: t.id, procedureName: t.name,
    listedOn: today, surgeryDate: b.surgeryDate, status: 'LISTED', items, assessment: null, labs: { abnormal: [] }, lastPatientActivity: today,
    confirmations: {}, preopOverdueCount: 0, flags: {}, deferral: null, cancellation: null, operation: null, discharge: null, closedOn: null,
    checkins: [], alerts: [], messages: [], activity: [], createdAt: now(), updatedAt: now(),
  };
  log(c, me, `Listed for ${t.name} on ${b.surgeryDate}. Readiness plan created with ${items.length} items.`);
  db.cases.push(c);
  notify({ role: 'anaesthetist', title: `New case for assessment: ${pt.name}`, body: `${t.name} on ${formatDate(b.surgeryDate)}`, caseId: id });
  notify({ role: 'coordinator', title: `New readiness plan: ${pt.name}`, body: `${items.length} items to track`, caseId: id });
  if (surgeon.id !== me.id) notify({ userId: surgeon.id, title: `Patient listed under you: ${pt.name}`, body: t.name, caseId: id });
  notify({ userId: patientUserId(pt.id), title: 'Your preparation plan is ready', body: `Operation on ${formatDate(b.surgeryDate)}`, caseId: id });
  audit(me, 'Listed patient for surgery', `${pt.name} · ${t.name}`);
  return caseOut(c);
}

function updateCase(me, c, b, today) {
  allow(me, 'surgeon', 'coordinator');
  const changes = [];
  if (b.surgeryDate && b.surgeryDate !== c.surgeryDate) {
    assert(['LISTED', 'PREPARATION', 'READY'].includes(c.status), 400, 'The surgery date can only be changed before the case is scheduled');
    assert(DATE.test(b.surgeryDate) && b.surgeryDate > today, 400, 'Choose a future surgery date');
    c.surgeryDate = b.surgeryDate; c.items = rescheduleItems(c.items, b.surgeryDate, today); c.flags = {};
    changes.push(`surgery date ${b.surgeryDate}`);
    notify({ userId: patientUserId(c.patientId), title: 'Your operation date has changed', body: `New date: ${formatDate(b.surgeryDate)}. Your preparation list has been updated.`, caseId: c.id });
  }
  for (const [field, val, role] of [['surgeonId', b.surgeonId, 'surgeon'], ['anaesthetistId', b.anaesthetistId, 'anaesthetist'], ['coordinatorId', b.coordinatorId, 'coordinator']]) {
    if (val && val !== c[field]) {
      const u = db.users.find((x) => x.id === val && x.role === role && x.active); assert(u, 400, `Select a valid ${role}`);
      c[field] = u.id; changes.push(`${role}: ${u.name}`);
      notify({ userId: u.id, title: `You were assigned to ${c.procedureName}`, body: `Surgery ${formatDate(c.surgeryDate)}`, caseId: c.id });
    }
  }
  if (changes.length) { log(c, me, `Updated ${changes.join(', ')}`); audit(me, 'Updated procedure', changes.join(', ')); }
  return caseOut(c);
}

function transition(me, c, action, b, today) {
  const check = canTransition(c, action, me.role, today, db.rules);
  if (!check.ok) fail(check.hidden ? 403 : 409, check.reason);
  const pt = patientById(c.patientId);
  const tell = (title, body = '') => notify({ userId: patientUserId(c.patientId), title, body, caseId: c.id });
  switch (action) {
    case 'clear':
      c.status = 'READY'; c.assessment = { ...c.assessment, clearedBy: me.id, clearedOn: today };
      log(c, me, 'Cleared for surgery');
      tell('You are ready for your operation', `Please follow the fasting instructions for ${formatDate(c.surgeryDate)}.`);
      notify({ userId: c.surgeonId, title: `${pt.name} is ready for surgery`, body: c.procedureName, caseId: c.id });
      break;
    case 'defer':
      assert(b.reason && b.reason.trim(), 400, 'Enter the reason for deferral');
      assert(DATE.test(b.newDate || '') && b.newDate > today, 400, 'Choose a future proposed date');
      c.status = 'DEFERRED'; c.deferral = { date: today, by: me.id, reason: b.reason.trim(), newDate: b.newDate };
      log(c, me, `Deferred: ${b.reason.trim()}`);
      tell('Your operation date has changed', `New proposed date: ${formatDate(b.newDate)}. Your team will contact you.`);
      notify({ role: 'coordinator', title: `${pt.name} deferred`, body: b.reason.trim(), caseId: c.id });
      break;
    case 'resume':
      c.surgeryDate = c.deferral?.newDate && c.deferral.newDate > today ? c.deferral.newDate : addDays(today, 7);
      c.items = rescheduleItems(c.items, c.surgeryDate, today); c.status = 'PREPARATION'; c.flags = {};
      log(c, me, `Preparation resumed for ${c.surgeryDate}`);
      tell('Your operation is rescheduled', `New date: ${formatDate(c.surgeryDate)}. Your preparation list has been updated.`);
      break;
    case 'confirm':
      c.status = 'SCHEDULED'; log(c, me, 'Scheduled on the OT list');
      tell('Your operation is scheduled', `${formatDate(c.surgeryDate)}. Arrive at the admission desk by 7:00 am.`);
      notify({ userId: c.surgeonId, title: `${pt.name} scheduled for ${formatDate(c.surgeryDate)}`, body: c.procedureName, caseId: c.id });
      break;
    case 'cancel':
      assert(CANCEL_CATEGORIES.includes(b.category), 400, 'Choose a cancellation reason category');
      assert(b.reason && b.reason.trim(), 400, 'Describe what happened');
      c.status = 'CANCELLED'; c.cancellation = { date: today, by: me.id, category: b.category, reason: b.reason.trim() };
      log(c, me, `Cancelled: ${b.category}`);
      tell('Your operation has been cancelled', 'Your surgical team will contact you to arrange a new date.');
      break;
    case 'operate':
      c.status = 'COMPLETED'; c.operation = { date: today, durationMin: Math.max(10, Number(b.durationMin) || 60), notes: b.notes || '' };
      log(c, me, `Operation recorded (${c.operation.durationMin} min)`);
      break;
    case 'discharge': {
      const t = db.types.find((x) => x.id === c.templateId);
      const r = complicationRisk(c, riskInput(pt), t);
      const plan = recoveryPlanFor(r.tier, db.rules);
      c.status = 'DISCHARGED';
      c.discharge = { date: today, plan, risk: { probability: r.probability, level: r.tier, tier: r.tier, factors: r.factors, model: r.model, date: today } };
      log(c, 'MedSync', `Complication risk estimate ${Math.round(r.probability * 100)}% (${r.tier}, rule-based). Check-ins every ${plan.everyDays === 1 ? 'day' : `${plan.everyDays} days`} for ${plan.days} days`);
      tell('Your recovery check-ins have started', `Please complete a short check-in ${plan.everyDays === 1 ? 'every day' : `every ${plan.everyDays} days`}.`);
      break;
    }
    case 'recover':
      c.status = 'RECOVERED'; c.closedOn = today; log(c, me, 'Closed as recovered');
      tell('Your recovery watch is complete', 'Contact the hospital if anything changes.');
      break;
    default: fail(400, 'Unknown action');
  }
  c.updatedAt = now();
  audit(me, `Case action: ${action}`, `${pt.name} · ${c.procedureName}`);
  return caseOut(c);
}

function assessment(me, c, b, today) {
  allow(me, 'anaesthetist');
  assert(PREOP.includes(c.status), 400, 'Assessment can only be recorded before surgery');
  assert(['ASA I', 'ASA II', 'ASA III', 'ASA IV'].includes(b.asa), 400, 'Choose an ASA grade');
  c.assessment = { ...(c.assessment || {}), date: today, by: me.id, asa: b.asa, airway: b.airway, fasting: b.fasting, medicineHolds: b.medicineHolds, notes: b.notes };
  if (typeof b.abnormal === 'string') c.labs = { abnormal: b.abnormal.split(',').map((s) => s.trim()).filter(Boolean) };
  const it = c.items.find((i) => i.key === 'anaesth');
  if (it) Object.assign(it, { status: 'completed', completedOn: today, completedBy: me.id });
  if (c.status === 'LISTED') c.status = 'PREPARATION';
  log(c, me, `Recorded pre-anaesthesia assessment (${b.asa})`);
  const text = [b.fasting && `Fasting: ${b.fasting}`, b.medicineHolds && `Medicines: ${b.medicineHolds}`].filter(Boolean).join('\n');
  if (text) {
    c.messages.push({ id: uid('msg'), date: today, from: me.id, text });
    notify({ userId: patientUserId(c.patientId), title: 'New instructions from your anaesthetist', body: 'Open MedSync to read them.', caseId: c.id });
  }
  audit(me, 'Recorded anaesthesia assessment', c.procedureName);
  return caseOut(c);
}

// ---------- standby cover (protect theatre time) ----------
// Real backend: add the same two endpoints, POST /procedures/:id/standby and POST /procedures/:id/standby/fill.
function standby(me, c, b, today) {
  allow(me, 'surgeon', 'coordinator');
  if (!b.forCaseId) {
    assert(c.standby, 400, 'This patient is not on standby');
    log(c, me, 'Removed from standby'); c.standby = null; return caseOut(c);
  }
  const target = getCase(me, b.forCaseId);
  assert(c.status === 'READY', 400, 'Only a patient who is ready for surgery can be put on standby');
  assert(c.surgeryDate > target.surgeryDate, 400, 'The standby patient must be booked later than the slot');
  assert(target.surgeryDate > today, 400, 'The slot is not in the future');
  const tp = patientById(target.patientId); const cp = patientById(c.patientId);
  c.standby = { forCaseId: target.id, slotDate: target.surgeryDate, date: today, by: me.id };
  log(c, me, `Put on standby for the ${formatDate(target.surgeryDate)} slot of ${tp.name}`);
  log(target, me, `${cp.name} put on standby for this slot`);
  notify({ userId: patientUserId(c.patientId), title: 'You may be called for an earlier operation', body: `The hospital may move your operation to ${formatDate(target.surgeryDate)}. Keep your phone on; we will confirm before you come.`, caseId: c.id });
  notify({ role: 'coordinator', title: `Standby arranged: ${cp.name}`, body: `Cover for ${tp.name} on ${formatDate(target.surgeryDate)}`, caseId: target.id });
  audit(me, 'Arranged standby cover', `${cp.name} for ${tp.name}`);
  return caseOut(c);
}

function fillSlot(me, c, b, today) {
  allow(me, 'surgeon', 'coordinator');
  const target = getCase(me, b.forCaseId);
  assert(['CANCELLED', 'DEFERRED'].includes(target.status), 409, 'The slot is still taken. Fill it only after the original case is cancelled or deferred.');
  assert(target.surgeryDate > today, 400, 'The slot is not in the future');
  assert(c.status === 'READY', 400, 'Only a patient who is ready for surgery can fill the slot');
  assert(c.surgeryDate > target.surgeryDate, 400, 'The patient is already booked on or before this date');
  const tp = patientById(target.patientId); const cp = patientById(c.patientId);
  const from = c.surgeryDate;
  c.surgeryDate = target.surgeryDate; c.items = rescheduleItems(c.items, c.surgeryDate, today); c.standby = null;
  c.flags = { ...(c.flags || {}), confirmAsked: false };
  target.slotFilledBy = { caseId: c.id, date: today, by: me.id };
  log(c, me, `Moved from ${formatDate(from)} into the freed slot on ${formatDate(c.surgeryDate)}`);
  log(target, me, `Freed slot filled by ${cp.name}`);
  notify({ userId: patientUserId(c.patientId), title: 'Your operation has been moved earlier', body: `New date: ${formatDate(c.surgeryDate)}. Please follow the fasting instructions for the new date.`, caseId: c.id });
  notify({ userId: c.surgeonId, title: `Slot filled: ${cp.name} moved to ${formatDate(c.surgeryDate)}`, body: `Replaces ${tp.name}`, caseId: c.id });
  notify({ role: 'coordinator', title: `Slot filled on ${formatDate(c.surgeryDate)}`, body: `${cp.name} replaces ${tp.name}`, caseId: c.id });
  audit(me, 'Filled freed theatre slot', `${cp.name} replaces ${tp.name}`);
  return caseOut(c);
}

// ---------- readiness ----------
const mayAct = (role, it) => role === it.owner || (role === 'coordinator' && it.owner === 'patient');
const startPrep = (c) => { if (c.status === 'LISTED') c.status = 'PREPARATION'; };

function addTask(me, b, today) {
  allow(me, ...CLINICAL);
  const c = getCase(me, b.procedureId);
  assert(PREOP.includes(c.status), 400, 'Tasks can only be added before surgery');
  assert(b.title && b.title.trim(), 400, 'Enter the task');
  assert(['patient', 'coordinator', 'anaesthetist', 'surgeon'].includes(b.owner), 400, 'Choose who is responsible');
  assert(DATE.test(b.deadline || '') && b.deadline >= today && b.deadline <= c.surgeryDate, 400, 'Deadline must be between today and the surgery date');
  const it = { id: uid('it'), procedureId: c.id, key: `custom_${Date.now()}`, title: b.title.trim(), titleUr: '', description: (b.description || '').trim(), owner: b.owner, category: b.owner === 'patient' ? 'investigation' : 'referral', priority: ['high', 'medium', 'low'].includes(b.priority) ? b.priority : 'medium', mandatory: b.mandatory !== false, patientTask: b.owner === 'patient', dayOf: false, reason: `Added by ${me.name}`, offsetDays: 0, deadline: b.deadline, status: 'pending', escalationLevel: 0, completedOn: null, completedBy: null, note: '', attachment: null };
  c.items.push(it); c.items.sort((a, x) => a.deadline.localeCompare(x.deadline));
  log(c, me, `Added task "${it.title}"`);
  if (b.owner === 'patient') notify({ userId: patientUserId(c.patientId), title: `New preparation task: ${it.title}`, body: `Due ${b.deadline}`, caseId: c.id });
  audit(me, 'Added readiness task', it.title);
  return it;
}

function updateTask(me, c, it, b, today) {
  allow(me, ...CLINICAL);
  assert(PREOP.includes(c.status) || c.status === 'DEFERRED', 400, 'The readiness plan is closed for this case');
  if (b.action !== 'edit') assert(mayAct(me.role, it), 403, 'This task is owned by another role');
  switch (b.action) {
    case 'start': it.status = 'in_progress'; break;
    case 'complete': Object.assign(it, { status: 'completed', completedOn: today, completedBy: me.id, note: b.note || it.note }); break;
    case 'return':
      assert(b.reason && b.reason.trim(), 400, 'Explain what needs to be fixed');
      Object.assign(it, { status: 'pending', completedOn: null, note: `Returned: ${b.reason.trim()}` });
      notify({ userId: patientUserId(c.patientId), kind: 'escalation', title: `Please redo: ${it.title}`, body: b.reason.trim(), caseId: c.id });
      break;
    case 'not_required':
      assert(!it.dayOf, 400, 'Day-of-surgery instructions cannot be removed');
      assert(b.reason && b.reason.trim(), 400, 'Enter the reason');
      Object.assign(it, { status: 'not_required', completedOn: today, completedBy: me.id, note: b.reason.trim() });
      break;
    case 'reopen': Object.assign(it, { status: 'pending', completedOn: null, completedBy: null }); break;
    case 'edit':
      assert(['surgeon', 'coordinator'].includes(me.role), 403, 'Only the surgeon or coordinator can edit tasks');
      if (b.deadline) { assert(b.deadline <= c.surgeryDate, 400, 'Deadline cannot be after the surgery date'); it.deadline = b.deadline; if (it.status === 'overdue' && b.deadline >= today) { it.status = 'pending'; it.escalationLevel = 0; } }
      if (['high', 'medium', 'low'].includes(b.priority)) it.priority = b.priority;
      if (typeof b.description === 'string') it.description = b.description.trim();
      break;
    default: fail(400, 'Unknown action');
  }
  startPrep(c);
  log(c, me, `${{ start: 'Started', complete: 'Completed', return: 'Returned', not_required: 'Marked not required', reopen: 'Reopened', edit: 'Edited' }[b.action]} "${it.title}"`);
  audit(me, `Readiness task: ${b.action}`, it.title);
  return it;
}

function submitTask(me, c, it, form, today) {
  allow(me, 'patient');
  assert(c.patientId === me.patientId, 403, 'You can only access your own records');
  assert(it.patientTask, 403, 'This task is handled by your hospital team');
  assert(PREOP.includes(c.status), 400, 'Your preparation plan is closed');
  assert(['pending', 'overdue'].includes(it.status), 400, 'This task is already submitted or completed');
  const file = form?.get?.('file');
  const needsCheck = ['investigation', 'blood'].includes(it.category);
  if (needsCheck && it.category === 'investigation') assert(file && typeof file !== 'string', 400, 'Attach the report (photo or PDF)');
  if (needsCheck) Object.assign(it, { status: 'in_progress', completedOn: today, note: file && typeof file !== 'string' ? `Uploaded: ${file.name}` : 'Patient confirmed', attachment: keepFile(file) });
  else Object.assign(it, { status: 'completed', completedOn: today, completedBy: me.id });
  c.lastPatientActivity = today; startPrep(c);
  log(c, me, needsCheck ? `Submitted "${it.title}" for checking` : `Confirmed "${it.title}"`);
  if (needsCheck) notify({ role: 'coordinator', title: `${me.name} submitted: ${it.title}`, body: file?.name ? `File: ${file.name}` : 'Waiting for your check', caseId: c.id });
  return it;
}

// ---------- recovery ----------
function checkin(me, form, today) {
  allow(me, 'patient');
  const b = formObject(form);
  const c = db.cases.find((x) => x.patientId === me.patientId && RECOVERY.includes(x.status) && (!b.procedureId || x.id === b.procedureId));
  assert(c, 400, 'Recovery check-ins start after you are discharged from hospital');
  const data = {
    generalStatus: b.generalStatus || 'same', symptoms: b.symptoms || [], temp: Number(b.temp), pain: Number(b.pain), wound: b.wound, eating: b.eating, mobility: b.mobility,
    drain: b.drain === '' || b.drain == null ? '' : Number(b.drain), bleeding: b.bleeding === 'true', breathless: b.breathless === 'true', notes: (b.notes || '').slice(0, 2000),
  };
  assert(Number.isFinite(data.temp) && data.temp >= 34 && data.temp <= 43, 400, 'Enter a temperature between 34 and 43 °C');
  assert(Number.isInteger(data.pain) && data.pain >= 0 && data.pain <= 10, 400, 'Pain must be between 0 and 10');
  const result = scoreCheckin(data);
  const worsening = isWorsening([...c.checkins, { score: result.score }]);
  const threshold = c.discharge.plan.threshold;
  const alertType = result.redFlag ? 'redflag' : worsening ? 'trend' : result.score >= threshold ? 'threshold' : null;
  const photo = form?.get?.('photo');
  const kept = keepFile(photo);
  const ci = { id: uid('ci'), procedureId: c.id, date: today, ...data, photo: Boolean(kept), photoUrl: kept?.url || null, ...result };
  c.checkins.push(ci);
  c.lastPatientActivity = today; c.flags = { ...(c.flags || {}), silent: false };
  if (c.status === 'DISCHARGED') c.status = 'RECOVERY';
  log(c, me, `Submitted recovery check-in (score ${result.score})`);
  if (alertType) {
    const severity = alertType === 'redflag' ? 'critical' : alertType === 'trend' ? 'high' : 'medium';
    const message = alertType === 'redflag' ? `Red flag: ${result.reasons.join(', ')}. Patient advised to go to Emergency.`
      : alertType === 'trend' ? `Worsening for 3 check-ins in a row: ${result.reasons.join(', ')}` : `Score ${result.score} reached the alert threshold (${threshold}): ${result.reasons.join(', ')}`;
    c.alerts.push({ id: uid('al'), date: today, type: alertType, severity, message, status: 'open', response: null, respondedBy: null, respondedOn: null });
    log(c, 'MedSync', `Recovery alert sent for review (${severity})`);
    notify({ userId: c.surgeonId, kind: 'alert', title: `${severity === 'critical' ? 'Urgent: ' : ''}Recovery alert for ${me.name}`, body: message, caseId: c.id });
    if (severity === 'critical') notify({ role: 'coordinator', kind: 'alert', title: `Urgent review: ${me.name}`, body: message, caseId: c.id });
  }
  return { checkIn: ci, redFlag: result.redFlag, alertType, reasons: result.reasons, notice: 'MedSync does not diagnose. Concerning answers are flagged for review by your surgical team; in an emergency go to the Emergency department or call Rescue 1122.' };
}

// ---------- analytics ----------
function analytics(today) {
  const since = addDays(today, -13);
  const stages = Object.fromEntries(['LISTED', 'PREPARATION', 'READY', 'SCHEDULED', 'COMPLETED', 'DISCHARGED', 'RECOVERY', 'RECOVERED', 'DEFERRED', 'CANCELLED'].map((s) => [s, 0]));
  db.cases.forEach((c) => { stages[c.status] = (stages[c.status] || 0) + 1; });
  const preop = db.cases.filter((c) => PREOP.includes(c.status)).map(caseOut);
  const byStatus = { pending: 0, in_progress: 0, completed: 0, overdue: 0, not_required: 0 };
  let highOpen = 0;
  preop.forEach((c) => c.items.forEach((i) => { byStatus[i.status] += 1; if (i.priority === 'high' && ['pending', 'overdue', 'in_progress'].includes(i.status)) highOpen += 1; }));
  const totalItems = Object.values(byStatus).reduce((a, x) => a + x, 0);
  const risk = { high: 0, medium: 0, low: 0 };
  preop.forEach((c) => { if (c.risk) risk[c.risk.level] += 1; });
  const cancel = {};
  db.cases.filter((c) => c.status === 'CANCELLED').forEach((c) => { const k = c.cancellation?.category || 'Not recorded'; cancel[k] = (cancel[k] || 0) + 1; });
  const allCi = db.cases.flatMap((c) => c.checkins).filter((x) => x.date >= since);
  const alerts = {};
  db.cases.flatMap((c) => c.alerts).forEach((a) => { const k = `${a.type}|${a.status}`; alerts[k] = (alerts[k] || 0) + 1; });
  return {
    generatedAt: now(), today, totalProcedures: db.cases.length, stages,
    readiness: { totalItems, byStatus, completionRate: totalItems ? (byStatus.completed + byStatus.not_required) / totalItems : null, highPriorityOpen: highOpen },
    upcoming: { next7Days: preop.filter((c) => c.surgeryDate >= today && c.surgeryDate <= addDays(today, 7)).length, next14Days: preop.filter((c) => c.surgeryDate >= today && c.surgeryDate <= addDays(today, 14)).length },
    readinessByCase: preop.map((c) => { const s = readinessSummary(c); return { id: c.id, procedureName: c.procedureName, surgeryDate: c.surgeryDate, patientId: c.patientId, total: s.total, done: s.done, overdue: s.overdue, risk: c.risk?.level || null }; }),
    risk: { ...risk, source: 'rule-based', method: 'rule-based (not a machine-learning model)' },
    cancellations: Object.entries(cancel).map(([category, n]) => ({ category, n })),
    recovery: {
      checkinsByDay: Array.from({ length: 14 }, (_, i) => addDays(since, i)).map((dt) => ({ date: dt, n: allCi.filter((x) => x.date === dt).length, redFlags: allCi.filter((x) => x.date === dt && x.redFlag).length })),
      checkinsLast14Days: allCi.length,
      alerts: Object.entries(alerts).map(([k, n]) => { const [type, status] = k.split('|'); return { type, status, n }; }),
    },
  };
}

// ---------- daily checks (overdue, escalation, reminders) ----------
function dailyChecks(me, today) {
  let events = 0;
  const open = db.cases.filter((c) => PREOP.includes(c.status) || RECOVERY.includes(c.status));
  for (const c of open) {
    const pt = patientById(c.patientId); const pu = patientUserId(c.patientId);
    const days = diffDays(c.surgeryDate, today);
    if (PREOP.includes(c.status)) {
      for (const it of c.items) {
        if (['completed', 'not_required', 'in_progress'].includes(it.status)) continue;
        const left = diffDays(it.deadline, today);
        if (it.status === 'pending' && left < 0) {
          it.status = 'overdue'; it.escalationLevel = 1; c.preopOverdueCount = (c.preopOverdueCount || 0) + 1;
          log(c, 'MedSync', `"${it.title}" is overdue and was escalated to the pre-op coordinator`);
          notify({ role: 'coordinator', kind: 'escalation', title: `Overdue: ${it.title}`, body: `${pt.name} · surgery in ${days} days`, caseId: c.id }); events++;
        } else if (it.status === 'overdue' && -left >= db.rules.escalateToSurgeonAfterDays && it.escalationLevel < 2) {
          it.escalationLevel = 2; log(c, 'MedSync', `"${it.title}" is still overdue and was escalated to the surgeon`);
          notify({ userId: c.surgeonId, kind: 'escalation', title: `Still overdue: ${it.title}`, body: `${pt.name} needs attention before the operation.`, caseId: c.id }); events++;
        }
        if (it.patientTask && it.status === 'pending' && pu && it.lastReminderOn !== today && (left === 0 || db.rules.reminderDaysBefore.includes(left))) {
          it.lastReminderOn = today; notify({ userId: pu, kind: 'reminder', title: left === 0 ? `Due today: ${it.title}` : `Reminder: ${it.title}`, body: left === 0 ? 'Please complete this today.' : `Due in ${left} day(s).`, caseId: c.id }); events++;
        }
      }
      const r = cancellationRisk(c, riskInput(pt), today, db.rules);
      if (r?.level === 'high' && !c.flags?.flaggedHigh) {
        c.flags = { ...(c.flags || {}), flaggedHigh: true };
        notify({ userId: c.surgeonId, kind: 'risk', title: `${pt.name} is at high risk of cancellation`, body: r.factors[0]?.label || '', caseId: c.id }); events++;
      }
    } else if (c.discharge?.plan) {
      const last = c.checkins[c.checkins.length - 1]?.date || c.discharge.date;
      if (diffDays(today, last) >= c.discharge.plan.everyDays && pu && c.flags?.lastCheckinReminder !== today) {
        c.flags = { ...(c.flags || {}), lastCheckinReminder: today };
        notify({ userId: pu, kind: 'reminder', title: 'Your recovery check-in is due', body: 'It takes about one minute.', caseId: c.id }); events++;
      }
    }
  }
  audit(me, 'Daily checks ran', `${events} reminders/escalations`);
  return { events, checked: open.length, date: today };
}

export const DEMO_DEFAULT_RULES = DEFAULT_RULES;
