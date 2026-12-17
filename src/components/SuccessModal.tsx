import React, { useEffect, useState } from 'react';
import { CheckCircle2, X, Sparkles, Share2, Check, MessageCircle } from 'lucide-react';
import { trackXamFixEvent } from '../utils/xamfixTelemetry';

export interface DownloadCelebrationInfo {
  examName: string;
  fileName: string;
  detailLine: string;
  isKit: boolean;
  shareUrl?: string;
}

interface SuccessModalProps {
  info: DownloadCelebrationInfo | null;
  onClose: () => void;
}

const NOTO_3D_THUMBS_UP_URL =
  'https://fonts.gstatic.com/s/e/notoemoji/latest/1f44d/512.webp';

/**
 * Offline-safe sculpted 3D Noto-style Thumbs Up SVG layered underneath Google's
 * animated 3D Noto WebP so the icon zooms immediately at t=0ms with zero flash.
 */
const NotoThumbsUp3DFallback: React.FC = () => (
  <svg
    viewBox="0 0 128 128"
    aria-hidden="true"
    className="w-full h-full drop-shadow-[0_10px_18px_rgba(245,158,11,0.38)]"
  >
    <defs>
      <radialGradient id="notoThumbGold" cx="35%" cy="25%" r="75%">
        <stop offset="0%" stopColor="#FFF59D" />
        <stop offset="45%" stopColor="#FFCA28" />
        <stop offset="85%" stopColor="#FB8C00" />
        <stop offset="100%" stopColor="#E65100" />
      </radialGradient>
      <linearGradient id="notoThumbFinger" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFE082" />
        <stop offset="55%" stopColor="#FFB300" />
        <stop offset="100%" stopColor="#EF6C00" />
      </linearGradient>
      <linearGradient id="notoThumbCuff" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
    </defs>

    {/* Wrist sleeve */}
    <rect x="14" y="54" width="22" height="54" rx="10" fill="url(#notoThumbCuff)" />
    <ellipse cx="23" cy="66" rx="3.5" ry="7" fill="rgba(255,255,255,0.28)" />

    {/* Palm & upward thumb silhouette */}
    <path
      d="M34 56 C44 46, 54 34, 59 18 C61 10, 69 9, 73 14 C77 20, 74 36, 70 46 L96 46 C105 46, 111 52, 110 60 C110 65, 107 69, 104 71 C108 74, 108 81, 103 85 C106 89, 104 96, 98 99 C100 104, 96 110, 88 110 L46 110 C39 110, 34 104, 34 96 Z"
      fill="url(#notoThumbGold)"
    />

    {/* Sculpted 3D finger ridges */}
    <rect x="76" y="48" width="32" height="15" rx="7.5" fill="url(#notoThumbFinger)" />
    <rect x="77" y="64" width="30" height="15" rx="7.5" fill="url(#notoThumbFinger)" />
    <rect x="75" y="80" width="28" height="14.5" rx="7.2" fill="url(#notoThumbFinger)" />
    <rect x="72" y="95" width="25" height="14" rx="7" fill="url(#notoThumbFinger)" />

    {/* Glossy specular highlights */}
    <path
      d="M62 20 C64 16, 67 16, 68 20 C67 28, 63 36, 59 42"
      fill="none"
      stroke="rgba(255,255,255,0.72)"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <ellipse cx="89" cy="52" rx="9" ry="2.6" fill="rgba(255,255,255,0.45)" />
    <ellipse cx="89" cy="68" rx="8" ry="2.4" fill="rgba(255,255,255,0.38)" />
  </svg>
);

const NotoThumbsUpBadge: React.FC = () => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative z-10 mx-auto mb-3 pt-2 w-28 h-28 flex items-center justify-center">
      {/* Rotated glow aura behind the thumbs-up while zooming; hides cleanly when zoom ends */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-full blur-md animate-burst-aura motion-reduce:animate-none"
        style={{
          background:
            'conic-gradient(from 0deg, var(--xf-accent), #fbbf24, var(--xf-primary), #fbbf24, var(--xf-accent))',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-full blur-2xl animate-burst-aura"
        style={{
          background:
            'radial-gradient(circle, rgba(251, 191, 36, 0.6) 0%, var(--xf-accent) 48%, transparent 74%)',
        }}
      />
      <Sparkles
        aria-hidden="true"
        className="w-4 h-4 text-amber-400 absolute top-1 left-2 animate-sparkle-pop"
      />
      <Sparkles
        aria-hidden="true"
        className="w-3.5 h-3.5 text-[var(--xf-accent)] absolute top-2 right-1.5 animate-sparkle-pop"
      />
      <div className="relative z-10 w-[80px] h-[80px] animate-thumbs-zoom select-none flex items-center justify-center">
        {imgFailed ? (
          <NotoThumbsUp3DFallback />
        ) : (
          <img
            src={NOTO_3D_THUMBS_UP_URL}
            alt="Thumbs up"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(245,158,11,0.35)]"
          />
        )}
      </div>
    </div>
  );
};

