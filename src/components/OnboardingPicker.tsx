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
} from 'lucide-react';
import {
  EXAM_CORES,
  MEDICAL_EXAMS,
  type ConductingBody,
  type ExamCoreId,
} from '../data/exams';
import { SpotlightCard } from './reactbits/SpotlightCard';
import { BlurText } from './reactbits/BlurText';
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
  nursing: <HeartPulse className="w-5 h-5" />,
  custom: <SlidersHorizontal className="w-5 h-5" />,
};

const BODY_BADGE_STYLES: Record<ConductingBody, string> = {
  NBEMS: 'bg-teal-50 text-teal-700 border-teal-200',
  AIIMS: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  NTA: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UPSC: 'bg-amber-50 text-amber-800 border-amber-200',
  AFMS: 'bg-lime-50 text-lime-800 border-lime-200',
  Custom: 'bg-slate-100 text-slate-700 border-slate-200',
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
      className="max-w-3xl mx-auto py-4 sm:py-8 px-1"
    >
      <div className="bg-white border border-slate-200/90 rounded-3xl shadow-sm overflow-hidden">
        {/* Top Progress Header */}
        <div className="px-5 sm:px-7 py-5 border-b border-slate-100 bg-gradient-to-b from-slate-50/90 to-white flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                {activeCore ? 'Step 2 of 2 · Pick Exam' : 'Step 1 of 2 · Choose Core'}
              </span>
              {activeCore && (
                <button
                  type="button"
                  onClick={onBackToCores}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  All Cores
                </button>
              )}
            </div>

            <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {activeCore ? (
                <BlurText text={`Select your ${activeCore.label} exam`} delay={25} />
              ) : (
                <BlurText text="Which stream are you applying for?" delay={25} />
              )}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {activeCore
                ? 'Tap an exam to load its exact photo, signature & thumb dimensions and KB rules.'
                : 'Pick your stream below — we remember it for your next visit.'}
            </p>

            {!activeCore && (
              <div className="mt-3.5 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white border border-emerald-500 shadow-xs">
                <p className="text-xs sm:text-[13px] leading-relaxed text-emerald-50">
                  <strong className="text-white font-bold">
                    Built for NEET PG, INI-CET, NEET UG, NEET MDS &amp; FMGE:
                  </strong>{' '}
                  Resize your passport photo, signature, postcard &amp; thumb impression to exact NBEMS, AIIMS &amp; NTA pixel, DPI, and KB rules — clean shadowed paper, add Name &amp; DOP slates, and download locally in seconds.
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-white/95 text-emerald-800 shadow-2xs">
                    Photo, Sign &amp; LTI
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-white/95 text-emerald-800 shadow-2xs">
                    Exact KB &amp; DPI
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-white/95 text-emerald-800 shadow-2xs">
                    Clean Paper &amp; Name/DOP
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-white/95 text-emerald-800 shadow-2xs">
                    Exam Kit (.zip)
                  </span>
                </div>
              </div>
            )}
          </div>

          {canDismiss && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Back to studio"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body: Step 1 (4 Cores) or Step 2 (Filtered Exams) */}
        <div className="p-5 sm:p-7 space-y-5">
          {!activeCore ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {EXAM_CORES.map((core) => (
                <SpotlightCard
                  key={core.id}
                  className="rounded-2xl border border-slate-200 bg-white hover:border-teal-500 hover:shadow-md transition"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCore(core.id)}
                    className="w-full h-full text-left p-4 sm:p-5 flex items-start gap-3.5 cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center shrink-0 group-hover:bg-teal-600 group-hover:text-white transition">
                      {CORE_ICONS[core.id]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-slate-900 group-hover:text-teal-800">
                          {core.label}
                        </h3>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-teal-600 group-hover:translate-x-0.5 transition shrink-0" />
                      </div>
                      <p className="text-xs font-medium text-slate-600 mt-0.5">{core.tagline}</p>
                      <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-1">
                        {core.examples}
                      </p>
                    </div>
                  </button>
                </SpotlightCard>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {coreExams.map((exam) => (
                <SpotlightCard
                  key={exam.id}
                  className="rounded-2xl border border-slate-200 bg-white hover:border-teal-500 hover:shadow-md transition"
                >
                  <button
                    type="button"
                    onClick={() => onSelectExam(activeCore.id, exam.id)}
                    className="w-full h-full text-left p-4 cursor-pointer group flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-extrabold text-slate-900 group-hover:text-teal-800">
                          {exam.name}
                        </h3>
                        <span
                          className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded border ${
                            BODY_BADGE_STYLES[exam.body]
                          }`}
                        >
                          {exam.body}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{exam.fullName}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1">
                        {exam.slots.map((s) => (
                          <span
                            key={s.id}
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                          >
                            <CheckCircle2 className="w-2.5 h-2.5 text-teal-600" />
                            {s.shortLabel}
                          </span>
                        ))}
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-teal-600 group-hover:translate-x-0.5 transition shrink-0" />
                    </div>
                  </button>
                </SpotlightCard>
              ))}
            </div>
          )}

          <PrivacyStamp compact />
        </div>
      </div>
    </section>
  );
};
