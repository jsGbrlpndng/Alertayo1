# ALERTAYO — Offline-First Typhoon Preparedness, Early-Warning & Emergency Response Coordination System

> **“Alerto tayo. Aksyon tayo.”**  
> Piloted for **Barangay Riverside, City of San Pedro, Laguna** • Polytechnic University of the Philippines – San Pedro Campus (BSIT 4-1, Science, Technology, and Society Finals)

- **Live Production PWA:** https://alertayo-riverside.netlify.app
- **Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS, Zustand, Leaflet + OpenStreetMap + Bundled GeoJSON, Service Worker + IndexedDB Offline Queue

## Key Features
- **Zero-Login Resident Public Portal:** Live PAGASA rainfall warnings, official advisories, San Isidro River `Staff Gauge • IoT-Ready` readings, 72-hour Family Go-Bag checklist, Filipino (`FIL`), `A+` Senior Easy-Read, and offline Voice Reader (`Listen`).
- **Offline-First Resilience:** Bundled offline GeoJSON Safe Map, `<15 KB` Pure-HTML Low-Data List Mode, and IndexedDB local SOS queuing (`ALR-LOCAL-xx`) with automatic FIFO synchronization upon reconnection.
- **5 Strictly Isolated Portals (RA 10173 Privacy-by-Design):**
  1. **Resident Public Portal** (`/`, `/map`, `/report`, `/track`, `/preparedness`)
  2. **Barangay Tanod Portal** (`/barangay/dashboard`, `/barangay/assisted-intake`, `/barangay/shelters`)
  3. **BDRRMC Command Portal** (`/bdrrmc/advisories` — targeted Purok advisories, 160-character SMS Blast, live road passability)
  4. **San Pedro CDRRMO City Command Portal** (`/cdrrmo/dashboard`, `/cdrrmo/requests`, `/cdrrmo/sitrep`)
  5. **System Administrator Portal** (`/admin/system`, `/admin/audit` — RBAC isolation & immutable RA 10173 audit logs)

## Local Development

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

## Included Documentation
- `ALERTAYO_Official_User_Manual.docx` — Official User Manual (ISO/IEC/IEEE 26514 structured)
- `ALERTAYO_System_Flowcharts.pdf` — End-to-end & per-role system flowcharts
- `ALERTAYO_Section6_Paper_Revision.pdf` — STS Proposal Section 6 alignment guide
