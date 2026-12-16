/**
 * Standby patient matching (innovation: protect operating-theatre time).
 *
 * When a case is at risk of cancellation – or its slot has just been freed by a cancellation or
 * deferral – MedSync looks for patients who are ALREADY READY for surgery on a later date and whose
 * operation fits into the same theatre time. The team can put one of them on standby, and fill the
 * slot with one click if the original case falls through. All rules are transparent (no AI).
 */
import { diffDays } from '../utils/date';
import { isPreop } from './workflow';

export const SLOT_TOLERANCE_MIN = 15; // a standby case may be up to 15 minutes longer than the freed slot
const STANDBY_WINDOW_DAYS = 7;       // only look after slots in the coming week

const durationOf = (c, templates) => templates.find((t) => t.id === c.templateId)?.durationMin ?? 60;

/** Does this case's theatre slot need standby cover? Returns the reason, or null. */
export function standbyReason(c, today) {
  const days = diffDays(c.surgeryDate, today);
  if (days < 1 || days > STANDBY_WINDOW_DAYS) return null; // slot must be in the future (tomorrow or later) and within a week
  if (c.status === 'CANCELLED') return 'freed-cancelled';
  if (c.status === 'DEFERRED') return 'freed-deferred';
  if (isPreop(c) && ['high', 'medium'].includes(c.risk?.level)) return 'at-risk';
  return null;
}

/**
 * Ranked standby candidates for the slot of `target`.
 * A candidate must be READY (cleared, all required items done), scheduled LATER than the slot,
 * and its procedure must fit the slot length. Same surgeon and closest fit are preferred.
 */
export function findStandby(target, cases, { templates = [], today, limit = 3 } = {}) {
  const slotMin = durationOf(target, templates);
  return cases
    // ready, booked later, and not already holding standby for a different slot
    .filter((x) => x.id !== target.id && x.status === 'READY' && x.surgeryDate > target.surgeryDate && (!x.standby || x.standby.forCaseId === target.id))
    .map((x) => {
      const minutes = durationOf(x, templates);
      const sameSurgeon = x.surgeonId === target.surgeonId;
      const daysEarlier = diffDays(x.surgeryDate, target.surgeryDate);
      const onStandby = x.standby?.forCaseId === target.id;
      const reasons = [
        'Cleared and ready for surgery',
        `${minutes} min fits the ${slotMin}-min slot`,
        sameSurgeon ? 'Same surgeon' : null,
        `Operation ${daysEarlier} day${daysEarlier === 1 ? '' : 's'} earlier for the patient`,
        x.confirmations?.patient ? 'Patient confirmed attendance' : null,
      ].filter(Boolean);
      return { c: x, minutes, sameSurgeon, daysEarlier, onStandby, fits: minutes <= slotMin + SLOT_TOLERANCE_MIN, reasons };
    })
    .filter((s) => s.fits && diffDays(s.c.surgeryDate, today) > 0)
    .sort((a, b) => (b.onStandby - a.onStandby)
      || (b.sameSurgeon - a.sameSurgeon)
      || (Math.abs(slotMin - a.minutes) - Math.abs(slotMin - b.minutes))
      || a.c.surgeryDate.localeCompare(b.c.surgeryDate))
    .slice(0, limit);
}

export { durationOf };
