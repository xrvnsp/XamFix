# XamFix — Medical Exam Photo, Signature & Thumb Resizer

**XamFix** is a 100% client-side, privacy-first web application built for medical aspirants (**NEET PG, INI-CET, NEET UG, FMGE, NEET SS, AIIMS NORCET, UPSC CMS, AIIMS B.Sc/Paramedical**) to crop, enhance, and compress application uploads to exact portal specifications.

## Key Features
- **Categorized Medical Exam Presets**: Preloaded dimensions, DPI, and KB ranges for NBEMS, AIIMS, NTA, and UPSC exams, plus a **Custom Spec** mode.
- **Interactive WYSIWYG Cropper**: Drag-to-pan, scroll/pinch-to-zoom, 90° rotation, horizontal flip, fine tilt straightening, and toggleable framing guides (80% face silhouette for photos; baseline guide for signatures/thumbs).
- **Name & Date Slate Overlay**: One-click bottom slate (`Candidate Name` + `DOP`) for INI-CET, NEET UG, and UPSC CMS photographs.
- **Paper Whitener & Ink Boost**: Turns shadowed phone-camera signature and thumbprint shots into pure `#FFFFFF` white backgrounds while preserving crisp ink.
- **Exact-KB JPEG Compressor & JFIF DPI Patching**: Binary-searches JPEG quality to land cleanly within `[minKB, maxKB]` and patches JFIF APP0 DPI metadata (`152–300 DPI`).
- **Exam Kit (.zip) Bundler**: Save prepared Photo, Signature, and Left Thumb files and download them together in one ZIP archive.
- **Zero-Upload Privacy**: All canvas processing happens locally in the browser; no images ever leave the user's device.

## Tech Stack
- React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- Lightweight custom ReactBits-inspired UI primitives (`BlurText`, `ShinyText`, `SpotlightCard`, `CountUp`)
- Pure browser Canvas 2D API & zero-dependency ZIP builder
- Hosted on Cloudflare Workers Static Assets

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```
