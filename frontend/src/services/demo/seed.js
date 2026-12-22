/**
 * DEMO DATA ONLY – fictional patients, staff and procedures for demo mode (no backend needed).
 * Dates are relative to today, so the demo always looks current.
 */
import { generatePlan } from '../planGenerator';
import { scoreCheckin } from '../recoveryScoring';
import { complicationRisk, recoveryPlanFor } from '../riskEngine';
import { addDays, todayISO } from '../../utils/date';
import { uid } from '../../utils/id';

export const DEMO_PASSWORD = 'Demo@1234';

export const DEFAULT_RULES = {
  reminderDaysBefore: [3, 1],
  escalateToSurgeonAfterDays: 1,
  confirmWithinDays: 2,
  risk: { high: 0.55, medium: 0.3 },
  recovery: {
    high: { threshold: 3, everyDays: 1, days: 14 },
    medium: { threshold: 4, everyDays: 1, days: 10 },
    low: { threshold: 5, everyDays: 2, days: 7 },
  },
  conditionalItems: [
    { when: 'Diabetes', item: { key: 'hba1c', title: 'Fasting blood sugar / HbA1c', titleUr: 'خالی پیٹ شوگر / ایچ بی اے ون سی', description: 'Blood test to check diabetes control before surgery.', owner: 'patient', offsetDays: 4, mandatory: true, patientTask: true, dayOf: false, category: 'investigation', priority: 'high' } },
    { when: 'Hypertension', item: { key: 'cardio', title: 'Cardiology fitness review', titleUr: 'دل کے ڈاکٹر سے فٹنس', description: 'Book and record a cardiology fitness opinion.', owner: 'coordinator', offsetDays: 3, mandatory: true, patientTask: false, dayOf: false, category: 'referral', priority: 'high' } },
    { when: 'Cardiac disease', item: { key: 'echo', title: 'Echocardiography', titleUr: 'ایکو کارڈیوگرافی', description: 'Echocardiography report required for anaesthesia.', owner: 'patient', offsetDays: 4, mandatory: true, patientTask: true, dayOf: false, category: 'investigation', priority: 'high' } },
  ],
};

const item = (key, title, titleUr, owner, offsetDays, description, extra = {}) => ({
  key, title, titleUr, owner, offsetDays, description, mandatory: true, patientTask: owner === 'patient', dayOf: false, category: 'investigation', priority: 'medium', ...extra,
});
const CBC = item('cbc', 'Complete blood count (CBC)', 'خون کا مکمل ٹیسٹ (سی بی سی)', 'patient', 5, 'Blood test at the hospital or an approved laboratory. Upload the report.', { priority: 'high' });
const ANAES = item('anaesth', 'Pre-anaesthesia assessment', 'بے ہوشی سے پہلے معائنہ', 'anaesthetist', 2, 'Assessment of fitness for anaesthesia, fasting and medicine instructions.', { category: 'assessment', priority: 'high' });
const CONSENT = item('consent', 'Informed consent signed', 'رضامندی فارم پر دستخط', 'surgeon', 2, 'Surgeon explains the procedure and records signed consent.', { category: 'consent', priority: 'high' });
const MEDHOLD = item('medhold', 'Hold medicines as advised by your doctor', 'ڈاکٹر کی ہدایت کے مطابق دوائیں روکیں', 'patient', 1, 'Follow the medicine instructions given by your anaesthetist.', { category: 'medication', dayOf: true });
const FASTING = item('fasting', 'Start fasting from midnight before surgery', 'آپریشن سے پہلے رات بارہ بجے کے بعد کچھ نہ کھائیں پئیں', 'patient', 0, 'Nothing to eat after midnight unless your anaesthetist advised otherwise.', { category: 'fasting', dayOf: true, priority: 'high' });
const DONOR = item('donors', 'Arrange one blood donor', 'ایک خون عطیہ کرنے والے کا انتظام کریں', 'patient', 2, 'One donor should visit the blood bank for screening before surgery.', { category: 'blood' });
const US_ABD = item('us_abd', 'Abdominal ultrasound report', 'پیٹ کا الٹراساؤنڈ', 'patient', 5, 'Upload the ultrasound report.');
const RBS = item('rbs', 'Random blood sugar', 'شوگر کا ٹیسٹ', 'patient', 5, 'Blood sugar test. Upload the report.');

