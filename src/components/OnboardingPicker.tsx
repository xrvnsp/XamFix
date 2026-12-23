import React, { useState } from 'react';
import {
  Stethoscope,
  HeartPulse,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  X,
  Smile,
  Building2,
  PlayCircle,
} from 'lucide-react';
import {
  EXAM_CORES,
  MEDICAL_EXAMS,
  type ExamCoreId,
} from '../data/exams';
import { PrivacyStamp } from './PrivacyStamp';

type CoreId = ExamCoreId | 'research-funding';
const destinations = [...EXAM_CORES, {
  id: 'research-funding' as const,
  label: 'Research Funding',
  tagline: 'Find grants and track deadlines',
  examples: 'ICMR, ANRF, IndiaAI–NCG, IADR',
}];

interface OnboardingPickerProps {
  selectedCoreId: ExamCoreId | null;
  onSelectCore: (coreId: CoreId) => void;
  onBackToCores: () => void;
  onSelectExam: (coreId: ExamCoreId, examId: string) => void;
  canDismiss?: boolean;
  onDismiss?: () => void;
  onWatchTour?: () => void;
}

const CORE_ICON_CONFIG: Record<
  CoreId,
  { notoCode: string; fallback: React.ReactNode }
> = {
  'research-funding': { notoCode: '1f4a1', fallback: <span>💡</span> },
  medical: {
    notoCode: '1fa7a',
    fallback: <Stethoscope className="w-5 h-5" />,
  },
  dental: {
    notoCode: '1f601',
    fallback: <Smile className="w-5 h-5" />,
  },
  counselling: {
    notoCode: '1f393',
    fallback: <Building2 className="w-5 h-5" />,
  },
  nursing: {
    notoCode: '1f493',
    fallback: <HeartPulse className="w-5 h-5" />,
  },
  custom: {
    notoCode: '2699',
    fallback: <SlidersHorizontal className="w-5 h-5" />,
  },
};

const NotoCoreIcon: React.FC<{ coreId: CoreId }> = ({ coreId }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const { notoCode, fallback } = CORE_ICON_CONFIG[coreId];
  const src = `https://fonts.gstatic.com/s/e/notoemoji/latest/${notoCode}/512.webp`;

  if (imgFailed) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      onError={() => setImgFailed(true)}
      className="w-7 h-7 object-contain"
    />
  );
};

