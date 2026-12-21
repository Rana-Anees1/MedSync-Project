import { Link } from 'react-router-dom';
import { Repeat2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useLookup } from '../../context/hooks';
import { countdown, formatDate } from '../../utils/date';
import { findStandby, standbyReason } from '../../services/standby';
import { Panel, Pill, EmptyState } from '../ui';

const LABEL = { 'at-risk': ['At risk', 'warn'], 'freed-cancelled': ['Slot free', 'bad'], 'freed-deferred': ['Slot free', 'bad'] };

/** Dashboard panel: theatre slots in the coming week that need standby cover, with the best match. */
export default function StandbyOverview({ cases }) {
  const { state } = useStore();
  const { today } = useLookup();
  const slots = cases
    .map((c) => ({ c, reason: standbyReason(c, today) }))
    .filter((x) => x.reason && !x.c.slotFilledBy)
    .sort((a, b) => a.c.surgeryDate.localeCompare(b.c.surgeryDate));

  return (
    <Panel title="Standby cover for theatre slots" subtitle="Ready patients who could take a slot that is at risk or already free">
      {slots.length === 0 ? (
        <EmptyState icon={Repeat2} title="No slot needs cover this week" />
      ) : (
        <ul className="attention">
          {slots.map(({ c, reason }) => {
            const best = findStandby(c, state.cases, { templates: state.templates, today, limit: 1 })[0];
            const bestName = best && state.patients.find((p) => p.id === best.c.patientId)?.name;
            const [label, tone] = LABEL[reason];
            return (
              <li key={c.id}>
                <Link to={`/cases/${c.id}`} className="attention__row">
                  <span className="attention__who">
                    <strong>{c.patient.name}</strong>
                    <span>{formatDate(c.surgeryDate)} · {countdown(c.surgeryDate, today)} · {c.procedureName}</span>
                  </span>
                  <span className="attention__why">{best ? <>Best cover: <b>{bestName}</b>{best.onStandby ? ' (on standby)' : ''}</> : 'No ready patient fits'}</span>
                  <Pill tone={tone}>{label}</Pill>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
