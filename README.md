# XamFix — Medical & Dental Exam Photo, Signature, Thumb & PDF Studio

**Skip 5 websites. One studio for every exam upload.**

**Live Website:** **[https://xamfix.pages.dev/](https://xamfix.pages.dev/)**

**Direct Mode & Exam Links:**
- Photo, Sign & Thumb Studio: **[https://xamfix.pages.dev/](https://xamfix.pages.dev/)**
- Counselling PDF Compressor & JPG → PDF: **[https://xamfix.pages.dev/?mode=pdf](https://xamfix.pages.dev/?mode=pdf)**
- Direct Exam Presets: [`?exam=neet-pg`](https://xamfix.pages.dev/?exam=neet-pg) · [`?exam=ini-cet`](https://xamfix.pages.dev/?exam=ini-cet) · [`?exam=neet-mds`](https://xamfix.pages.dev/?exam=neet-mds) · [`?exam=kea-karnataka`](https://xamfix.pages.dev/?exam=kea-karnataka)

**XamFix** is a 100% browser-based, zero-upload studio built for medical, dental, nursing, and counselling aspirants to crop, clean, enhance, and compress photographs, signatures, thumbprints, and counselling PDFs to exact official portal requirements.

> *Zero-stress exam uploads for medicos — built by a proud medico's husband ❤️*

---

## Screenshots

### 1. 2-Step Onboarding with Animated Noto Core Icons
First-time visitors pick their stream (**Medical**, **Dental**, **MCC & State Counselling**, **Nursing & Allied**, or **Custom Spec**) and exam in two taps—saved automatically in `localStorage` for return visits, with direct shareable deep links.

![XamFix 2-Step Onboarding](docs/screenshots/onboarding.png)

### 2. Photo, Signature & Thumb Studio (Desktop)
Aspect-locked WYSIWYG cropper with **two-finger pinch-to-zoom** & trackpad pinch, 80% face-coverage silhouette guide, **On-Device White Background Remover**, **1-Click Auto-Trim Ink**, Name & Date of Photograph (DOP) slate, exact-KB JPEG compression, and an **Exam Kit (.zip)** bundler.

![XamFix Desktop Studio](docs/screenshots/studio-desktop.png)

### 3. Counselling PDF Compressor & JPG → PDF
Shrink multi-page MBBS/BDS degree, internship, domicile, caste, or allotment PDFs under strict portal caps (`≤ 200 KB`, `≤ 300 KB`, `≤ 500 KB`, `≤ 1000 KB`) or combine scanned certificate photos into a compressed PDF—100% locally in your browser.

![XamFix Counselling PDF Compressor](docs/screenshots/counselling-pdf.png)

### 4. Glow Card Celebration & 3D Noto Thumbs-Up
Every single-file download, compressed PDF, or Exam Kit `.zip` triggers an animated Glow Card celebration with a 3D Noto thumbs-up wishing you all the best for your exam.

![XamFix Download Celebration Modal](docs/screenshots/celebration-modal.png)

### 5. Mobile-Responsive View
Clean mobile and tablet layouts with compact exam chips, touch-ready pinch-and-zoom crop stage, and one-tap **Share Exam** links.

![XamFix Mobile View](docs/screenshots/mobile-view.png)

---

## Supported Exam Presets

| Core Stream | Exams & Portals Included |
| :--- | :--- |
| **Medical** | `NEET PG` (NBEMS), `INI-CET` (AIIMS), `NEET UG (MBBS / BDS)` (NTA — Passport, Postcard 4×6", Signature, 10 Fingers), `FMGE` (NBEMS), `NEET SS` (NBEMS), `UPSC CMS` (UPSC) |
| **Dental** | `NEET MDS` (NBEMS), `INI-CET MDS` (AIIMS), `Army Dental Corps (ADC)` (AFMS), `NEET UG (BDS)` (NTA) |
| **MCC & State Counselling** | `MCC AIQ Counselling` (MCC), `KEA Karnataka` (KEA), `MahaCET Counselling` (CET Cell), `TN Medical Selection` (DME TN), `ESIC IMO / Dental` (ESIC) |
| **Nursing & Allied** | `AIIMS NORCET` (AIIMS), `AIIMS B.Sc / Paramedical` (AIIMS) |
| **Custom Spec** | Editable pixel width, height, min/max KB, and DPI for any custom residency or hospital portal |

---

## Key Features
- **Zero-Server Privacy Guarantee:** All image cropping, wall background removal, paper whitening, Name/DOP slate rendering, JPEG compression, and PDF processing run locally in your browser—your files never leave your device.
- **On-Device White Background Remover:** Edge-aware flood-fill cleaner turns cream or tinted walls behind passport photos into pure `#FFFFFF` white while preserving your portrait.
- **Auto-Trim to Ink (1-Click):** Automatically crops, centers, and whitens phone-camera signature and thumbprint scans.
- **Pinch-to-Zoom & Trackpad Gesture Ready:** Supports two-finger touch pinch-and-zoom + midpoint panning on mobile/tablets as well as trackpad pinch and scroll-wheel zoom on desktop.
- **Counselling PDF Compressor & JPG → PDF:** Browser-side PDF re-compressor and multi-image-to-PDF builder powered by `pdf-lib` and `pdfjs-dist`.
- **Exact-KB Compression & DPI Metadata:** Binary-searches JPEG quality to land cleanly inside each portal's `[minKB, maxKB]` bounds and patches JFIF APP0 DPI headers (`150–300 DPI`).
- **Name & Date Slate:** Auto-renders a crisp bottom `CANDIDATE NAME` + `DOP` strip for `INI-CET`, `INI-CET MDS`, `NEET UG`, and `UPSC CMS`.
- **15 Medical & Studio Themes + Dark/Light Mode:** Switch between 15 palettes (`Apple Blue`, `Surgical Scrubs`, `Night Monitor`, `White Coat Navy`, `Cardiology Crimson`, `Dental Enamel Aqua`, etc.) across Dark and Light modes.

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Google Noto Animated Emoji (`512.webp` with SVG/Lucide offline fallback)
- **Processing:** HTML5 Canvas 2D API, `pdf-lib`, `pdfjs-dist`, zero-dependency browser ZIP builder
- **Hosting:** Cloudflare Pages (**[https://xamfix.pages.dev/](https://xamfix.pages.dev/)**)

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```

## Research Funding

Open the sixth onboarding card or use `/?core=research-funding`. Link to a scheme with `&grant=icmr-anveshan-small`, filter with `&agency=icmr`, or open the local tracker with `&view=saved`. Notes and stages live in browser storage and are excluded from shared links. Export a JSON backup before clearing site data. Imports merge records by grant ID.

Update `src/funding/catalogue.ts` for each circular. Keep IDs stable per call, add new IDs for new rounds, and retain expired entries for saved records. Amount filters use lakh ranges. Dates use YYYY-MM-DD and agency-local cutoffs. The current IADR cutoff uses EST in December and Indian calls use IST. Leave unknown cutoffs unset. Check agency notices for extensions before publishing, then update the review date in Funding.tsx. There is no live feed.

Run `node --experimental-strip-types --test tests/funding.test.mjs` on Node 22.13+.

### Feedback preview and regional analytics

Use `/research-funding/` for the standalone page. Feedback is a choice of three responses. The admin dashboard shows response counts, an interactive India map with a dynamic visit scale and state rankings for funding visits or all visits. The Cloudflare Pages function at `/api/region` returns coarse geography only. Page views exclude URL parameters. Unknown and international traffic are shown separately. Counts represent page loads and responses, not unique individuals. Visit analytics and new feedback use Cloudflare D1. Firebase Authentication remains in place.

### Research Funding Feedback

Open `/admin/#feedback`. The tab shows D1 responses. Earlier Firestore votes remain in Firebase and are excluded from the dashboard. Helpful share is helpful votes divided by all responses. Day labels use IST. Select a grant or the directory to filter the charts and comments.

Bind the D1 database as FEEDBACK in Pages production, apply migrations/001_feedback.sql, and configure FEEDBACK_ACCESS_HASH as the lowercase hexadecimal SHA-256 digest of a high-entropy private comments key. Keep the original key outside the repository. The PIN does not protect aggregate data. Comments require the private key and lock when switching tabs or logging out. Refresh to reload comments.

One submission per browser identifier and subject is enforced by a unique database key. Clearing browser storage or changing devices creates a new identifier. Run tests with Node 22 using `node --experimental-sqlite --experimental-strip-types --test tests/*.mjs`.

### Free-tier analytics

Apply migrations 001 through 003 to the Pages FEEDBACK D1 binding before publishing. The new admin dashboard reads D1 only. The 24 December 2026 migration copied 132 events dating from 14 December and archived 69 session snapshots. Originals remain in Firebase. Open `/admin/?period=all&scope=all#india` for the full history. Prior D1 visit_counts rows contribute to page views and the map only. New page views are written once through /api/analytics.

Dashboard polling is every minute while visible. It fetches new event IDs only after the initial time window loads. Active sessions use a visible-tab heartbeat every 90 seconds and a two-minute cutoff. Reports use pseudonymous session tags and coarse breakdowns. Avoid sending personal information. Like the original dashboard, analytics are not confidential. Private feedback requires the separate access key.

The Pages routing file limits function invocation to /api/* paths. Cloudflare Free has daily request and database limits. Check usage before expanding traffic. No scheduled paid services are required.
