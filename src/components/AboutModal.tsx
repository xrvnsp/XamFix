import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, PlayCircle, ShieldCheck, WifiOff, X, Zap } from 'lucide-react';
import { XamFixLogo } from './XamFixLogo';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  onWatchTour: () => void;
}

const GitHubMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose, onWatchTour }) => {
  const [badgeFailed, setBadgeFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="xamfix-about-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 apple-frosted-bar animate-fade-in motion-reduce:animate-none"
    >
      <div
        role="presentation"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[20px] bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/15 shadow-2xl p-6 sm:p-7 animate-pop-in motion-reduce:animate-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <XamFixLogo className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <h2
                id="xamfix-about-title"
                className="text-[20px] sm:text-[22px] font-semibold text-[#1d1d1f] dark:text-white tracking-tight"
              >
                About XamFix
              </h2>
              <p className="text-[13px] text-[var(--xf-primary)] dark:text-[var(--xf-accent)] font-medium">
                Skip 5 websites. One studio for every exam upload.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dialog"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Authentic Story */}
        <div className="mt-5 p-4 rounded-[14px] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/10">
          <p className="text-[14px] leading-[1.55] text-[#1d1d1f] dark:text-[#e5e5ea]">
            Every exam and counselling season, my wife and her medico friends had to jump across
            4–5 ad-filled websites just to crop a passport photo, clean a shadowed phone-camera
            signature, remove a wall background, and compress certificates under strict KB limits.
            So I built <strong>XamFix</strong> as one clean, offline studio that handles every step
            in seconds.
          </p>
          <p className="mt-2.5 text-[13px] font-medium text-[#555555] dark:text-[#cccccc]">
            Built by a proud medico&apos;s husband · Open Source &amp; Open for Contributions.
          </p>
        </div>

        {/* 3 Core Guarantees */}
        <ul className="mt-4 space-y-2.5 text-[13px] text-[#333333] dark:text-[#d4d4d8]">
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[var(--xf-accent)] mt-0.5 shrink-0" />
            <span>
              <strong className="text-[#1d1d1f] dark:text-white">100% On-Device:</strong> Cropping,
              paper whitening, AI Cutout, and PDF compression run locally in your browser. Files
              never touch any server.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <WifiOff className="w-4 h-4 text-[var(--xf-accent)] mt-0.5 shrink-0" />
            <span>
              <strong className="text-[#1d1d1f] dark:text-white">Offline-Ready:</strong> Cached
              locally so it keeps working even on low-signal exam center networks.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Zap className="w-4 h-4 text-[var(--xf-accent)] mt-0.5 shrink-0" />
            <span>
              <strong className="text-[#1d1d1f] dark:text-white">Free, Ad-Free &amp; Open Source:</strong> Zero
              popups, zero watermarks, and open for community contributions (presets, bug fixes &amp; PRs welcome).
            </span>
          </li>
        </ul>

        {/* GitHub Badge & Creator Website */}
        <div className="mt-5 pt-4 border-t border-[#e0e0e0] dark:border-white/10 space-y-3">
          <p className="text-[12px] text-[#555555] dark:text-[#cccccc]">
            Open source on GitHub — issues, new exam presets, and pull requests are welcome.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="https://github.com/xrvnsp/XamFix"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] font-medium bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)] transition"
            >
              <GitHubMark className="w-4 h-4" />
              <span>xrvnsp/XamFix</span>
              {!badgeFailed && (
                <img
                  src="https://img.shields.io/github/stars/xrvnsp/XamFix?style=flat-square&label=Stars&color=10b981"
                  alt="GitHub stars"
                  onError={() => setBadgeFailed(true)}
                  className="h-4 rounded"
                />
              )}
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>

            <a
              href="https://www.xrvnsp.qd.je"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-medium bg-[var(--xf-primary-soft)] text-[var(--xf-primary)] dark:text-[var(--xf-accent)] border border-[var(--xf-primary)]/25 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)] transition"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Portfolio · xrvnsp.qd.je</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>

            <button
              type="button"
              onClick={() => {
                onClose();
                onWatchTour();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-medium bg-black/5 dark:bg-white/10 text-[#1d1d1f] dark:text-white hover:bg-black/10 dark:hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)] transition cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>35s Tour</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
