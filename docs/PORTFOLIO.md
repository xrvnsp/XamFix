---
title: "XamFix — Zero-Upload Exam Photo, Signature & PDF Studio"
subtitle: "Eliminating 5+ fragmented, ad-heavy websites for non-IT exam applicants through 100% browser-side image & PDF processing"
role: "Creator & Full-Stack Frontend Engineer"
liveUrl: "https://xamfix.pages.dev/"
repoUrl: "https://github.com/xrvnsp/XamFix"
techStack:
  - React 19
  - TypeScript
  - Vite 8
  - Tailwind CSS v4
  - HTML5 Canvas 2D
  - pdf-lib
  - pdfjs-dist
  - Cloudflare Pages
---

# XamFix — Built So Non-IT Applicants Never Fight Exam Upload Portals Again

**Live App:** [https://xamfix.pages.dev/](https://xamfix.pages.dev/)  
**Source Code:** [https://github.com/xrvnsp/XamFix](https://github.com/xrvnsp/XamFix)

---

## Why I Built This (The Real-World Problem)

Every exam season, my wife (a doctor) and thousands of medical, dental, nursing, and other non-IT applicants spend hours stressed out over form uploads—not because of the exam itself, but because of **portal file restrictions**.

To submit a single application on portals like **NEET PG (NBEMS)**, **INI-CET (AIIMS)**, **NEET UG (NTA)**, **MCC**, or **State Counselling**, applicants routinely bounce between **4 to 6 different websites**:
1. One site to crop the passport photo to exact pixel dimensions
2. Another site to remove a cream/tinted wall background to pure white
3. Another editor to add a `Name + Date of Photograph` slate or clean shadowed phone-camera signature scans
4. Another compressor to hit exact KB ranges (`20–80 KB`, `10–20 KB`) and DPI rules (`200–300 DPI`)
5. Yet another tool to shrink multi-page degree/caste PDFs under `200–300 KB` or combine JPG scans into a single PDF

Most free tools on Google are **cluttered with ads, watermarks, paywalls, and upload limits**—and worse, they force users to upload personal passport photos, signatures, thumbprints, and ID certificates to unknown third-party servers.

**So I built XamFix:** one clean, guided, **100% browser-processed** studio tailored specifically around official exam presets—zero server uploads, zero ads, and mobile-ready.

> *Zero-stress exam uploads for medicos — built by a proud medico's husband ❤️*

---

## What XamFix Does (All-in-One)

- **17 Exam & Counselling Presets Across 5 Tracks:** Covers **Medical** (`NEET PG`, `INI-CET`, `NEET UG`, `FMGE`, `NEET SS`, `UPSC CMS`), **Dental** (`NEET MDS`, `INI-CET MDS`, `Army Dental Corps`), **MCC & State Counselling** (`MCC AIQ`, `KEA Karnataka`, `MahaCET`, `TN Medical Selection`, `ESIC`), **Nursing & Allied** (`AIIMS NORCET`, `AIIMS B.Sc`), plus a **Custom Spec** mode.
- **On-Device White Background Remover:** Turns cream, grey, or tinted wall backgrounds in passport photos into pure `#FFFFFF` white locally in the browser.
- **1-Click Auto-Trim to Ink & Paper Whitener:** Automatically detects signature/thumbprint ink bounds, centers and scales the crop, and removes grey shadows or ruled paper lines from phone camera shots.
- **Exact KB, Pixel & DPI Compliance:** Automatically compresses JPEG output inside each portal's exact `[minKB, maxKB]` window and embeds `DPI` metadata—even padding JFIF metadata safely when clean white images compress below a portal's minimum KB floor.
- **Name & Date of Photograph (DOP) Slate:** One-toggle candidate name & date strip formatted for `INI-CET`, `NEET UG`, and `UPSC CMS`.
- **Counselling PDF Compressor & JPG → PDF:** Compresses multi-page PDFs or combines phone certificate photos into a single PDF under `200 / 300 / 500 / 1000 KB` caps.
- **Guided Exam Kit (`.zip`):** Walks applicants smoothly from `Photo → Signature → Thumbprint` and bundles ready-to-upload files into a single `.zip`.

---

## Engineering & Technical Highlights

- **100% Client-Side Privacy Architecture:** Every pixel operation, PDF re-compression, and ZIP bundle happens on the user's device via HTML5 Canvas, `pdf-lib`, `pdfjs-dist` (Web Worker), and a custom zero-dependency browser ZIP builder. No files ever leave the browser.
- **Edge-Seeded Flood-Fill Background Cleaner (`bgRemover.ts`):** Uses border-seeded gradient-aware BFS flood-fill with lower-center torso protection and 1px alpha feathering to isolate and clean wall backgrounds without eroding hair or clothing edges.
- **Binary-Search JPEG Quality & JFIF DPI Patching (`imageProcessor.ts`):** Converges rapidly on exact portal KB targets and patches raw JFIF `APP0` binary headers to write accurate `DPI` metadata.
- **Cross-Device Touch & Pointer UX (`CropWorkspace.tsx`):** Implemented multi-pointer `PointerEvent` tracking for two-finger touchscreen **pinch-to-zoom + midpoint panning** on phones/tablets alongside trackpad `ctrlKey` pinch and scroll-wheel support on desktop.
- **Zero-Friction Onboarding & Deep Links:** Remembered `localStorage` preferences, 2-step onboarding with animated Noto icons (with inline SVG/Lucide offline fallbacks), and shareable deep links (`?exam=neet-pg`, `?mode=pdf`) built for WhatsApp/Telegram study groups.
- **Edge-Hosted on Cloudflare Pages:** Static asset architecture scales effortlessly across concurrent exam-deadline traffic spikes with zero backend server bottlenecks.

---

## Portfolio Card / Resume Copy (Short Versions)

### 2-Sentence Portfolio Summary
> **XamFix** is a 100% browser-based, zero-upload image and PDF preparation studio built for medical and non-IT exam aspirants who previously had to juggle 5+ ad-heavy websites to crop photos, remove backgrounds, hit exact KB/DPI limits, and compress counselling PDFs. Built with React, TypeScript, HTML5 Canvas, `pdf-lib`, and `pdfjs-dist`, and deployed on Cloudflare Pages (`xamfix.pages.dev`).

### Resume Bullet Points
- **Built and shipped XamFix** (`https://xamfix.pages.dev/`), a 100% client-side exam document studio consolidating photo cropping, edge-aware white background removal, signature ink trimming, Name/DOP slating, and PDF compression for 17+ medical, dental, and counselling portals.
- **Engineered zero-upload browser pipelines** using HTML5 Canvas 2D, binary-search JPEG/JFIF DPI header patching, `pdf-lib`, `pdfjs-dist` Web Workers, and multi-pointer touch pinch-to-zoom across mobile, tablet, and desktop.
- **Eliminated backend privacy risk & server cost** by keeping all sensitive identity photos, signatures, and certificates strictly on-device while serving static bundles globally via Cloudflare Pages.
