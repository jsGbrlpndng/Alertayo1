import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import { HelpCircle, Languages, Type, X } from 'lucide-react';
import { useAlertayoStore } from '../../store/useAlertayoStore';

interface GuideContent {
  titleEn: string;
  titleFil: string;
  stepsEn: string[];
  stepsFil: string[];
}

function getGuideForPath(pathname: string): GuideContent {
  if (pathname === '/') {
    return {
      titleEn: 'How to Use Resident Home',
      titleFil: 'Paano Gamitin ang Home (Gabay)',
      stepsEn: [
        'Check the top alert card or tap "Listen" to hear today’s storm warning and safest evacuation shelter out loud.',
        'Tap the big red "Request Emergency Help" button if your family needs rescue — no account or login required.',
        'Tap "A+" anytime to make all letters bigger, or tap "EN / FIL" to switch between English and Tagalog.',
      ],
      stepsFil: [
        'Tingnan ang babala sa itaas o pindutin ang "Pakinggan" para marinig nang malakas ang abiso ng bagyo at ligtas na shelter.',
        'Pindutin ang malaking pulang buton na "Humingi ng Tulong" kung kailangan ng rescue — hindi na kailangan mag-login.',
        'Pindutin ang "A+" kung gusto ng mas malaking letra, o "FIL / EN" para magpalit ng Tagalog at English.',
      ],
    };
  }
  if (pathname === '/map') {
    return {
      titleEn: 'How to Read the Safe Map',
      titleFil: 'Paano Basahin ang Ligtas na Mapa',
      stepsEn: [
        'Green roads are Safe & Passable, Yellow roads need Caution, and Red dotted roads are Flooded — do not enter.',
        'Tap any Evacuation Center to see how full it is (Open, Nearly Full, or Full) and the safest walking route.',
        'On slow signal, tap "Simple List View" for a super-fast text list of open shelters and safe streets.',
      ],
      stepsFil: [
        'Berdeng daan = Ligtas daanan, Dilaw = Mag-ingat, at Pulang tuldok-tuldok = Malalim ang baha (huwag dumaan).',
        'Pindutin ang kahit anong Evacuation Center para makita kung maluwag pa (Open) o puno na (Full).',
        'Kung mahina ang signal, pindutin ang "Simple List View" para mabilis makita ang listahan ng shelter at daan.',
      ],
    };
  }
  if (pathname === '/report') {
    return {
      titleEn: 'How to Ask for Emergency Help',
      titleFil: 'Paano Humingi ng Saklolo',
      stepsEn: [
        'Tap the type of emergency (Trapped/Rescue, Flooding, Blocked Road, or Medical) and pick your Purok.',
        'Check "Senior (60+)", "Infant", or "PWD" if anyone in your home needs priority rescue.',
        'Tap the red Send button. Even with NO internet signal, your report saves safely on your phone and sends automatically once signal returns.',
      ],
      stepsFil: [
        'Piliin ang klase ng emergency (Na-trap/Rescue, Baha, Harang sa Daan, o Medikal) at ang inyong Purok.',
        'Lagyan ng tsek kung may Senior (60+), Sanggol, o PWD para unahin kayo ng mga rescuer.',
        'Pindutin ang pulang buton. Kahit WALANG internet, mase-save ito sa telepono at kusang maipapadala pag bumalik ang signal.',
      ],
    };
  }
  if (pathname === '/track') {
    return {
      titleEn: 'How to Track Your Help Request',
      titleFil: 'Paano Subaybayan ang Inyong Ulat',
      stepsEn: [
        'Type your tracking code (like ALR-2026-0102) or tap one of the recent codes to see live responder progress.',
        'Watch the 4 steps turn green: Received → Verified → Responder On the Way → Resolved.',
        'Your name and phone number are NEVER shown here so your privacy stays 100% protected.',
      ],
      stepsFil: [
        'I-type ang inyong tracking code (hal. ALR-2026-0102) para makita kung nasaan na ang tulong.',
        'Sundan ang 4 na hakbang: Natanggap → Nasuri ng Tanod → Papunta na ang Team → Tapos na.',
        'Hindi kailanman ipinapakita ang inyong pangalan o cellphone number dito para ligtas ang inyong privacy.',
      ],
    };
  }
  if (pathname === '/preparedness') {
    return {
      titleEn: 'Emergency Hotlines & Go-Bag',
      titleFil: 'Mga Hotline at Listahan ng Go-Bag',
      stepsEn: [
        'Tap any green "Call" button to dial your Barangay Desk, San Pedro CDRRMO, or 911 immediately — works offline.',
        'Check off items in your Go-Bag checklist — your checkmarks stay saved on your phone.',
        'Review the PAGASA Yellow, Orange, and Red rainfall guide so your family knows when to evacuate early.',
      ],
      stepsFil: [
        'Pindutin ang berdeng buton na "Tumawag" para matawagan agad ang Barangay Desk, CDRRMO, o 911 kahit walang internet.',
        'Lagyan ng tsek ang mga gamit sa inyong Go-Bag — naka-save ito sa inyong telepono.',
        'Basahin ang gabay ng PAGASA (Yellow, Orange, Red) para alam kung kailan dapat lumikas nang maaga.',
      ],
    };
  }
  if (pathname.endsWith('/shelters')) {
    return {
      titleEn: 'How to Count Evacuees & Ask for Supplies',
      titleFil: 'Paano Magbilang ng Lumikas at Humingi ng Supply',
      stepsEn: [
        'Tap "+1" when 1 person arrives, or "+5" when a family of 5 enters. Tap "-1" or "-5" when people leave.',
        'Shelter status updates automatically (Open → Nearly Full at 85% → Full at 100%) on every resident’s map.',
        'If Water or Food turns red (Critical), tap the red button to notify San Pedro CDRRMO right away. Made a mistake? Tap "Undo" on the notification!',
      ],
      stepsFil: [
        'Pindutin ang "+1" kapag may 1 dumating, o "+5" kapag isang pamilya ang pumasok. Pindutin ang "-1" o "-5" kapag may umalis.',
        'Kusang magpapalit ang status (Maluwag → Halos Puno sa 85% → Puno sa 100%) sa mapa ng lahat ng residente.',
        'Kapag pula na ang Tubig o Pagkain, pindutin ang pulang buton para humingi ng dagdag sa CDRRMO. Nagkamali ng pindot? Pindutin ang "Ibalik" (Undo)!',
      ],
    };
  }
  if (pathname.includes('/incidents/')) {
    return {
      titleEn: 'How to Verify & Send Rescue Teams',
      titleFil: 'Paano Suriin at Magpadala ng Rescue Team',
      stepsEn: [
        'Read the resident’s emergency details and tap "Call Resident" to confirm their situation.',
        'If a yellow "Duplicate Nearby" box appears, tap "Merge Duplicate" so two teams aren’t sent to the same house.',
        'Pick an available rescue team, write a short update, and tap "Save & Update Status" — the resident sees it live immediately.',
      ],
      stepsFil: [
        'Basahin ang ulat at pindutin ang "Tawagan" para makumpirma ang kalagayan ng residente.',
        'Kung may dilaw na babala na "Posibleng Doble", pindutin ang "Pagsamahin" para iisang team lang ang ipapadala.',
        'Piliin ang available na team, maglagay ng maikling update, at pindutin ang "I-save" — makikita agad ito ng residente.',
      ],
    };
  }
  if (pathname.endsWith('/assisted-intake')) {
    return {
      titleEn: 'Logging Walk-In, Phone, or Radio Reports',
      titleFil: 'Pagtatala ng Walk-In, Tawag, o Radyo',
      stepsEn: [
        'Use this screen when a senior or neighbor walks into the Barangay Hall or reports by two-way radio.',
        'Choose how they reported (Walk-In, Phone, SMS, Radio), type their name & Purok — phone number is optional!',
        'Tap "Log Report" to get a large Tracking Slip code you can write on paper and hand to the resident.',
      ],
      stepsFil: [
        'Gamitin ito kapag may lumapit na senior sa Barangay Hall o nag-report sa radyo o telepono.',
        'Piliin kung paano nag-ulat, ilagay ang pangalan at Purok — hindi obligado ang cellphone number.',
        'Pindutin ang "Itala ang Ulat" para lumabas ang malaking Tracking Code na puwedeng isulat sa papel at ibigay sa residente.',
      ],
    };
  }
  if (pathname.startsWith('/bdrrmc/advisories')) {
    return {
      titleEn: 'Publishing Alerts & Updating Flooded Roads',
      titleFil: 'Paglalabas ng Abiso at Kalagayan ng Daan',
      stepsEn: [
        'In "Purok Advisories", pick a ready-made template, select affected Puroks, and tap Publish — every resident’s Home screen updates in seconds.',
        'Switch to "Safe-Route Roads" to mark streets Passable (Green), Caution (Yellow), or Impassable (Red).',
        'Made a wrong tap? Tap "Undo" on the notification bar within 5 seconds to restore the previous road status.',
      ],
      stepsFil: [
        'Sa "Purok Advisories", pumili ng handang template, piliin ang mga apektadong Purok, at pindutin ang Ilabas — mag-uupdate agad ang telepono ng mga residente.',
        'Lumipat sa "Kalagayan ng Daan" para markahan kung Ligtas (Berde), Mag-ingat (Dilaw), o Sarado/Baha (Pula) ang kalsada.',
        'Nagkamali ng pindot? Pindutin ang "Ibalik" (Undo) sa loob ng 5 segundo.',
      ],
    };
  }
  if (pathname.startsWith('/cdrrmo')) {
    return {
      titleEn: 'San Pedro CDRRMO City Operations Guide',
      titleFil: 'Gabay sa San Pedro CDRRMO Operations',
      stepsEn: [
        'Use "City Hub" to monitor evacuees across all 27 barangays — the most urgent are listed first. Tap any barangay (Cuyab is pinned at the top) to see its shelters.',
        'Use "Requests" to Approve → Dispatch → Mark Delivered for barangay supply requests (like water trucks).',
        'Use "City Advisories" to broadcast citywide warnings, "SitRep Export" to download or print reports with personal details removed, and "Map" for the 27-barangay city overview.',
      ],
      stepsFil: [
        'Sa "City Hub", makikita ang kabuuang bilang ng lumikas sa 27 barangay — nauuna ang pinakaapektado. Pindutin ang anumang barangay (nasa itaas ang Cuyab) para makita ang bawat shelter.',
        'Sa "Requests", pindutin ang Aprubahan → Ipadala → Naihatid para sa mga hiling na tubig at pagkain ng barangay.',
        'Gamitin ang "Advisories" para sa abiso sa buong lungsod, "SitRep" para sa opisyal na ulat (walang personal na info), at "Mapa" para sa buong San Pedro.',
      ],
    };
  }
  if (pathname.startsWith('/admin')) {
    return {
      titleEn: 'System Governance & Privacy Audit Guide',
      titleFil: 'Gabay sa System Admin at Privacy Audit',
      stepsEn: [
        'Use "Users & Roles" to add official LGU staff, edit their role/barangay scope, or suspend lost accounts.',
        'Use "Master Data" to update official shelter capacities and coordinates — changes update across all maps immediately.',
        'Use "Activity Log" to see or download the record of every staff action. Entries are locked: no one can edit or erase them (Data Privacy Act, RA 10173).',
      ],
      stepsFil: [
        'Sa "Users & Roles", magdagdag ng opisyal na account ng LGU, magpalit ng tungkulin, o mag-suspend ng account.',
        'Sa "Master Data", i-update ang opisyal na kapasidad ng mga evacuation center — kusang mag-uupdate sa lahat ng mapa.',
        'Sa "Activity Log", tingnan o i-download ang rekord ng bawat aksyon ng staff — hindi ito puwedeng burahin o baguhin ninuman (RA 10173).',
      ],
    };
  }
  return {
    titleEn: 'Command Queue & Field Guide',
    titleFil: 'Gabay sa Command Queue ng Tanod',
    stepsEn: [
      'Urgent rescue reports with Seniors, Infants, or PWDs always float automatically to the very top of your queue.',
      'Tap any incident card to call the resident, verify the emergency, and assign a rescue team.',
      'Tap "+ Log Walk-In / Phone-In Report" whenever someone asks for help in person or via two-way radio.',
    ],
    stepsFil: [
      'Laging nasa pinakataas ang mga kritikal na ulat na may Senior, Sanggol, o PWD para agad matulungan.',
      'Pindutin ang kahit anong ulat para tawagan ang residente at magpadala ng rescue team.',
      'Pindutin ang "+ Itala ang Walk-In / Radyo" kapag may lumapit nang personal sa Barangay Hall.',
    ],
  };
}

