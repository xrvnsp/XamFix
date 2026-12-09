import React from 'react';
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
} from 'lucide-react';
import {
  EXAM_CORES,
  MEDICAL_EXAMS,
  type ExamCoreId,
} from '../data/exams';
import { PrivacyStamp } from './PrivacyStamp';

interface OnboardingPickerProps {
  selectedCoreId: ExamCoreId | null;
  onSelectCore: (coreId: ExamCoreId) => void;
  onBackToCores: () => void;
  onSelectExam: (coreId: ExamCoreId, examId: string) => void;
  canDismiss?: boolean;
  onDismiss?: () => void;
}

const CORE_ICONS: Record<ExamCoreId, React.ReactNode> = {
  medical: <Stethoscope className="w-5 h-5" />,
  dental: <Smile className="w-5 h-5" />,
  counselling: <Building2 className="w-5 h-5" />,
  nursing: <HeartPulse className="w-5 h-5" />,
  custom: <SlidersHorizontal className="w-5 h-5" />,
};

export const OnboardingPicker: React.FC<OnboardingPickerProps> = ({
  selectedCoreId,
  onSelectCore,
  onBackToCores,
  onSelectExam,
  canDismiss = false,
  onDismiss,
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
      <div className="bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] overflow-hidden">
        {/* Museum-Gallery Display Header */}
        <div className="px-6 sm:px-10 py-8 sm:py-10 border-b border-[#f0f0f0] dark:border-white/10 bg-[#fafafc] dark:bg-[#252527]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-normal bg-white dark:bg-[#2a2a2c] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15">
                  {activeCore ? 'Step 2 of 2 · Pick Exam' : 'Step 1 of 2 · Choose Core'}
                </span>
                {activeCore && (
                  <button
                    type="button"
                    onClick={onBackToCores}
                    className="inline-flex items-center gap-1 text-[14px] font-normal text-[#0066cc] dark:text-[#2997ff] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    All Cores
                  </button>
                )}
              </div>

              <h2 className="text-[28px] sm:text-[40px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.022em] leading-[1.1]">
                {activeCore
                  ? `Select your ${activeCore.label} exam.`
                  : 'Which stream are you applying for?'}
              </h2>
              <p className="text-[17px] text-[#7a7a7a] dark:text-[#cccccc] mt-2 leading-[1.47] tracking-[-0.374px]">
                {activeCore
                  ? 'Choose an exam to load exact photo, signature, and thumb dimensions and KB caps.'
                  : 'Pick your track below. We save your selection automatically for your next session.'}
              </p>
            </div>

            {canDismiss && onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Back to studio"
                className="w-11 h-11 rounded-full bg-[#d2d2d7]/50 dark:bg-[#2a2a2c] text-[#1d1d1f] dark:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {!activeCore && (
            <div className="mt-6 p-5 rounded-[18px] bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/10">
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
                      className="text-[12px] font-normal px-3 py-1 rounded-full bg-[#f5f5f7] dark:bg-[#252527] text-[#1d1d1f] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/10"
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
              {EXAM_CORES.map((core) => (
                <button
                  key={core.id}
                  type="button"
                  onClick={() => onSelectCore(core.id)}
                  className={`rounded-[18px] border border-[#e0e0e0] dark:border-white/10 bg-[#fafafc] dark:bg-[#2a2a2c] hover:border-[#0071e3] dark:hover:border-[#2997ff] text-left p-5 flex items-start gap-4 active:scale-[0.98] transition-all cursor-pointer group ${
                    core.id === 'custom' ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-white dark:bg-[#252527] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center shrink-0">
                    {CORE_ICONS[core.id]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
                        {core.label}
                      </h3>
                      <ArrowRight className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff] group-hover:translate-x-0.5 transition-transform shrink-0" />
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
                  className="w-full text-left p-5 rounded-[18px] border border-[#e0e0e0] dark:border-white/10 bg-[#fafafc] dark:bg-[#2a2a2c] hover:border-[#0071e3] dark:hover:border-[#2997ff] cursor-pointer group flex flex-col justify-between gap-4 active:scale-[0.98] transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
                        {exam.name}
                      </h3>
                      <span className="shrink-0 text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-white dark:bg-[#252527] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/15">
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
                          className="inline-flex items-center gap-1 text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-white dark:bg-[#252527] text-[#1d1d1f] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/10"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#0066cc] dark:text-[#2997ff]" />
                          {s.shortLabel}
                        </span>
                      ))}
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff] group-hover:translate-x-0.5 transition-transform shrink-0" />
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