const TYPES = [
  { id: 'tpl_lapchole', code: 'tpl_lapchole', name: 'Laparoscopic cholecystectomy', durationMin: 75, complicationBase: 0.3, active: true, items: [CBC, item('lft', 'Liver function tests (LFT)', 'جگر کے ٹیسٹ (ایل ایف ٹی)', 'patient', 5, 'Blood test for liver function. Upload the report.', { priority: 'high' }), US_ABD, item('viral', 'Hepatitis B & C screening', 'ہیپاٹائٹس بی اور سی کا ٹیسٹ', 'patient', 5, 'Screening required before surgery.'), ANAES, CONSENT, DONOR, MEDHOLD, FASTING] },
  { id: 'tpl_hernia', code: 'tpl_hernia', name: 'Inguinal hernia repair (open mesh)', durationMin: 60, complicationBase: 0.2, active: true, items: [CBC, RBS, item('ecg', 'ECG', 'ای سی جی', 'patient', 4, 'Electrocardiogram at the hospital ECG room.', { priority: 'high' }), ANAES, CONSENT, MEDHOLD, FASTING] },
  { id: 'tpl_thyroid', code: 'tpl_thyroid', name: 'Total thyroidectomy', durationMin: 120, complicationBase: 0.35, active: true, items: [CBC, item('tft', 'Thyroid function tests', 'تھائیرائیڈ کے ٹیسٹ', 'patient', 5, 'Thyroid blood tests. Upload the report.', { priority: 'high' }), item('us_neck', 'Neck ultrasound report', 'گردن کا الٹراساؤنڈ', 'patient', 5, 'Upload the neck ultrasound report.'), item('ent', 'Vocal cord check (ENT referral)', 'گلے کا معائنہ (ای این ٹی)', 'coordinator', 4, 'Book the ENT vocal cord examination and record the result.', { category: 'referral' }), ANAES, CONSENT, DONOR, MEDHOLD, FASTING] },
  { id: 'tpl_appendix', code: 'tpl_appendix', name: 'Laparoscopic interval appendicectomy', durationMin: 60, complicationBase: 0.25, active: true, items: [CBC, US_ABD, ANAES, CONSENT, FASTING] },
  { id: 'tpl_pilonidal', code: 'tpl_pilonidal', name: 'Excision of pilonidal sinus', durationMin: 45, complicationBase: 0.4, active: true, items: [CBC, RBS, ANAES, CONSENT, FASTING] },
];

/** Fictional CNIC numbers for demo patients (13 digits, stored without dashes). */
const CNIC = {'p1': '3740500010012', 'p2': '3740500010024', 'p3': '3740500010036', 'p4': '3740500010048', 'p5': '3740500010052', 'p6': '3740500010064', 'p7': '3740500010076', 'p8': '3740500010088', 'p9': '6110100010091', 'p10': '3740500010102', 'p11': '1730100010114', 'p12': '3740500010125', 'p13': '3740500010137'};

