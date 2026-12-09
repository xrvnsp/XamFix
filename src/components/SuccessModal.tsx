import React, { useEffect } from 'react';
import { CheckCircle2, X, Stethoscope, PackageCheck } from 'lucide-react';

export interface DownloadCelebrationInfo {
  examName: string;
  fileName: string;
  detailLine: string;
  isKit: boolean;
}

interface SuccessModalProps {
  info: DownloadCelebrationInfo | null;
  onClose: () => void;
}

export const SuccessModal: React.FC<SuccessModalProps> = ({ info, onClose }) => {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="xamfix-wish-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 apple-frosted-bar animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/15 rounded-[18px] p-7 text-center animate-pop-in"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-rose-500/12 hover:bg-rose-500/22 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-14 h-14 rounded-full bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center text-[var(--xf-accent)] mb-4">
          {info.isKit ? (
            <PackageCheck className="w-6 h-6" />
          ) : (
            <Stethoscope className="w-6 h-6" />
          )}
        </div>

        <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--xf-accent)] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/15 px-3 py-1 rounded-full mb-3">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {info.isKit ? 'Exam Kit Downloaded' : 'Download Complete'}
        </p>

        <h2
          id="xamfix-wish-title"
          className="text-[24px] sm:text-[28px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.022em] leading-[1.15]"
        >
          All the best for your {displayExam}!
        </h2>

        <p className="mt-2.5 text-[15px] text-[#7a7a7a] dark:text-[#cccccc] leading-[1.47]">
          Formatted to exact portal specifications and saved locally on your device.
        </p>

        <div className="mt-5 px-4 py-3 rounded-[11px] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/10 text-left">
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
          className="mt-6 w-full py-3 px-6 rounded-full text-[15px] font-normal bg-[var(--xf-primary)] hover:bg-[var(--xf-primary-hover)] text-[var(--xf-on-primary)] active:scale-95 transition-transform cursor-pointer"
        >
          Continue
        </button>

        <p className="mt-4 text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">
          Zero-stress exam uploads for medicos — built by a proud medico&apos;s husband ❤️
        </p>
      </div>
    </div>
  );
};
