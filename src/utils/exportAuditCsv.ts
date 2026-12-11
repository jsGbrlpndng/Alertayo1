import type { AuditLogEntry } from '../types/domain';

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an RFC-4180 immutable RA 10173 Compliance Audit Log CSV export.
 */
export function buildAuditLogCsv(entries: AuditLogEntry[]): string {
  const rows: (string | number)[][] = [
    ['ALERTAYO — IMMUTABLE RA 10173 COMPLIANCE AUDIT LOG'],
    ['Authority', 'San Pedro City LGU • System Governance'],
    ['Integrity Mode', 'APPEND-ONLY (Zero Edit / Zero Delete)'],
    ['Total Entries', entries.length],
    [],
    ['Timestamp (PHT)', 'Actor', 'Role', 'Action Type', 'Target Code', 'Summary', 'Integrity'],
    ...entries.map((entry) => [
      `Dec 07 • ${entry.timestamp}`,
      entry.actor,
      entry.role,
      entry.action,
      entry.targetCode,
      entry.summary,
      'Immutable',
    ]),
  ];

  return rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
}

export function triggerAuditCsvDownload(csvText: string): string {
  const filename = 'ALERTAYO-RA10173-Audit-Log-2026-12-07.csv';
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