const PATIENTS = [
  ['p1', 'MS-1001', 'Ayesha Bibi (demo)', 42, 'Female', '0301-5550142', 'Attock', 'ur', ['Diabetes'], 31, false, false, 'Imran (husband)'],
  ['p2', 'MS-1002', 'Muhammad Iqbal (demo)', 61, 'Male', '0333-5550388', 'Hazro', 'ur', ['Diabetes'], 28, true, false, 'Usman (son)'],
  ['p3', 'MS-1003', 'Ghulam Rasool (demo)', 58, 'Male', '0345-5550397', 'Fateh Jang', 'ur', ['Hypertension'], 26, false, true, 'Shahid (son)'],
  ['p4', 'MS-1004', 'Fatima Noor (demo)', 35, 'Female', '0312-5550421', 'Rawalpindi', 'en', [], 24, false, false, 'Ali (brother)'],
  ['p5', 'MS-1005', 'Zubair Hussain (demo)', 29, 'Male', '0300-5550405', 'Taxila', 'en', [], 23, false, false, 'Hamid (father)'],
  ['p6', 'MS-1006', 'Nasreen Akhtar (demo)', 50, 'Female', '0321-5550399', 'Wah Cantt', 'ur', ['Hypertension'], 29, false, false, 'Sadia (daughter)'],
  ['p7', 'MS-1007', 'Saima Parveen (demo)', 45, 'Female', '0302-5550376', 'Attock', 'ur', [], 27, false, false, 'Naveed (husband)'],
  ['p8', 'MS-1008', 'Tariq Mehmood (demo)', 39, 'Male', '0346-5550381', 'Hasan Abdal', 'ur', [], 30, true, false, 'Asif (brother)'],
  ['p9', 'MS-1009', 'Kamran Ali (demo)', 47, 'Male', '0334-5550430', 'Islamabad', 'en', [], 32, false, false, 'Nadia (wife)'],
  ['p10', 'MS-1010', 'Asma Shaheen (demo)', 38, 'Female', '0313-5550402', 'Attock', 'ur', ['Thyroid disorder'], 26, false, false, 'Kashif (husband)'],
  ['p11', 'MS-1011', 'Bilal Khan (demo)', 33, 'Male', '0311-5550455', 'Peshawar', 'en', [], 25, false, false, 'Sara (sister)'],
  ['p12', 'MS-1012', 'Hamza Ahmed (demo)', 27, 'Male', '0300-5550468', 'Attock', 'ur', [], 24, false, false, 'Waqas (brother)'],
  ['p13', 'MS-1013', 'Rubina Kausar (demo)', 44, 'Female', '0315-5550473', 'Kamra', 'ur', [], 27, false, false, 'Jamil (husband)'],
];

