import React, { useEffect } from 'react';
import { Sparkles, CheckCircle2, X, Stethoscope, PackageCheck } from 'lucide-react';
import { BlurText } from './reactbits/BlurText';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-teal-200 dark:border-slate-700 rounded-3xl p-6 shadow-2xl text-center overflow-hidden animate-pop-in"
      >
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-950 dark:to-emerald-950 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-600 dark:text-teal-300 mb-4 shadow-xs">
          {info.isKit ? (
            <PackageCheck className="w-7 h-7" />
          ) : (
            <Stethoscope className="w-7 h-7" />
          )}
          <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900/80 border border-amber-200 dark:border-amber-700 text-amber-600 dark:text-amber-300 flex items-center justify-center shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
        </div>

        <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-white bg-emerald-600 border border-emerald-500 px-2.5 py-0.5 rounded-full mb-2">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {info.isKit ? 'Exam Kit Downloaded' : 'Download Complete'}
        </p>

        <h2
          id="xamfix-wish-title"
          className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug justify-center"
        >
          <BlurText text={`All the best for your ${displayExam}!`} delay={35} className="justify-center" />
        </h2>

        <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Your upload is formatted to exact portal specs and saved locally. Wishing you a smooth application and top rank!
        </p>

        <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-left">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
            {info.fileName}
          </p>
          <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
            {info.detailLine}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-xs transition cursor-pointer"
        >
          Continue
        </button>

        <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-400">
          Zero-stress exam uploads for medicos — built by a proud medico&apos;s husband ❤️
        </p>
      </div>
    </div>
  );
};
