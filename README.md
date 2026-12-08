# XamFix — Medical & Dental Exam Photo, Signature & Thumb Resizer

**Live Website:** **[https://xamfix.pages.dev/](https://xamfix.pages.dev/)**

**XamFix** is a 100% client-side, zero-upload web app built for medical, dental, and nursing aspirants to crop, enhance, and compress application photographs, signatures, postcards, and thumb impressions to exact official portal specifications.

> *Zero-stress exam uploads for medicos — built by a proud medico's husband ❤️*

---

## Screenshots

### 1. 2-Step Stream & Exam Onboarding
First-time visitors pick their stream (**Medical**, **Dental**, **Nursing & Allied**, or **Custom Spec**) and exam in two taps—saved automatically in `localStorage` for return visits, with direct shareable links (`?exam=neet-pg`, `?exam=neet-mds`, `?exam=ini-cet`).

![XamFix 2-Step Onboarding](docs/screenshots/onboarding.png)

### 2. Interactive Cropper, Touch-Up & Live Compliance Studio (Desktop)
Includes an aspect-locked WYSIWYG cropper, 80% face-coverage silhouette guide, Name & Date of Photograph (DOP) slate, Paper Whitener & Ink Boost, high-visibility sliders, exact-KB JPEG compression, and an **Exam Kit (.zip)** bundler.

![XamFix Desktop Studio](docs/screenshots/studio-desktop.png)

### 3. Mobile-Responsive View
Clean mobile layout with compact exam chips, responsive crop frames, and one-tap **Share Exam** links.

![XamFix Mobile View](docs/screenshots/mobile-view.png)

---

## Supported Exam Presets

| Stream | Exams Included |
| :--- | :--- |
| **Medical** | `NEET PG` (NBEMS), `INI-CET` (AIIMS), `NEET UG (MBBS / BDS)` (NTA — Passport, Postcard 4×6", Signature, 10 Fingers), `FMGE` (NBEMS), `NEET SS` (NBEMS), `UPSC CMS` (UPSC) |
| **Dental** | `NEET MDS` (NBEMS), `INI-CET MDS` (AIIMS), `Army Dental Corps (ADC)` (AFMS), `NEET UG (BDS)` (NTA) |
| **Nursing & Allied** | `AIIMS NORCET` (AIIMS), `AIIMS B.Sc / Paramedical` (AIIMS) |
| **Custom Spec** | Editable pixel width, height, min/max KB, and DPI for state counselling (MCC, KEA, etc.) |

---

## Key Features
- **Zero-Server Privacy Guarantee:** All cropping, paper-whitening, Name/DOP slate rendering, and JPEG compression run locally inside your browser—your photos are never saved on any server.
- **Exact-KB Compression & DPI Metadata:** Binary-searches JPEG quality to land cleanly within each portal's `[minKB, maxKB]` bounds and patches JFIF APP0 DPI headers (`152–300 DPI`).
- **Paper Whitener & Ink Boost:** Cleans grey phone-camera shadows and ruled lines on signature and thumb-impression scans while preserving crisp black or blue ink.
- **Name & Date Slate:** Auto-renders a bottom `CANDIDATE NAME` + `DOP` strip for `INI-CET`, `INI-CET MDS`, `NEET UG`, and `UPSC CMS`.
- **Guided Exam Kit (.zip):** Prompts you through `Photo → Signature → Left Thumb` and bundles ready files into a single `.zip` archive.
- **Direct Exam Deep Links:** Share `https://xamfix.pages.dev/?exam=ini-cet` or `https://xamfix.pages.dev/?core=dental` directly in WhatsApp/Telegram prep groups.

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **UI Primitives:** Custom lightweight ReactBits-inspired components (`BlurText`, `ShinyText`, `SpotlightCard`, `CountUp`, `Magnet`, `ClickSpark`)
- **Processing:** Pure HTML5 Canvas 2D API + zero-dependency browser ZIP builder
- **Hosting:** Cloudflare Pages (`https://xamfix.pages.dev/`)

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```
