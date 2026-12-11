import React, { useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  ChevronDown,
  ClipboardList,
  Minus,
  PackageCheck,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { useAlertayoStore } from '../../store/useAlertayoStore';

export const SheltersReliefPage: React.FC = () => {
  const {
    lang,
    shelters,
    reliefStock,
    reliefStockByShelter,
    reliefDistributions,
    augmentationRequests,
    adjustShelterOccupancy,
    setShelterOccupancy,
    cycleReliefStockStatus,
    logReliefDistribution,
    sendCdrrmoAugmentation,
  } = useAlertayoStore();
  const barangay = useActiveBarangay();
  const isFil = lang === 'fil';

  const reliefLabelFil: Record<string, string> = {
    'rs-food': 'Pagkain',
    'rs-water': 'Tubig',
    'rs-hygiene': 'Kalinisan',
    'rs-bedding': 'Banig/Kumot',
    'rs-meds': 'Gamot',
    'rs-infant': 'Sanggol',
  };

  const [selectedReliefShelterId, setSelectedReliefShelterId] = useState(
    shelters[0]?.id ?? 'shelter-covered-court',
  );
  const [draftCounts, setDraftCounts] = useState<Record<string, string>>({});
  const [showDistModal, setShowDistModal] = useState(false);
  const [distItemId, setDistItemId] = useState('rs-food');
  const [distQty, setDistQty] = useState('10');
  const [distNote, setDistNote] = useState('');
  const [escalationNote, setEscalationNote] = useState(
    '50 gallons potable drinking water for Covered Court + overflow transport for Elem. Annex.',
  );

  const selectedReliefShelter =
    shelters.find((s) => s.id === selectedReliefShelterId) ?? shelters[0];
  const activeReliefStock =
    reliefStockByShelter[selectedReliefShelter?.id ?? 'shelter-covered-court'] ??
    reliefStock;

  const shelterDistributions = reliefDistributions.filter(
    (entry) => entry.shelterId === selectedReliefShelter?.id,
  );
  const totalDistributedHere = activeReliefStock.reduce(
    (sum, item) => sum + (item.distributedCount ?? 0),
    0,
  );

  const barangayRequests = augmentationRequests.filter(
    (r) => r.barangayName === barangay.shortLabel,
  );
  const latestReq = barangayRequests[0];

  const getStatusMeta = (status: 'open' | 'nearly_full' | 'full') => {
    if (status === 'full') {
      return {
        label: isFil ? 'Puno Na' : 'Full',
        text: 'text-[var(--color-danger-ink)]',
        bar: 'bg-[#b91c1c]',
      };
    }
    if (status === 'nearly_full') {
      return {
        label: isFil ? 'Halos Puno' : 'Nearly Full',
        text: 'text-[var(--color-warning-ink)]',
        bar: 'bg-[#b45309]',
      };
    }
    return {
      label: isFil ? 'Maluwag' : 'Open',
      text: 'text-[var(--color-success)]',
      bar: 'bg-[#15803d]',
    };
  };

  const commitTypedCount = (shelterId: string, raw: string, fallback: number) => {
    const parsed = Number.parseInt(raw, 10);
    setDraftCounts((prev) => {
      const next = { ...prev };
      delete next[shelterId];
      return next;
    });
    if (Number.isNaN(parsed)) return;
    if (parsed !== fallback) {
      setShelterOccupancy(shelterId, parsed);
    }
  };

  const handleLogDistribution = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number.parseInt(distQty, 10);
    if (Number.isNaN(qty) || qty <= 0 || !selectedReliefShelter) return;
    logReliefDistribution({
      shelterId: selectedReliefShelter.id,
      itemId: distItemId,
      quantity: qty,
      recipientNote: distNote,
    });
    setDistNote('');
  };

  const renderOccupancyControls = (
    shelterId: string,
    shelterName: string,
    occupancy: number,
    capacity: number,
    compact = false,
  ) => {
    const inputVal =
      draftCounts[shelterId] !== undefined ? draftCounts[shelterId] : String(occupancy);
    return (
      <div>
        <div className="mt-3.5 flex items-baseline justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
          <span className="font-semibold text-[var(--color-text-primary)]">
            {isFil ? 'Bilang ng Lumikas (Mag-type o −/+)' : 'Evacuee Headcount (Type or −/+)'}
          </span>
          <span className="tabular-nums">Max {capacity}</span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDraftCounts((prev) => {
                const next = { ...prev };
                delete next[shelterId];
                return next;
              });
              adjustShelterOccupancy(shelterId, -1);
            }}
            aria-label={`Decrease evacuees at ${shelterName}`}
            className={`btn-tactile flex shrink-0 items-center justify-center rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] hover:bg-black/[0.05] dark:hover:bg-white/10 ${
              compact ? 'h-[44px] w-[54px]' : 'h-[48px] w-[58px]'
            }`}
          >
            <Minus className="h-4.5 w-4.5" strokeWidth={2.4} />
          </button>

          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={capacity}
            value={inputVal}
            onChange={(e) =>
              setDraftCounts((prev) => ({ ...prev, [shelterId]: e.target.value }))
            }
            onBlur={() => commitTypedCount(shelterId, inputVal, occupancy)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            aria-label={`Evacuee count at ${shelterName}`}
            className={`min-w-0 flex-1 rounded-[14px] border border-[#1d4ed8]/60 bg-[var(--color-surface-input)] px-3 text-center font-display font-bold text-[var(--color-text-primary)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30 ${
              compact ? 'h-[44px] text-[16px]' : 'h-[48px] text-[18px]'
            }`}
          />

          <button
            type="button"
            onClick={() => {
              setDraftCounts((prev) => {
                const next = { ...prev };
                delete next[shelterId];
                return next;
              });
              adjustShelterOccupancy(shelterId, 1);
            }}
            aria-label={`Increase evacuees at ${shelterName}`}
            className={`btn-tactile flex shrink-0 items-center justify-center rounded-[14px] bg-[#0f2d4a] text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a] ${
              compact ? 'h-[44px] w-[54px]' : 'h-[48px] w-[58px]'
            }`}
          >
            <Plus className="h-4.5 w-4.5" strokeWidth={2.4} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <ResponderShell
      title={isFil ? 'Mga Evacuation Center at Supply' : 'Shelters & Relief Monitor'}
    >
      {/* ====================================================================
          RELIEF GOODS DISTRIBUTION MODAL (TANOD-08)
          ==================================================================== */}
      <AnimatePresence>
        {showDistModal && selectedReliefShelter && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setShowDistModal(false)}
          >
            <m.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', bounce: 0.14, duration: 0.32 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-card-strong max-h-[88vh] w-full max-w-[540px] overflow-y-auto rounded-[28px] p-5 lg:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-success-soft)] text-[var(--color-success)]">
                    <PackageCheck className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="font-display text-[17px] font-bold text-[var(--color-text-primary)]">
                      {isFil ? 'Mga Naipamigay na Relief Goods' : 'Distributed Relief Goods Log'}
                    </h2>
                    <p className="text-[11.5px] text-[var(--color-text-muted)]">
                      {selectedReliefShelter.name} • {totalDistributedHere.toLocaleString()}{' '}
                      {isFil ? 'kabuuang naipamigay' : 'total units distributed'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDistModal(false)}
                  aria-label="Close distribution modal"
                  className="btn-tactile rounded-full p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Shelter selector inside modal too */}
              <div className="relative mt-4">
                <select
                  value={selectedReliefShelter.id}
                  onChange={(e) => setSelectedReliefShelterId(e.target.value)}
                  aria-label="Select Evacuation Center for Distribution Log"
                  className="h-[42px] w-full appearance-none rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3.5 pr-10 text-[12.5px] font-semibold text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                >
                  {shelters.map((sh) => (
                    <option key={sh.id} value={sh.id}>
                      {sh.name} ({sh.occupancy}/{sh.capacity})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
              </div>

              {/* Per-Category Distributed Totals Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {activeReliefStock.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3"
                  >
                    <div className="truncate text-[11px] font-medium text-[var(--color-text-muted)]">
                      {isFil ? (reliefLabelFil[item.id] ?? item.shortName) : item.shortName}
                    </div>
                    <div className="mt-1 font-display text-[19px] font-bold text-[var(--color-text-primary)] tabular-nums">
                      {item.distributedCount}
                    </div>
                    <div className="text-[10px] font-semibold text-[var(--color-success)]">
                      {item.unit} {isFil ? 'napamigay' : 'given'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Record New Distribution Form */}
              <form
                onSubmit={handleLogDistribution}
                className="mt-4 rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4"
              >
                <div className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                  {isFil ? '+ Magtala ng Bagong Pamamahagi' : '+ Record New Relief Distribution'}
                </div>
                <div className="mt-2.5 grid grid-cols-[1.5fr_0.9fr] gap-2">
                  <div className="relative">
                    <select
                      value={distItemId}
                      onChange={(e) => setDistItemId(e.target.value)}
                      aria-label="Relief item category"
                      className="h-[40px] w-full appearance-none rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3 pr-8 text-[12px] font-medium text-[var(--color-text-primary)] focus:outline-none"
                    >
                      {activeReliefStock.map((it) => (
                        <option key={it.id} value={it.id}>
                          {isFil ? (reliefLabelFil[it.id] ?? it.name) : it.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={distQty}
                    onChange={(e) => setDistQty(e.target.value)}
                    placeholder="Qty"
                    aria-label="Quantity distributed"
                    className="h-[40px] w-full rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] font-bold text-[var(--color-text-primary)] tabular-nums focus:outline-none"
                  />
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={distNote}
                    onChange={(e) => setDistNote(e.target.value)}
                    placeholder={
                      isFil
                        ? 'Tala (hal. 10 pamilya sa Purok 1)'
                        : 'Recipient note (e.g. 10 Purok 1 families)'
                    }
                    className="h-[40px] min-w-0 flex-1 rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12px] text-[var(--color-text-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-tactile h-[40px] shrink-0 rounded-full bg-[#15803d] px-4 text-[12px] font-semibold text-white hover:bg-[#166534]"
                  >
                    {isFil ? 'Itala' : 'Log Batch'}
                  </button>
                </div>
              </form>

              {/* Recent Distribution Batches */}
              <div className="mt-4">
                <div className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                  {isFil ? 'Pinakabagong Pamamahagi' : 'Recent Distribution Batches'} (
                  {shelterDistributions.length})
                </div>
                <div className="mt-2 space-y-2">
                  {shelterDistributions.length === 0 ? (
                    <p className="rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5 text-[12px] text-[var(--color-text-muted)]">
                      {isFil
                        ? 'Wala pang naitalang pamamahagi sa evacuation center na ito.'
                        : 'No distribution batches logged for this shelter yet.'}
                    </p>
                  ) : (
                    shelterDistributions.slice(0, 6).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-start justify-between gap-3 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                            {entry.quantity} {entry.unit} • {entry.itemName}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                            {entry.recipientNote}
                          </div>
                        </div>
                        <div className="shrink-0 text-right text-[10.5px] text-[var(--color-text-muted)] tabular-nums">
                          <div className="font-semibold text-[var(--color-text-primary)]">
                            {entry.timestamp}
                          </div>
                          <div>{entry.distributedBy}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Shelters & Relief Monitor
          ==================================================================== */}
      <div className="lg:hidden">
        <div className="mt-4 px-0.5">
          <h1 className="font-display text-[26px] font-semibold text-white">
            {isFil ? 'Mga Shelter at Supply' : 'Shelters & Relief'}
          </h1>
          <p className="mt-0.5 text-[12px] text-[#e0f2fe]">
            {isFil
              ? 'Mag-type ng bilang o pindutin ang −/+ — kusang nag-uupdate sa mapa'
              : 'Type exact evacuee count or tap −/+ — updates resident map live'}
          </p>
        </div>

        {/* All Shelter Headcount Cards (Mobile) */}
        <div className="mt-4 space-y-3.5">
          {shelters.map((sh) => {
            const pct = Math.round((sh.occupancy / Math.max(1, sh.capacity)) * 100);
            const meta = getStatusMeta(sh.status);
            return (
              <section key={sh.id} className="liquid-glass-card rounded-[26px] p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-[15.5px] font-semibold text-[var(--color-text-primary)]">
                    {sh.name}
                  </h2>
                  <span className={`text-[12px] font-semibold ${meta.text}`}>
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[var(--color-text-muted)] tabular-nums">
                  {sh.occupancy} / {sh.capacity} persons ({pct}%) • {sh.families} families
                </p>
                <div className="mt-3 h-[8px] w-full overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/10">
                  <m.div
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                    className={`h-full rounded-full ${meta.bar}`}
                  />
                </div>
                {renderOccupancyControls(sh.id, sh.name, sh.occupancy, sh.capacity, true)}
              </section>
            );
          })}
        </div>

        {/* Relief Supplies Section with Evacuation Center Dropdown + Distribution Log Modal (Mobile) */}
        <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
              {isFil ? 'Imbak na Relief Supplies' : 'Relief Supplies Monitor'}
            </h2>
            <button
              type="button"
              onClick={() => setShowDistModal(true)}
              className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[var(--color-info-soft)] px-3 py-1.5 text-[11px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>{isFil ? 'Napamigay' : 'Distributed'}</span>
            </button>
          </div>

          {/* Evacuation Center Dropdown Selector (TANOD-07) */}
          <div className="mt-3">
            <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
              {isFil ? 'Piliin ang Evacuation Center' : 'Select Evacuation Center'}
            </label>
            <div className="relative mt-1.5">
              <select
                value={selectedReliefShelterId}
                onChange={(e) => setSelectedReliefShelterId(e.target.value)}
                aria-label="Filter relief supplies by Evacuation Center"
                className="h-[42px] w-full appearance-none rounded-[14px] border border-[#1d4ed8]/60 bg-[var(--color-surface-input)] pl-3.5 pr-10 text-[12.5px] font-semibold text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              >
                {shelters.map((sh) => (
                  <option key={sh.id} value={sh.id}>
                    {sh.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline justify-between text-[10.5px] text-[var(--color-text-muted)]">
            <span>{isFil ? 'Pindutin ang pill para i-update' : 'Tap any supply pill to update'}</span>
            <span className="font-semibold text-[var(--color-success)] tabular-nums">
              {totalDistributedHere} {isFil ? 'napamigay' : 'distributed'}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {activeReliefStock.map((item) => {
              const pillStyle =
                item.status === 'critical'
                  ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] ring-1 ring-[#b91c1c]/25'
                  : item.status === 'low'
                    ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]'
                    : 'bg-[var(--color-success-soft)] text-[var(--color-success)]';
              const statusWord =
                item.status === 'critical'
                  ? isFil
                    ? 'Paubos Na'
                    : 'Critical'
                  : item.status === 'low'
                    ? isFil
                      ? 'Konti Na'
                      : 'Low'
                    : isFil
                      ? 'Sapat'
                      : 'OK';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => cycleReliefStockStatus(item.id, selectedReliefShelterId)}
                  className={`btn-tactile flex h-[40px] items-center justify-center rounded-full px-3 text-[11.5px] font-semibold ${pillStyle}`}
                >
                  {isFil ? (reliefLabelFil[item.id] ?? item.shortName) : item.shortName} •{' '}
                  {statusWord}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => sendCdrrmoAugmentation(escalationNote)}
            className="btn-tactile btn-emergency-cta mt-5 flex h-[48px] w-full items-center justify-center gap-2 rounded-full text-[13px] font-semibold"
          >
            <Send className="h-3.5 w-3.5" />
            <span>
              {isFil ? 'Humingi ng Tubig / Supply sa City' : 'Ask City for Water / Supplies'}
            </span>
          </button>
          <p className="mt-2 text-center text-[11px] text-[var(--color-text-muted)]">
            {isFil
              ? 'Aabisuhan agad ang San Pedro CDRRMO Hub'
              : 'Sends live request to San Pedro CDRRMO Hub'}
          </p>
        </section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Shelters & Relief Monitor
          ==================================================================== */}
      <div className="hidden lg:block">
        {/* Top 3-Column Shelter Counter Cards (Type exact count or − / +) */}
        <div className="grid grid-cols-3 gap-6">
          {shelters.map((sh) => {
            const pct = Math.round((sh.occupancy / Math.max(1, sh.capacity)) * 100);
            const meta = getStatusMeta(sh.status);
            return (
              <section key={sh.id} className="liquid-glass-card rounded-[28px] p-6">
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                  {sh.name}
                </h2>
                <div className="mt-1.5 flex items-baseline justify-between text-[12px]">
                  <span className={`font-semibold ${meta.text}`}>{meta.label}</span>
                  <span className="font-medium text-[var(--color-text-muted)] tabular-nums">
                    {sh.occupancy} / {sh.capacity} ({pct}%)
                  </span>
                </div>

                <div className="mt-3 h-[8px] w-full overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/10">
                  <m.div
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
                    className={`h-full rounded-full ${meta.bar}`}
                  />
                </div>

                {renderOccupancyControls(sh.id, sh.name, sh.occupancy, sh.capacity, false)}

                <p className="mt-3.5 text-[11.5px] text-[var(--color-text-muted)]">
                  {isFil
                    ? 'Kusang nag-uupdate sa mapa ng residente'
                    : 'Auto-syncs live to resident map • Tap Undo if wrong'}
                </p>
              </section>
            );
          })}
        </div>

        {/* Bottom 2-Column Split: 6-Category Relief Stock with Dropdown + Request CDRRMO Support */}
        <div className="mt-6 grid grid-cols-[1fr_360px] items-start gap-6">
          <section className="liquid-glass-card rounded-[30px] p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                  {isFil ? 'Imbak na Relief Supplies (6 Kategorya)' : '6-Category Relief Supplies'}
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                  {isFil
                    ? 'Pumili ng evacuation center sa dropdown • Pindutin ang hilera para i-update'
                    : 'Switch evacuation center below • Click any row to update stock status'}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {/* Evacuation Center Dropdown Filter (TANOD-07) */}
                <div className="relative min-w-[224px]">
                  <select
                    value={selectedReliefShelterId}
                    onChange={(e) => setSelectedReliefShelterId(e.target.value)}
                    aria-label="Filter relief supplies by Evacuation Center"
                    className="h-[40px] w-full appearance-none rounded-full border border-[#1d4ed8]/60 bg-[var(--color-surface-input)] pl-4 pr-10 text-[12px] font-semibold text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  >
                    {shelters.map((sh) => (
                      <option key={sh.id} value={sh.id}>
                        {sh.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                </div>

                {/* Relief Goods Distribution Modal Button (TANOD-08) */}
                <button
                  type="button"
                  onClick={() => setShowDistModal(true)}
                  className="btn-tactile flex h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#0f2d4a] px-4 text-[12px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>
                    {isFil
                      ? `Napamigay (${totalDistributedHere})`
                      : `Distributed (${totalDistributedHere})`}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {activeReliefStock.map((item) => {
                const isCritical = item.status === 'critical';
                const statusColor = isCritical
                  ? 'text-[var(--color-danger-ink)]'
                  : item.status === 'low'
                    ? 'text-[var(--color-warning-ink)]'
                    : 'text-[var(--color-success)]';
                const statusLabel = isCritical
                  ? isFil
                    ? 'Paubos Na'
                    : 'Critical'
                  : item.status === 'low'
                    ? isFil
                      ? 'Konti Na'
                      : 'Low'
                    : isFil
                      ? 'Sapat'
                      : 'Adequate';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => cycleReliefStockStatus(item.id, selectedReliefShelterId)}
                    className={`btn-tactile flex h-[58px] w-full items-center justify-between rounded-[16px] border bg-[var(--color-surface-subtle)] px-5 text-left hover:border-[#1d4ed8]/40 ${
                      isCritical
                        ? 'border-[#b91c1c] dark:border-[#f87171]'
                        : 'border-[var(--color-border-subtle)]'
                    }`}
                  >
                    <div>
                      <span className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                        {isFil ? (reliefLabelFil[item.id] ?? item.name) : item.name}
                      </span>
                      <span className="ml-2.5 rounded-full bg-[var(--color-surface-card)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                        {item.distributedCount} {isFil ? 'napamigay' : 'given'}
                      </span>
                    </div>
                    <div className="flex items-center gap-10 tabular-nums">
                      <span className="text-[13px] text-[var(--color-text-muted)]">
                        {item.quantityLabel}
                      </span>
                      <span className={`min-w-[78px] text-right text-[13px] font-semibold ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Request CDRRMO Support Card */}
          <section className="liquid-glass-card flex flex-col gap-5 rounded-[30px] p-7">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                {isFil ? 'Humingi ng Tulong sa CDRRMO' : 'Ask San Pedro CDRRMO for Supplies'}
              </h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--color-text-muted)]">
                {isFil
                  ? 'Direktang ipinapadala ang hiling na tubig, pagkain, o sasakyan sa City Operations Hub.'
                  : 'Water running low & Elem. Annex nearly full? Sends straight to San Pedro City Hub.'}
              </p>

              <textarea
                rows={4}
                value={escalationNote}
                onChange={(e) => setEscalationNote(e.target.value)}
                aria-label="CDRRMO Augmentation Request Details"
                className="mt-4 w-full resize-none rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-4 text-[12.5px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#dc2626]/30"
              />

              <button
                type="button"
                onClick={() => sendCdrrmoAugmentation(escalationNote)}
                className="btn-tactile btn-emergency-cta mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[13px] font-semibold"
              >
                <Send className="h-4 w-4" />
                <span>
                  {isFil ? 'Ipadala sa San Pedro CDRRMO' : 'Send to San Pedro CDRRMO'}
                </span>
              </button>

              <p className="mt-3 text-[12px] font-medium text-[var(--color-warning-ink)] tabular-nums">
                Active Requests: {barangayRequests.length} ({latestReq?.createdAtLabel})
              </p>
            </div>

            {latestReq && (
              <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
                <div className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                  Active CDRRMO Augmentation
                </div>
                <div className="mt-1.5 text-[12px] font-semibold text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
                  {latestReq.code} • {latestReq.summary}
                </div>
                <div className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
                  {latestReq.status === 'Pending'
                    ? 'Waiting for San Pedro CDRRMO'
                    : 'Approved by San Pedro CDRRMO'}
                </div>
                <div className="mt-1 text-[11.5px] font-semibold text-[var(--color-success)]">
                  Status: {latestReq.status} ({latestReq.etaText})
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </ResponderShell>
  );
};