export const SuccessModal: React.FC<SuccessModalProps> = ({ info, onClose }) => {
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 30,
    active: false,
  });
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (!info) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [info, onClose]);

  if (!info) return null;

  const displayExam =
    info.examName.toLowerCase() === 'custom spec' ? 'Exam' : info.examName;
  const animKey = `${info.examName}-${info.fileName}-${info.detailLine}`;
  const templateUrl =
    info.shareUrl ??
    (typeof window !== 'undefined' ? window.location.href : 'https://xamfix.pages.dev/');
  const richShareText = `🩺 Formatted my ${displayExam} upload on XamFix in seconds — exact portal px & KB, zero ads, 100% offline in-browser.\n\nSkip 5 websites. Open ${displayExam} template:\n${templateUrl}`;

  const handleShareTemplate = async () => {
    trackXamFixEvent('share_template', { examName: displayExam });
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `XamFix · ${displayExam} Upload Template`,
          text: `Formatted my ${displayExam} upload on XamFix in seconds — exact px & KB, 100% offline, zero ads.`,
          url: templateUrl,
        });
        return;
      } catch {
        // user cancelled or unsupported — fall back to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(richShareText);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(richShareText)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="xamfix-wish-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 apple-frosted-bar animate-fade-in"
    >
      {/* Ambient Glow Card Wrapper */}
      <div
        role="presentation"
        key={animKey}
        onClick={(e) => e.stopPropagation()}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setSpot({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
            active: true,
          });
        }}
        onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
        className="relative w-full max-w-md animate-pop-in"
      >
        {/* Outer soft luminous aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-[28px] blur-2xl animate-halo-pulse"
          style={{
            background:
              'radial-gradient(circle at 50% 25%, rgba(251, 191, 36, 0.34), transparent 55%), radial-gradient(circle at 50% 75%, var(--xf-accent), transparent 65%)',
          }}
        />

        {/* Rotating luminous hairline border frame */}
        <div className="relative p-[1.5px] rounded-[20px] overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[65%] animate-glow-spin"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, var(--xf-accent) 75deg, #fbbf24 140deg, transparent 210deg, var(--xf-focus) 300deg, transparent 360deg)',
            }}
          />

          {/* Card Body */}
          <div className="relative bg-[var(--xf-card)] rounded-[18.5px] p-7 text-center overflow-hidden">
            {/* Pointer-tracking inner glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: spot.active ? 0.16 : 0.08,
                background: `radial-gradient(320px circle at ${spot.x}% ${spot.y}%, var(--xf-accent), transparent 65%)`,
              }}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-rose-500/12 hover:bg-rose-500/22 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* 3D Noto Thumbs-Up Zoom-Up & Zoom-Down Celebration */}
            <NotoThumbsUpBadge key={animKey} />

            <p className="relative z-10 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--xf-accent)] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/15 px-3 py-1 rounded-full mb-3">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {info.isKit ? 'Exam Kit Downloaded' : 'Download Complete'}
            </p>

            <h2
              id="xamfix-wish-title"
              className="relative z-10 text-[24px] sm:text-[28px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.022em] leading-[1.15]"
            >
              All the best for your {displayExam}!
            </h2>

            <p className="relative z-10 mt-2.5 text-[15px] text-[#7a7a7a] dark:text-[#cccccc] leading-[1.47]">
              Formatted to exact portal specifications and saved locally on your device.
            </p>

            <div className="relative z-10 mt-5 px-4 py-3 rounded-[11px] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/10 text-left">
              <p className="text-[13px] font-semibold text-[#1d1d1f] dark:text-white truncate">
                {info.fileName}
              </p>
              <p className="text-[12px] font-mono-num text-[#7a7a7a] dark:text-[#cccccc] mt-0.5">
                {info.detailLine}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="relative z-10 mt-6 w-full py-3 px-6 rounded-full text-[15px] font-normal bg-[var(--xf-primary)] hover:bg-[var(--xf-primary-hover)] text-[var(--xf-on-primary)] active:scale-95 transition-transform cursor-pointer"
            >
              Continue
            </button>

            <div className="relative z-10 mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={handleShareTemplate}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-[13px] font-medium bg-[var(--xf-primary-soft)] text-[var(--xf-primary)] dark:text-[var(--xf-accent)] border border-[var(--xf-primary)]/25 hover:opacity-90 active:scale-95 transition cursor-pointer"
              >
                {copiedShare ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Template Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share {displayExam} Template</span>
                  </>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackXamFixEvent('share_template', { examName: displayExam, mode: 'whatsapp' })}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-[13px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>

            <p className="relative z-10 mt-4 text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">
              Zero-stress exam uploads for medicos — built by a proud medico&apos;s husband ❤️
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
