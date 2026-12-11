import type { IncidentRecord } from '../types/domain';

export interface IncidentSpotlight {
  /** Most urgent unverified incident (critical rescue). */
  critical?: IncidentRecord;
  /** Incident flagged as a possible duplicate of another (50m cluster). */
  cluster?: IncidentRecord;
  /** An incident with a responder team already en route. */
  dispatched?: IncidentRecord;
  /** Default incident to open in triage. */
  focus?: IncidentRecord;
  /** A few public tracking codes residents can try on /track. */
  sampleCodes: string[];
}

/**
 * Pick representative incidents from a barangay's queue so dashboards and
 * quick links work for any barangay instead of hard-coding tracking codes.
 */
export function getIncidentSpotlight(incidents: IncidentRecord[]): IncidentSpotlight {
  const live = incidents.filter((i) => !i.mergedIntoCode && !i.isFalseReport);
  const critical =
    live.find((i) => i.urgency === 'high' && i.status === 'received') ??
    live.find((i) => i.urgency === 'high' && i.status !== 'resolved');
  const cluster = live.find((i) => Boolean(i.duplicateCandidateCode));
  const dispatched = live.find((i) => i.status === 'dispatched');
  const focus = cluster ?? critical ?? live[0];
  const clusterChild = incidents.find((i) => i.trackingCode === cluster?.duplicateCandidateCode);
  const sampleCodes = [dispatched, cluster, clusterChild, ...incidents.filter((i) => i.mergedIntoCode)]
    .filter((i): i is IncidentRecord => Boolean(i))
    .map((i) => i.trackingCode)
    .filter((code, idx, arr) => arr.indexOf(code) === idx)
    .slice(0, 3);
  if (sampleCodes.length === 0 && incidents[0]) sampleCodes.push(incidents[0].trackingCode);
  return { critical, cluster, dispatched, focus, sampleCodes };
}

/** "0103" from "ALR-2026-0103". */
export function shortCode(code: string | undefined): string {
  return code ? code.replace(/^ALR-\d{4}-/, '') : '';
}
