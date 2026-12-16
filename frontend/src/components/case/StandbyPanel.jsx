import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Repeat2, UserCheck, ArrowDownToLine } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { useActions, useEnrichedCases, useLookup } from '../../context/hooks';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/date';
import { findStandby, standbyReason, durationOf } from '../../services/standby';
import { Panel, Button, Pill, EmptyState, ConfirmationDialog } from '../ui';

const INTRO = {
  'at-risk': 'This case may be cancelled. These ready patients could take its theatre slot, so the time is not lost.',
  'freed-cancelled': 'This case was cancelled, so its theatre slot is free. Fill it with a patient who is already ready.',
  'freed-deferred': 'This case was deferred, so its theatre slot is free. Fill it with a patient who is already ready.',
};

/** Standby cover for one case's theatre slot (shown on the case page). */
export default function StandbyPanel({ target }) {
  const { state } = useStore();
  const { user } = useAuth();
  const { today } = useLookup();
  const cases = useEnrichedCases();
  const actions = useActions();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const reason = standbyReason(target, today);
  if (!reason) return null;

  const freed = reason !== 'at-risk';
  const canAct = ['surgeon', 'coordinator'].includes(user.role);
  const options = findStandby(target, cases, { templates: state.templates, today });
  const filled = target.slotFilledBy && cases.find((c) => c.id === target.slotFilledBy.caseId);

  const put = async (s) => {
    const ok = await actions.setStandby(s.c.id, target.id);
    if (ok) toast(`${s.c.patient.name} is on standby for ${formatDate(target.surgeryDate)}. The patient was told they may be called earlier.`);
  };
  const fill = async () => {
    setBusy(true);
    const ok = await actions.fillSlot(confirm.c.id, target.id);
    setBusy(false);
    if (ok) toast(`${confirm.c.patient.name} moved to ${formatDate(target.surgeryDate)}. Patient, surgeon and coordinator were notified.`);
    setConfirm(null);
  };

  return (
    <Panel title="Standby cover" subtitle={`Theatre slot ${formatDate(target.surgeryDate)} · ${durationOf(target, state.templates)} min`}>
      {filled ? (
        <p className="callout"><UserCheck size={18} aria-hidden /> Slot filled by <Link className="link" to={`/cases/${filled.id}`}>{filled.patient.name}</Link> ({filled.procedureName}).</p>
      ) : (
        <>
          <p className="small muted standby__intro">{INTRO[reason]}</p>
          {options.length === 0 ? (
            <EmptyState icon={Repeat2} title="No ready patient fits this slot">Patients must be cleared, booked later and fit the slot length.</EmptyState>
          ) : (
            <ul className="standby">
              {options.map((s) => (
                <li key={s.c.id} className={s.onStandby ? 'is-standby' : ''}>
                  <div className="standby__head">
                    <Link to={`/cases/${s.c.id}`} className="cell-title">{s.c.patient.name}</Link>
                    {s.onStandby && <Pill tone="ok">On standby</Pill>}
                  </div>
                  <span className="cell-sub">{s.c.procedureName} · now {formatDate(s.c.surgeryDate)}</span>
                  <ul className="standby__why">{s.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                  {canAct && (
                    <div className="standby__actions">
                      {freed ? (
                        <Button size="sm" icon={ArrowDownToLine} onClick={() => setConfirm(s)}>Move into this slot</Button>
                      ) : s.onStandby ? (
                        <Button size="sm" variant="ghost" onClick={() => actions.setStandby(s.c.id, null).then((ok) => ok && toast('Standby removed.', 'info'))}>Remove standby</Button>
                      ) : (
                        <Button size="sm" variant="secondary" icon={Repeat2} onClick={() => put(s)}>Put on standby</Button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <ConfirmationDialog open={!!confirm} title="Move patient into the free slot?" confirmLabel="Move and notify" busy={busy} onConfirm={fill} onCancel={() => setConfirm(null)}>
        {confirm && <p>{confirm.c.patient.name}'s {confirm.c.procedureName.toLowerCase()} moves from {formatDate(confirm.c.surgeryDate)} to <strong>{formatDate(target.surgeryDate)}</strong>. The day-of-surgery instructions are re-dated and the patient, surgeon and coordinator are notified.</p>}
      </ConfirmationDialog>
    </Panel>
  );
}