export const OnboardingPicker: React.FC<OnboardingPickerProps> = ({
  selectedCoreId,
  onSelectCore,
  onBackToCores,
  onSelectExam,
  canDismiss = false,
  onDismiss,
  onWatchTour,
}) => {
  const activeCore = selectedCoreId
    ? EXAM_CORES.find((c) => c.id === selectedCoreId) ?? null
    : null;

  const coreExams = activeCore
    ? MEDICAL_EXAMS.filter((e) => activeCore.examIds.includes(e.id))
    : [];

  return (
    <section
      aria-label="Exam quick setup"
      className="max-w-[980px] mx-auto py-4 sm:py-8 px-1"
    >
      <div className="bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] overflow-hidden">
        {/* Museum-Gallery Display Header */}
        <div className="px-6 sm:px-10 py-8 sm:py-10 border-b border-[#f0f0f0] dark:border-white/10 bg-[var(--xf-subtle)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center flex-wrap gap-2.5 sm:gap-3 mb-3">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-normal bg-[var(--xf-card)] text-[var(--xf-accent)] border border-[#e0e0e0] dark:border-white/15">
                  {activeCore ? 'Step 2 of 2 · Pick Exam' : 'Step 1 of 2 · Choose Core'}
                </span>
                {!activeCore && onWatchTour && (
                  <button
                    type="button"
                    onClick={onWatchTour}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12px] font-semibold bg-gradient-to-r from-emerald-500 to-teal-500 text-white border border-emerald-300/50 shadow-[0_0_16px_rgba(16,185,129,0.4)] hover:brightness-110 active:scale-95 transition cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    Watch 35s Tour
                  </button>
                )}
                {activeCore && (
                  <button
                    type="button"
                    onClick={onBackToCores}
                    className="inline-flex items-center gap-1 text-[14px] font-normal text-[var(--xf-accent)] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    All Cores
                  </button>
                )}
              </div>

              <h2 className="text-[28px] sm:text-[40px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.022em] leading-[1.1]">
                {activeCore
                  ? `Select your ${activeCore.label} exam.`
                  : 'What would you like to do?'}
              </h2>
              <p className="text-[17px] text-[#7a7a7a] dark:text-[#cccccc] mt-2 leading-[1.47] tracking-[-0.374px]">
                {activeCore
                  ? 'Choose an exam to load exact photo, signature, and thumb dimensions and KB caps.'
                  : 'Prepare exam documents or explore research funding.'}
              </p>
            </div>

            {canDismiss && onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Back to studio"
                className="w-11 h-11 rounded-full bg-rose-500/12 hover:bg-rose-500/22 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {!activeCore && (
            <div className="mt-6 p-5 rounded-[18px] bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10">
              <p className="text-[14px] sm:text-[15px] leading-[1.47] text-[#333333] dark:text-[#cccccc]">
                <strong className="font-semibold text-[#1d1d1f] dark:text-white">
                  Built for NEET PG, INI-CET, NEET UG, NEET MDS &amp; Counselling:
                </strong>{' '}
                Resize photos, auto-trim signatures, clean cream walls or shadowed paper, add Name &amp; DOP slates, and compress counselling PDFs — 100% locally in your browser.
              </p>
              <div className="flex flex-wrap gap-2 mt-3.5">
                {['Photo, Sign & LTI', 'Exact KB & DPI', 'White BG Clean', 'PDF ≤ 200 KB', 'Exam Kit (.zip)'].map(
                  (label) => (
                    <span
                      key={label}
                      className="text-[12px] font-normal px-3 py-1 rounded-full bg-[var(--xf-chip)] text-[#1d1d1f] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/10"
                    >
                      {label}
                    </span>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* Body: Step 1 (Cores) or Step 2 (Exams) */}
        <div className="p-6 sm:p-10 space-y-6">
          {!activeCore ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {destinations.map((core) => (
                <button
                  key={core.id}
                  type="button"
                  onClick={() => onSelectCore(core.id)}
                  className={`rounded-[18px] border border-[#e0e0e0] dark:border-white/10 bg-[var(--xf-subtle)] hover:border-[var(--xf-focus)] text-left p-5 flex items-start gap-4 active:scale-[0.98] transition-all cursor-pointer group`}
                >
                  <div className="w-11 h-11 rounded-full bg-[var(--xf-card)] text-[var(--xf-accent)] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center shrink-0">
                    <NotoCoreIcon coreId={core.id} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
                        {core.label}
                      </h3>
                      <ArrowRight className="w-4 h-4 text-[var(--xf-accent)] group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </div>
                    <p className="text-[14px] text-[#333333] dark:text-[#cccccc] mt-0.5">
                      {core.tagline}
                    </p>
                    <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] mt-1.5 line-clamp-1">
                      {core.examples}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {coreExams.map((exam) => (
                <button
                  key={exam.id}
                  type="button"
                  onClick={() => onSelectExam(activeCore.id, exam.id)}
                  className="w-full text-left p-5 rounded-[18px] border border-[#e0e0e0] dark:border-white/10 bg-[var(--xf-subtle)] hover:border-[var(--xf-focus)] cursor-pointer group flex flex-col justify-between gap-4 active:scale-[0.98] transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
                        {exam.name}
                      </h3>
                      <span className="shrink-0 text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-[var(--xf-card)] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/15">
                        {exam.body}
                      </span>
                    </div>
                    <p className="text-[14px] text-[#7a7a7a] dark:text-[#cccccc] mt-1.5 line-clamp-2 leading-[1.43]">
                      {exam.fullName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#f0f0f0] dark:border-white/10">
                    <div className="flex flex-wrap gap-1.5">
                      {exam.slots.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1 text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-[var(--xf-card)] text-[#1d1d1f] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/10"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[var(--xf-accent)]" />
                          {s.shortLabel}
                        </span>
                      ))}
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--xf-accent)] group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="pt-2">
            <PrivacyStamp compact />
          </div>
        </div>
      </div>
    </section>
  );
};
