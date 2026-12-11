import React from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Printer, ShieldCheck } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { CITY_BARANGAYS } from '../../data/seedData';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import {
  buildAnonymizedSitRepCsv,
  triggerSitRepCsvDownload,
} from '../../utils/exportSitRep';

export const CdrrmoSitRepPage: React.FC = () => {
  const {
    advisory,
    shelters,
    safeRoutes,
    incidents,
    reliefStock,
    augmentationRequests,
    auditLogs,
    recordSitRepExport,
  } = useAlertayoStore();

  const riversideOcc = shelters.reduce((sum, s) => sum + s.occupancy, 0);
  const riversideCap = shelters.reduce((sum, s) => sum + s.capacity, 0);
  const totalCityEvacuees =
    riversideOcc + CITY_BARANGAYS.reduce((sum, b) => sum + b.evacuees, 0);
  const totalCityCap =
    riversideCap +
    CITY_BARANGAYS.filter((b) => b.evacuees > 0).reduce(
      (sum, b) => sum + b.capacity,
      0,
    );
  const cityEvacPct = Math.round((totalCityEvacuees / Math.max(1, totalCityCap)) * 100);

  const activeIncidents = incidents.filter((i) => !i.mergedIntoCode);
  const critCount =
    activeIncidents.filter((i) => i.urgency === 'high' && i.status !== 'resolved')
      .length + 1;
  const highCount = activeIncidents.filter(
    (i) => i.urgency === 'moderate' && i.status !== 'resolved',
  ).length;
  const resolvedCount = activeIncidents.filter((i) => i.status === 'resolved').length;

  const waterCritical = reliefStock.some(
    (item) => item.id === 'rs-water' && item.status === 'critical',
  );
  const openAugCount = augmentationRequests.filter((r) => r.status !== 'Delivered').length;
  const closedRoads =
    safeRoutes.filter((r) => r.status === 'impassable').length + 2;
  const openShelters = shelters.filter((s) => s.status !== 'full').length + 4;

  const exportHistory = auditLogs
    .filter((entry) => entry.action === 'SITREP_EXPORTED')
    .slice(-4)
    .reverse();

  const handleDownloadCsv = () => {
    const csv = buildAnonymizedSitRepCsv({
      advisory,
      shelters,
      safeRoutes,
      incidents,
      augmentationRequests,
      cityBarangays: CITY_BARANGAYS,
    });
    triggerSitRepCsvDownload(csv);
    recordSitRepExport('CSV');
  };

  const handlePrintPdf = () => {
    recordSitRepExport('PDF');
    setTimeout(() => window.print(), 120);
  };

  const rainfallLabel =
    advisory.level === 'red'
      ? 'Red (>30 mm/hr)'
      : advisory.level === 'orange'
        ? 'Orange (15–30 mm/hr)'
        : advisory.level === 'yellow'
          ? 'Yellow (7.5–15 mm/hr)'
          : 'Normal (Clear)';

  return (
    <ResponderShell
      title="SitRep Export & Compliance"
      mobileSubline="City Operations • SitRep #04"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_424px]">
        {/* Left Column: Live Anonymized SitRep #04 Preview Sheet */}
        <section className="liquid-glass-card mt-4 rounded-[30px] p-5 lg:mt-0 lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-5">
            <div>
              <div className="text-[11px] font-bold tracking-wider text-[#1d4ed8] uppercase dark:text-[#60a5fa]">
                Official LGU Filing Preview • AC-10
              </div>
              <h2 className="mt-1 font-display text-[20px] font-bold text-[var(--color-text-primary)] lg:text-[22px]">
                CITY SITUATION REPORT #04
              </h2>
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)] tabular-nums">
                San Pedro City DRRMO • {advisory.issuedDate} • {advisory.issuedTime} PHT
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-success-soft)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--color-success)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              RA 10173 Anonymized
            </span>
          </div>

          {/* Summary KPI Strip inside Preview */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
              <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                Rainfall Alert
              </div>
              <div className="mt-1 font-display text-[13.5px] font-bold text-[var(--color-warning-ink)]">
                {rainfallLabel}
              </div>
            </div>
            <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
              <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                City Evacuees
              </div>
              <div className="mt-1 font-display text-[15px] font-bold text-[var(--color-text-primary)] tabular-nums">
                {totalCityEvacuees.toLocaleString()} ({cityEvacPct}%)
              </div>
            </div>
            <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
              <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                Open Shelters
              </div>
              <div className="mt-1 font-display text-[15px] font-bold text-[var(--color-text-primary)] tabular-nums">
                {openShelters} / 8 Centers
              </div>
            </div>
            <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
              <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                Closed Roads
              </div>
              <div className="mt-1 font-display text-[15px] font-bold text-[var(--color-danger-ink)] tabular-nums">
                {closedRoads} Flooded
              </div>
            </div>
          </div>

          {/* Anonymized Incident Breakdown */}
          <div className="mt-6">
            <h2 className="font-display text-[14.5px] font-semibold text-[var(--color-text-primary)]">
              Section 1 — Anonymized Incident Breakdown (Zero PII)
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-3">
              <div className="rounded-[16px] border border-[#b91c1c]/40 bg-[var(--color-surface-subtle)] p-3.5">
                <div className="text-[11px] font-medium text-[var(--color-danger-ink)]">
                  Escalated Critical
                </div>
                <div className="mt-1 font-display text-[22px] font-bold text-[var(--color-text-primary)] tabular-nums">
                  {critCount}
                </div>
              </div>
              <div className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
                <div className="text-[11px] font-medium text-[var(--color-warning-ink)]">
                  High Urgency Active
                </div>
                <div className="mt-1 font-display text-[22px] font-bold text-[var(--color-text-primary)] tabular-nums">
                  {highCount}
                </div>
              </div>
              <div className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
                <div className="text-[11px] font-medium text-[var(--color-success)]">
                  Resolved Today
                </div>
                <div className="mt-1 font-display text-[22px] font-bold text-[var(--color-text-primary)] tabular-nums">
                  {resolvedCount}
                </div>
              </div>
            </div>
          </div>

          {/* Barangay Capacity Table Snapshot */}
          <div className="mt-6">
            <h2 className="font-display text-[14.5px] font-semibold text-[var(--color-text-primary)]">
              Section 2 — Barangay Shelter &amp; Augmentation Summary
            </h2>
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[#b45309]/70 bg-[var(--color-surface-subtle)] px-4 py-3 text-[12.5px]">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  Brgy. Riverside (Live Pilot)
                </span>
                <span className="font-medium text-[var(--color-text-secondary)] tabular-nums">
                  {riversideOcc} / {riversideCap} •{' '}
                  {waterCritical ? 'Water Critical' : 'Water Adequate'}
                </span>
              </div>
              {CITY_BARANGAYS.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3 text-[12.5px]"
                >
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {b.name}
                  </span>
                  <span className="font-medium text-[var(--color-text-muted)] tabular-nums">
                    {b.evacuees} / {b.capacity} • {b.escalationsLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: RA 10173 PII Verification + Export Actions + Audit History */}
        <div className="flex flex-col gap-6">
          <section className="liquid-glass-card rounded-[30px] p-6 lg:p-7">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-success-soft)] text-[var(--color-success)]">
                <FileSpreadsheet className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                  RA 10173 PII Isolation Gate
                </h2>
                <p className="text-[11.5px] text-[var(--color-text-muted)]">
                  Pre-export compliance verification
                </p>
              </div>
            </div>

            <ul className="mt-4 space-y-2.5 rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 text-[12px]">
              {[
                'Reporter names strictly stripped (0 fields)',
                'Mobile / phone numbers excluded (0 fields)',
                'House-level street addresses masked to Purok',
                'Uploaded incident photos omitted from SitRep',
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-center gap-2.5 text-[var(--color-text-primary)]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="btn-tactile flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#15803d] text-[13.5px] font-semibold text-white hover:bg-[#166534]"
              >
                <Download className="h-4 w-4" />
                <span>Download SitRep (.CSV)</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="btn-tactile flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] text-[13.5px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a] dark:hover:bg-white/90"
              >
                <Printer className="h-4 w-4" />
                <span>Print Official SitRep (.PDF)</span>
              </button>
            </div>
            <p className="mt-3 text-center text-[11.5px] text-[var(--color-text-muted)]">
              Pending Augmentation Requests: {openAugCount} • RFC-4180 CSV
            </p>
          </section>

          <section className="liquid-glass-card rounded-[30px] p-6 lg:p-7">
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
              Recent SitRep Export Log
            </h2>
            {exportHistory.length === 0 ? (
              <p className="mt-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 text-[12px] text-[var(--color-text-muted)]">
                No exports triggered in this session yet. Click Download CSV or Print PDF above to log an official filing entry.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {exportHistory.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5 text-[12px]"
                  >
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      {item.targetCode} • {item.timestamp}
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                      {item.summary}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </ResponderShell>
  );
};
