import React, { useState } from 'react';
import {
  Search,
  Stethoscope,
  ShieldCheck,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  EXAM_CATEGORIES,
  MEDICAL_EXAMS,
  type ConductingBody,
  type ExamCategory,
  type MedicalExamPreset,
} from '../data/exams';

interface ExamSidebarProps {
  selectedCategory: ExamCategory;
  onSelectCategory: (cat: ExamCategory) => void;
  selectedExamId: string;
  onSelectExam: (examId: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

const BODY_BADGE_STYLES: Record<ConductingBody, string> = {
  NBEMS: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
  AIIMS: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
  NTA: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  UPSC: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  AFMS: 'bg-lime-50 text-lime-800 border-lime-200 dark:bg-lime-950/60 dark:text-lime-300 dark:border-lime-800',
  MCC: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  KEA: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
  'CET Cell': 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  'DME TN': 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
  ESIC: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  Custom: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const ExamSidebar: React.FC<ExamSidebarProps> = ({
  selectedCategory,
  onSelectCategory,
  selectedExamId,
  onSelectExam,
  searchQuery,
  onSearchChange,
}) => {
  const [mobileListOpen, setMobileListOpen] = useState(false);
  const q = searchQuery.trim().toLowerCase();

  const filteredExams = MEDICAL_EXAMS.filter((exam: MedicalExamPreset) => {
    const matchesCat = selectedCategory === 'all' || exam.category === selectedCategory;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      exam.name.toLowerCase().includes(q) ||
      exam.fullName.toLowerCase().includes(q) ||
      exam.body.toLowerCase().includes(q) ||
      exam.cycleNote.toLowerCase().includes(q)
    );
  });

  return (
    <aside className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
      <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-b from-slate-50/80 to-white dark:from-slate-900 dark:to-slate-900">
        <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Stethoscope className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Medical &amp; Dental
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Categorized portal presets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {filteredExams.length}
            </span>
            <button
              type="button"
              onClick={() => setMobileListOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {mobileListOpen ? 'Compact' : 'Browse All'}
              {mobileListOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className={`relative mb-2.5 sm:mb-3 ${mobileListOpen ? 'block' : 'hidden lg:block'}`}>
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search NEET, MDS, INI-CET..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {EXAM_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                title={cat.description}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Horizontal Strip for Mobile & Tablet */}
      {!mobileListOpen && (
        <div className="lg:hidden px-3 py-2.5 flex gap-2 overflow-x-auto bg-white dark:bg-slate-900">
          {filteredExams.map((exam) => {
            const isSelected = exam.id === selectedExamId;
            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => onSelectExam(exam.id)}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-teal-50 text-teal-900 border-teal-500 ring-1 ring-teal-500/30 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-500'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700'
                }`}
              >
                <span>{exam.name}</span>
                <span
                  className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${
                    BODY_BADGE_STYLES[exam.body]
                  }`}
                >
                  {exam.body}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Full Exam List */}
      <div
        className={`p-2.5 space-y-1.5 max-h-[340px] lg:max-h-[calc(100vh-290px)] overflow-y-auto ${
          mobileListOpen ? 'block' : 'hidden lg:block'
        }`}
      >
        {filteredExams.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              No exams match "{searchQuery}"
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('all');
              }}
              className="mt-2 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          filteredExams.map((exam) => {
            const isSelected = exam.id === selectedExamId;
            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => {
                  onSelectExam(exam.id);
                  setMobileListOpen(false);
                }}
                className={`w-full text-left p-3 rounded-xl border transition cursor-pointer group ${
                  isSelected
                    ? 'bg-teal-50/70 border-teal-500 ring-1 ring-teal-500/30 shadow-xs dark:bg-teal-950/50 dark:border-teal-500'
                    : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50/70 dark:bg-slate-900 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-sm font-bold truncate ${
                          isSelected
                            ? 'text-teal-950 dark:text-teal-200'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {exam.name}
                      </span>
                      {exam.id === 'custom-spec' && (
                        <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {exam.fullName}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                      BODY_BADGE_STYLES[exam.body]
                    }`}
                  >
                    {exam.body}
                  </span>
                </div>

                <div className="flex items-center flex-wrap gap-1 mt-2">
                  {exam.slots.map((s) => (
                    <span
                      key={s.id}
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        isSelected
                          ? 'bg-white/90 text-teal-800 border border-teal-200/80 dark:bg-teal-900/60 dark:text-teal-200 dark:border-teal-700'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {s.shortLabel}
                    </span>
                  ))}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Privacy Footnote */}
      <div className="hidden lg:flex px-3.5 py-2.5 bg-emerald-600 text-white border-t border-emerald-500 items-center gap-2 text-[11px] font-semibold">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
        <span>100% client-side. Files never leave your device.</span>
      </div>
    </aside>
  );
};
