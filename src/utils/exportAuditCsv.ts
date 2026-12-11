import { AUDIT_ACTION_LABELS } from './auditLabels';
import type { AuditLogEntry } from '../types/domain';

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates the Activity Log (audit trail) CSV download.
 */
export function buildAuditLogCsv(entries: AuditLogEntry[]): string {
  const rows: (string | number)[][] = [
    ['ALERTAYO — ACTIVITY LOG (AUDIT TRAIL)'],
    ['Authority', 'San Pedro City LGU • System Governance'],
    ['Note', 'Entries are locked and cannot be edited or deleted (Data Privacy Act, RA 10173)'],
    ['Total Entries', entries.length],
    [],
    ['Date & Time (PHT)', 'Staff', 'Role', 'Action', 'Report / Record', 'Details'],
    ...entries.map((entry) => [
      `Dec 07 • ${entry.timestamp}`,
      entry.actor,
      entry.role,
      AUDIT_ACTION_LABELS[entry.action] ?? entry.action,
      entry.targetCode,
      entry.summary,
    ]),
  ];

  return rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
}

export function triggerAuditCsvDownload(csvText: string): string {
  const filename = 'ALERTAYO-Activity-Log-2026-12-07.csv';
  const blob = new Blob([`\uFEFF${csvText}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