export function buildSeed() {
  const T = todayISO();
  const d = (n) => addDays(T, n);
  const now = new Date().toISOString();
  const db = { version: 3, rules: structuredClone(DEFAULT_RULES), types: structuredClone(TYPES), patients: [], users: [], cases: [], notifications: [], audit: [] };

  for (const [id, mrn, name, age, gender, phone, city, language, comorbidities, bmi, smoker, previousNoShow, attendant] of PATIENTS) {
    db.patients.push({ id, mrn, cnic: CNIC[id], name, age, gender, phone, city, language, comorbidities, bmi, smoker, previousNoShow, attendant, createdAt: now, updatedAt: now });
  }
  const mk = (id, o) => { const u = { id, password: DEMO_PASSWORD, active: true, approval: 'approved', verified: true, patientId: null, createdAt: now, ...o }; db.users.push(u); return u; };
  const U = {
    admin: mk('u_admin', { name: 'Imran Shah', email: 'admin@medsync.demo', role: 'admin', title: 'System administrator' }),
    sur1: mk('u_sur1', { name: 'Dr. Farhan Qureshi', email: 'surgeon@medsync.demo', role: 'surgeon', title: 'Consultant General Surgeon' }),
    sur2: mk('u_sur2', { name: 'Dr. Sana Malik', email: 'sana@medsync.demo', role: 'surgeon', title: 'Senior Registrar, Surgery' }),
    ana: mk('u_ana', { name: 'Dr. Hina Raza', email: 'anaesthetist@medsync.demo', role: 'anaesthetist', title: 'Consultant Anaesthetist' }),
    coo: mk('u_coo', { name: 'Nurse Rabia Khan', email: 'nurse@medsync.demo', role: 'coordinator', title: 'Pre-op nurse coordinator' }),
    pat1: mk('u_pat1', { name: 'Ayesha Bibi (demo)', email: 'patient@medsync.demo', role: 'patient', title: 'Patient', patientId: 'p1' }),
    pat2: mk('u_pat2', { name: 'Muhammad Iqbal (demo)', email: 'recovery@medsync.demo', role: 'patient', title: 'Patient', patientId: 'p2' }),
  };
  mk('u_pending', { name: 'Dr. Ahmed Raza (pending)', email: 'pending@medsync.demo', role: 'surgeon', title: 'Registrar', approval: 'pending' });
  const pat = (k) => db.patients.find((p) => p.id === k);
  const typ = (k) => db.types.find((t) => t.id === k);

  function makeCase({ p, type, surgeon, listed, surgery, stage, items = {}, allDone = false, assessment, labs, lastActivity = -1, confirmed, extra = {} }) {
    const patient = pat(p); const t = typ(type);
    const listedOn = d(listed); const surgeryDate = d(surgery);
    const id = uid('case');
    const plan = generatePlan({ template: t, patient, surgeryDate, today: listedOn, rules: db.rules }).map((it) => {
      const ov = it.key in items ? items[it.key] : allDone && !it.dayOf ? ['completed', -1] : null;
      const base = { ...it, procedureId: id, description: it.description || '', priority: it.priority || 'medium', note: '', attachment: null, completedBy: null, completedOn: null };
      if (!ov) return base;
      const [status, when, note] = ov;
      return { ...base, status, completedOn: ['completed', 'in_progress'].includes(status) ? d(when ?? -1) : null, completedBy: status === 'completed' ? ({ patient: U.coo.id, coordinator: U.coo.id, anaesthetist: U.ana.id, surgeon: U[surgeon].id })[it.owner] : null, escalationLevel: status === 'overdue' ? when : 0, note: note || '' };
    });
    const c = {
      id, patientId: p, surgeonId: U[surgeon].id, anaesthetistId: U.ana.id, coordinatorId: U.coo.id, templateId: type, procedureName: t.name,
      listedOn, surgeryDate, status: stage, items: plan,
      assessment: assessment || (allDone ? { date: d(surgery - 2), by: U.ana.id, asa: 'ASA II', airway: 'Mallampati II', fasting: 'Nothing to eat after midnight.', medicineHolds: 'As advised by the surgeon.', notes: 'Fit for surgery.' } : null),
      labs: { abnormal: labs || [] }, lastPatientActivity: d(lastActivity), confirmations: confirmed != null ? { patient: d(confirmed) } : {},
      preopOverdueCount: 0, flags: {}, standby: null, deferral: null, cancellation: null, operation: null, discharge: null, closedOn: null,
      checkins: [], alerts: [], messages: [], activity: [{ id: uid('act'), date: listedOn, actor: U[surgeon].name, text: `Listed for ${t.name} on ${surgeryDate}` }],
      createdAt: now, updatedAt: now, ...extra,
    };
    db.cases.push(c);
    return c;
  }

  const c1 = makeCase({ p: 'p1', type: 'tpl_lapchole', surgeon: 'sur1', listed: -9, surgery: 4, stage: 'PREPARATION', items: { cbc: ['completed', -6], us_abd: ['completed', -5], viral: ['in_progress', -3, 'Uploaded: hepatitis_screening.jpg (demo record, no file)'], lft: ['overdue', 1] }, labs: ['Fasting sugar 168 mg/dL'], lastActivity: -3, extra: { preopOverdueCount: 1 } });
  c1.messages.push({ id: uid('msg'), date: d(-5), from: U.sur1.id, text: 'Please get your LFT done at the hospital lab this week, and keep taking your diabetes medicine until we tell you to stop.' });
  const c2 = makeCase({ p: 'p3', type: 'tpl_hernia', surgeon: 'sur1', listed: -12, surgery: 2, stage: 'PREPARATION', items: { cbc: ['completed', -8], rbs: ['completed', -8], consent: ['completed', -4], ecg: ['overdue', 2], cardio: ['overdue', 1] }, lastActivity: -6, extra: { preopOverdueCount: 2, flags: { flaggedHigh: true } } });
  makeCase({ p: 'p4', type: 'tpl_thyroid', surgeon: 'sur2', listed: -2, surgery: 7, stage: 'PREPARATION', items: { cbc: ['completed', -1] } });
  makeCase({ p: 'p5', type: 'tpl_appendix', surgeon: 'sur1', listed: -10, surgery: 1, stage: 'READY', allDone: true, assessment: { date: d(-1), by: U.ana.id, asa: 'ASA I', airway: 'Mallampati I', fasting: 'Nothing to eat after midnight; clear water until 6 am.', medicineHolds: 'None', notes: 'Fit for general anaesthesia.', clearedBy: U.ana.id, clearedOn: d(-1) } });
  makeCase({ p: 'p6', type: 'tpl_lapchole', surgeon: 'sur2', listed: -14, surgery: 3, stage: 'READY', allDone: true, confirmed: -1 });
  makeCase({ p: 'p9', type: 'tpl_lapchole', surgeon: 'sur2', listed: 0, surgery: 10, stage: 'LISTED', lastActivity: 0 });
  // Ready patients booked later – possible standby cover for at-risk slots this week
  makeCase({ p: 'p12', type: 'tpl_appendix', surgeon: 'sur1', listed: -8, surgery: 9, stage: 'READY', allDone: true, confirmed: -1 });
  makeCase({ p: 'p13', type: 'tpl_hernia', surgeon: 'sur1', listed: -9, surgery: 11, stage: 'READY', allDone: true });
  makeCase({ p: 'p10', type: 'tpl_thyroid', surgeon: 'sur2', listed: -16, surgery: 14, stage: 'DEFERRED', allDone: true, labs: ['Free T4 raised'], extra: { deferral: { date: d(-3), by: U.ana.id, reason: 'Thyroid function not optimised (raised free T4). Endocrinology review needed before surgery.', newDate: d(14) } } });
  makeCase({ p: 'p8', type: 'tpl_pilonidal', surgeon: 'sur2', listed: -15, surgery: -2, stage: 'CANCELLED', allDone: true, extra: { cancellation: { date: d(-2), by: U.coo.id, category: 'Patient preparation', reason: 'Patient had breakfast on the morning of surgery; fasting instruction was not understood.' } } });

  function recovery(p, type, surgeon, opDay, duration, checkins, alerts = [], stage = 'RECOVERY') {
    const c = makeCase({ p, type, surgeon, listed: opDay - 15, surgery: opDay, stage, allDone: true, items: { fasting: ['completed', opDay], medhold: ['completed', opDay - 1] } });
    c.operation = { date: d(opDay), durationMin: duration, notes: 'Uneventful procedure.' };
    const risk = complicationRisk(c, pat(p), typ(type));
    c.discharge = { date: d(opDay + 1), plan: recoveryPlanFor(risk.tier, db.rules), risk: { probability: risk.probability, level: risk.tier, tier: risk.tier, factors: risk.factors, model: risk.model, date: d(opDay + 1) } };
    c.checkins = checkins.map(({ on, ...ci }) => ({ id: uid('ci'), procedureId: c.id, date: d(on), drain: '', photo: false, photoUrl: null, ...ci, ...scoreCheckin(ci) }));
    c.alerts = alerts.map(({ on, ...a }) => ({ id: uid('al'), date: d(on), response: null, respondedBy: null, respondedOn: null, ...a }));
    return c;
  }
  const base = { generalStatus: 'same', symptoms: [], wound: 'normal', eating: 'normal', mobility: 'limited', bleeding: false, breathless: false, notes: '' };
  const c6 = recovery('p2', 'tpl_hernia', 'sur1', -5, 85, [
    { ...base, on: -4, temp: 37.2, pain: 5, eating: 'reduced' },
    { ...base, on: -3, temp: 37.4, pain: 4, generalStatus: 'better' },
    { ...base, on: -2, temp: 37.8, pain: 5, wound: 'red', notes: 'Wound feels warm.' },
    { ...base, on: -1, temp: 38.2, pain: 6, wound: 'swollen', eating: 'reduced', generalStatus: 'worse', symptoms: ['Fever', 'Swelling'], notes: 'More pain at night.' },
  ], [
    { on: -2, type: 'threshold', severity: 'medium', message: 'Score 3 reached the alert threshold: raised temperature, pain, redness around wound', status: 'advised', response: 'Keep the wound dry, take paracetamol as prescribed and check in again tomorrow.', respondedBy: U.sur1.id, respondedOn: d(-2) },
    { on: -1, type: 'trend', severity: 'high', message: 'Worsening for 3 check-ins in a row: fever 38.2°C, moderate pain, wound swelling', status: 'open' },
  ]);
  c6.messages.push({ id: uid('msg'), date: d(-2), from: U.sur1.id, text: 'Keep the wound dry, take paracetamol as prescribed and check in again tomorrow.' });
  recovery('p7', 'tpl_lapchole', 'sur2', -8, 70, [
    { ...base, on: -6, temp: 37.3, pain: 4 },
    { ...base, on: -4, temp: 37.0, pain: 3, mobility: 'normal', generalStatus: 'better' },
    { ...base, on: -2, temp: 36.9, pain: 2, mobility: 'normal', generalStatus: 'better', notes: 'Feeling much better.' },
  ]);
  const done = recovery('p11', 'tpl_appendix', 'sur1', -22, 65, [
    { ...base, on: -20, temp: 37.1, pain: 4 }, { ...base, on: -18, temp: 36.8, pain: 2, mobility: 'normal', generalStatus: 'better' },
  ], [], 'RECOVERED');
  done.closedOn = d(-11);

  const N = (o) => db.notifications.push({ id: uid('n'), date: T, kind: 'info', body: '', caseId: null, toUserId: null, toRole: null, readBy: [], createdAt: now, ...o });
  N({ toRole: 'coordinator', kind: 'escalation', caseId: c2.id, title: 'Overdue: ECG', body: 'Ghulam Rasool (demo) · surgery in 2 days' });
  N({ toUserId: U.sur1.id, kind: 'escalation', caseId: c2.id, title: 'Still overdue: ECG', body: 'Ghulam Rasool (demo) needs attention before the operation.' });
  N({ toUserId: U.sur1.id, kind: 'alert', caseId: c6.id, title: 'Recovery alert for Muhammad Iqbal (demo)', body: 'Worsening for 3 check-ins in a row' });
  N({ toRole: 'coordinator', kind: 'escalation', caseId: c1.id, title: 'Overdue: Liver function tests (LFT)', body: 'Ayesha Bibi (demo) · surgery in 4 days' });
  N({ toRole: 'anaesthetist', caseId: c1.id, title: 'Assessment due: Ayesha Bibi (demo)', body: 'Laparoscopic cholecystectomy in 4 days' });
  N({ toUserId: U.pat1.id, kind: 'escalation', caseId: c1.id, title: 'Your liver function test is overdue', body: 'Please visit the hospital lab today.' });
  N({ toUserId: U.pat2.id, kind: 'reminder', caseId: c6.id, title: 'Your recovery check-in is due', body: 'It takes about one minute.' });
  N({ toRole: 'admin', title: 'Staff account awaiting approval: Dr. Ahmed Raza (pending)', body: 'surgeon · pending@medsync.demo' });
  db.audit.push({ id: uid('aud'), date: T, actor: 'Demo mode', action: 'Loaded DEMO DATA', target: 'Fictional patients, staff and procedures', createdAt: now });
  return db;
}
