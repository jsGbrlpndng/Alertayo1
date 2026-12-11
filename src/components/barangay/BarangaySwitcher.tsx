import React from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { BARANGAY_PROFILES } from '../../data/barangays';
import { useAlertayoStore } from '../../store/useAlertayoStore';

interface BarangaySwitcherProps {
  /**
   * header   — white text on the resident sky header
   * surface  — dark text on a light/dark glass card (staff portals)
   */
  tone?: 'header' | 'surface';
  /** Show "Brgy. Cuyab, San Pedro" instead of "Brgy. Cuyab". */
  full?: boolean;
  /** Barangay-scoped staff cannot leave their barangay. */
  locked?: boolean;
  className?: string;
}

/**
 * Compact barangay picker. Uses a native <select> laid over the pill so it is
 * keyboard / screen-reader friendly and opens the OS picker on phones.
 */
export const BarangaySwitcher: React.FC<BarangaySwitcherProps> = ({
  tone = 'header',
  full = false,
  locked = false,
  className = '',
}) => {
  const activeBarangayId = useAlertayoStore((s) => s.activeBarangayId);
  const setActiveBarangay = useAlertayoStore((s) => s.setActiveBarangay);
  const lang = useAlertayoStore((s) => s.lang);
  const active = BARANGAY_PROFILES.find((p) => p.id === activeBarangayId) ?? BARANGAY_PROFILES[0];
  const label = full ? active.fullLabel : active.shortLabel;

  const toneClass =
    tone === 'header'
      ? 'text-white hover:bg-white/15 focus-within:ring-2 focus-within:ring-white/60'
      : 'text-[var(--color-text-primary)] hover:bg-black/5 dark:hover:bg-white/10 focus-within:ring-2 focus-within:ring-[#1d4ed8]/50';

  if (locked) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full ${className}`}
        title={lang === 'fil' ? 'Naka-lock sa inyong barangay' : 'Locked to your assigned barangay'}
      >
        <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.6} />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <label
      className={`btn-tactile relative inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.5 -mx-1.5 transition-colors ${toneClass} ${className}`}
    >
      <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.6} />
      <span>{label}</span>
      <ChevronDown className="h-3 w-3 shrink-0 opacity-80" strokeWidth={2} />
      <span className="sr-only">
        {lang === 'fil' ? 'Pumili ng barangay' : 'Choose barangay'}
      </span>
      <select
        value={activeBarangayId}
        onChange={(e) => setActiveBarangay(e.target.value)}
        aria-label={lang === 'fil' ? 'Pumili ng barangay' : 'Choose barangay'}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
      >
        {BARANGAY_PROFILES.map((p) => (
          <option key={p.id} value={p.id} className="text-[#0f172a]">
            {p.fullLabel}
            {p.coverage === 'primary' ? (lang === 'fil' ? ' (Pangunahin)' : ' (Primary)') : ''}
          </option>
        ))}
      </select>
    </label>
  );
};
