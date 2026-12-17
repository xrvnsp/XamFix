import type { DocumentKind } from '../data/exams';

const DEMO_MEDICO_PROFILES = [
  { gender: 'male' as const, name: 'DR. SURYA PRAKASH', photoSrc: '/demo/demo-male.jpg' },
  { gender: 'female' as const, name: 'DR. KAYALVIZHI PRAKASH', photoSrc: '/demo/demo-female.jpg' },
];

function loadImageSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

/**
 * Loads realistic male/female demo passport portraits (marked "DEMO PIC") or
 * generates synthetic signature/thumb scans locally so medicos can test immediately.
 */
export async function generateDemoImage(
  kind: DocumentKind
): Promise<{ img: HTMLImageElement; filename: string; demoName?: string }> {
  if (kind === 'photo') {
    const profile =
      DEMO_MEDICO_PROFILES[Math.floor(Math.random() * DEMO_MEDICO_PROFILES.length)];
    const filename =
      profile.gender === 'female'
        ? 'demo_dr_kayalvizhi_prakash.jpg'
        : 'demo_dr_surya_prakash.jpg';
    try {
      const img = await loadImageSrc(profile.photoSrc);
      return { img, filename, demoName: profile.name };
    } catch {
      // Fallback to inline SVG if offline before /demo/ is cached
    }
  }

  return new Promise((resolve, reject) => {
    let svg = '';
    let filename = 'demo_sample.png';
    let demoName: string | undefined;

    if (kind === 'photo') {
      const profile =
        DEMO_MEDICO_PROFILES[Math.floor(Math.random() * DEMO_MEDICO_PROFILES.length)];
      demoName = profile.name;
      filename =
        profile.gender === 'female'
          ? 'demo_dr_kayalvizhi_prakash.png'
          : 'demo_dr_surya_prakash.png';

      const hairMarkup =
        profile.gender === 'female'
          ? `
            <!-- Neat top hairline & side parting above forehead -->
            <path d="M 192 292 C 190 172, 248 136, 300 136 C 352 136, 410 172, 408 292 C 384 215, 344 195, 300 198 C 256 195, 216 215, 192 292 Z" fill="#1e293b"/>
          `
          : `
            <path d="M 196 290 C 194 175, 250 140, 305 142 C 370 144, 408 190, 404 290 C 388 220, 355 198, 300 198 C 245 198, 212 222, 196 290 Z" fill="#1e293b"/>
          `;

      svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750">
          <rect width="600" height="750" fill="#f4f6f8"/>
          <defs>
            <radialGradient id="bg" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="100%" stop-color="#e5e9ef"/>
            </radialGradient>
          </defs>
          <rect width="600" height="750" fill="url(#bg)"/>
          ${profile.gender === 'female' ? '<path d="M 184 280 C 174 360, 178 465, 205 535 L 395 535 C 422 465, 426 360, 416 280 Z" fill="#1e293b"/>' : ''}
          <!-- White medical coat shoulders -->
          <path d="M 90 750 C 105 565, 195 520, 300 520 C 405 520, 495 565, 510 750 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
          <!-- Shirt V-neck & stethoscope hint -->
          <path d="M 245 525 L 300 635 L 355 525 Z" fill="#0f766e"/>
          <path d="M 215 545 C 215 650, 265 690, 300 690 C 335 690, 385 650, 385 545" fill="none" stroke="#334155" stroke-width="10" stroke-linecap="round"/>
          <circle cx="300" cy="696" r="14" fill="#94a3b8" stroke="#334155" stroke-width="4"/>
          <!-- Neck -->
          <rect x="260" y="425" width="80" height="108" rx="22" fill="#d9a07e"/>
          <!-- Ears -->
          <ellipse cx="195" cy="312" rx="18" ry="34" fill="#d9a07e"/>
          <ellipse cx="405" cy="312" rx="18" ry="34" fill="#d9a07e"/>
          <!-- Face -->
          <ellipse cx="300" cy="305" rx="102" ry="132" fill="#e6b08e"/>
          <!-- Hair -->
          ${hairMarkup}
          <!-- Eyebrows & Eyes -->
          <path d="M 235 268 Q 258 256 280 266" fill="none" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
          <path d="M 320 266 Q 342 256 365 268" fill="none" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
          <ellipse cx="258" cy="292" rx="11" ry="7" fill="#1e293b"/>
          <ellipse cx="342" cy="292" rx="11" ry="7" fill="#1e293b"/>
          <!-- Nose & gentle neutral smile -->
          <path d="M 300 295 L 294 342 L 308 345" fill="none" stroke="#b97b58" stroke-width="4" stroke-linecap="round"/>
          <path d="M 272 380 Q 300 392 328 380" fill="none" stroke="#9d5c45" stroke-width="4.5" stroke-linecap="round"/>
        </svg>
      `;
    } else if (kind === 'signature') {
      filename = 'demo_signature_phone_scan.png';
      svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="800" height="360" viewBox="0 0 800 360">
          <defs>
            <linearGradient id="paper" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#e7e5e4"/>
              <stop offset="50%" stop-color="#f5f5f4"/>
              <stop offset="100%" stop-color="#d6d3d1"/>
            </linearGradient>
          </defs>
          <rect width="800" height="360" fill="url(#paper)"/>
          <line x1="40" y1="255" x2="760" y2="255" stroke="#cbd5e1" stroke-width="2"/>
          <path d="M 110 235 C 125 130, 175 85, 185 150 C 195 215, 130 250, 195 215 C 245 188, 255 155, 270 185 C 282 208, 295 160, 320 190 C 340 212, 375 110, 390 120 C 402 128, 360 225, 405 210 C 440 198, 460 165, 485 190 C 510 215, 545 140, 560 175 C 572 202, 600 185, 675 182"
                fill="none" stroke="#1e293b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M 145 258 C 260 245, 480 242, 690 252"
                fill="none" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
        </svg>
      `;
    } else {
      filename = 'demo_left_thumbprint.png';
      svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="500" height="360" viewBox="0 0 500 360">
          <rect width="500" height="360" fill="#eceef1"/>
          <g transform="translate(250, 180) rotate(-6)" fill="none" stroke="#1d4ed8" stroke-linecap="round">
            <ellipse cx="0" cy="0" rx="68" ry="96" stroke-width="4" stroke-dasharray="18 5 9 4" opacity="0.78"/>
            <ellipse cx="0" cy="4" rx="55" ry="80" stroke-width="3.8" stroke-dasharray="14 6 12 4" opacity="0.82"/>
            <ellipse cx="0" cy="7" rx="43" ry="64" stroke-width="3.5" stroke-dasharray="22 5 8 5" opacity="0.86"/>
            <ellipse cx="0" cy="10" rx="31" ry="48" stroke-width="3.4" stroke-dasharray="16 4 10 4" opacity="0.9"/>
            <ellipse cx="0" cy="12" rx="19" ry="32" stroke-width="3.2" stroke-dasharray="12 4" opacity="0.92"/>
            <path d="M -6 30 C -8 5, 8 -10, 4 28" stroke-width="3.2" opacity="0.9"/>
          </g>
        </svg>
      `;
    }

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ img, filename, demoName });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