interface QuickGuideSheetProps {
  open: boolean;
  onClose: () => void;
}

export const QuickGuideSheet: React.FC<QuickGuideSheetProps> = ({ open, onClose }) => {
  const location = useLocation();
  const { lang, textScale, toggleLang, toggleTextScale } = useAlertayoStore();
  const guide = getGuideForPath(location.pathname);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const title = lang === 'fil' ? guide.titleFil : guide.titleEn;
  const steps = lang === 'fil' ? guide.stepsFil : guide.stepsEn;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={onClose}
        >
          <m.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="liquid-glass-card-strong w-full max-w-[440px] rounded-[28px] p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-info-soft)] text-[#1d4ed8] dark:text-[#60a5fa]">
                  <HelpCircle className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10.5px] font-bold tracking-wider text-[#1d4ed8] uppercase dark:text-[#60a5fa]">
                    {lang === 'fil' ? 'Mabilis na Gabay' : 'Quick Screen Guide'}
                  </div>
                  <h2 className="font-display text-[17px] font-bold text-[var(--color-text-primary)]">
                    {title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'fil' ? 'Isara ang gabay' : 'Close guide'}
                className="btn-tactile flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3 Ultra-Simple Steps */}
            <ol className="mt-4 space-y-2.5">
              {steps.map((step, idx) => (
                <li
                  key={step}
                  className="flex items-start gap-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5 text-[13px] leading-relaxed text-[var(--color-text-primary)]"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0f2d4a] font-display text-[12px] font-bold text-white dark:bg-white dark:text-[#0f172a]">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            {/* Quick Senior Comfort Toggles Right Inside Help Sheet */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={toggleTextScale}
                className={`btn-tactile flex h-[44px] items-center justify-center gap-2 rounded-full border text-[12.5px] font-semibold transition-colors ${
                  textScale === 'large'
                    ? 'border-transparent bg-[#1d4ed8] text-white'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]'
                }`}
              >
                <Type className="h-4 w-4" />
                <span>
                  {lang === 'fil'
                    ? textScale === 'large'
                      ? 'Malaking Letra: ON'
                      : 'Palakihin ang Letra'
                    : textScale === 'large'
                      ? 'Big Text: ON'
                      : 'Make Text Bigger'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleLang}
                className="btn-tactile flex h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[12.5px] font-semibold text-[var(--color-text-primary)]"
              >
                <Languages className="h-4 w-4" />
                <span>{lang === 'fil' ? 'Switch to English' : 'Gawing Tagalog'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn-tactile mt-4 flex h-[46px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[13.5px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
            >
              {lang === 'fil' ? 'Naintindihan Ko (Isara)' : 'Got It, Close Guide'}
            </button>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
};
