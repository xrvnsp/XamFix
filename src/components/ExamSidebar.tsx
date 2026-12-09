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
    <aside className="flex flex-col bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] overflow-hidden">
      <div className="p-4 border-b border-[#f0f0f0] dark:border-white/10 bg-[#fafafc] dark:bg-[#252527]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#f5f5f7] dark:bg-[#2a2a2c] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.224px] leading-tight">
                Medical &amp; Dental
              </h2>
              <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">
                Official portal specs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-mono-num px-2.5 py-0.5 rounded-full bg-white dark:bg-[#2a2a2c] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/10">
              {filteredExams.length}
            </span>
            <button
              type="button"
              onClick={() => setMobileListOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-normal bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 text-[#0066cc] dark:text-[#2997ff] active:scale-95 transition-transform cursor-pointer"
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

        {/* Apple Pill Search Input (44px) */}
        <div className={`relative mb-3 ${mobileListOpen ? 'block' : 'hidden lg:block'}`}>
          <Search className="w-3.5 h-3.5 text-[#7a7a7a] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search NEET, INI-CET, KEA..."
            className="w-full h-11 pl-10 pr-4 text-[14px] bg-white dark:bg-[#2a2a2c] border border-black/[0.08] dark:border-white/15 rounded-full text-[#1d1d1f] dark:text-white placeholder:text-[#7a7a7a] focus:outline-none focus:ring-2 focus:ring-[#0071e3] transition"
          />
        </div>

        {/* Category Pill Chips */}
        <div className="flex flex-wrap gap-1.5">
          {EXAM_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                title={cat.description}
                className={`px-3 py-1 rounded-full text-[12px] font-normal active:scale-95 transition-transform cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0066cc] text-white'
                    : 'bg-white text-[#333333] border border-[#e0e0e0] hover:border-[#0066cc] dark:bg-[#2a2a2c] dark:text-[#cccccc] dark:border-white/15 dark:hover:border-[#2997ff]'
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
        <div className="lg:hidden px-3 py-3 flex gap-2 overflow-x-auto bg-white dark:bg-[#272729]">
          {filteredExams.map((exam) => {
            const isSelected = exam.id === selectedExamId;
            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => onSelectExam(exam.id)}
                className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] active:scale-95 transition-transform cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-white dark:bg-[#2a2a2c] text-[#1d1d1f] dark:text-white border-2 border-[#0071e3] font-semibold'
                    : 'bg-[#fafafc] dark:bg-[#252527] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/10 font-normal'
                }`}
              >
                <span>{exam.name}</span>
                <span className="text-[10px] text-[#7a7a7a] dark:text-[#cccccc]">
                  {exam.body}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Full Exam List */}
      <div
        className={`p-3 space-y-2 max-h-[340px] lg:max-h-[calc(100vh-320px)] overflow-y-auto ${
          mobileListOpen ? 'block' : 'hidden lg:block'
        }`}
      >
        {filteredExams.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <p className="text-[14px] text-[#7a7a7a] dark:text-[#cccccc]">
              No exams match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('all');
              }}
              className="mt-2 text-[14px] font-normal text-[#0066cc] dark:text-[#2997ff] hover:underline cursor-pointer"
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
                className={`w-full text-left p-3.5 rounded-[11px] transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#f5f5f7] dark:bg-[#2a2a2c] border-2 border-[#0071e3]'
                    : 'bg-white dark:bg-[#272729] border border-[#f0f0f0] dark:border-white/10 hover:border-[#0066cc]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white truncate">
                        {exam.name}
                      </span>
                      {exam.id === 'custom-spec' && (
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#7a7a7a] shrink-0" />
                      )}
                    </div>
                    <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] line-clamp-1 mt-0.5">
                      {exam.fullName}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-normal px-2 py-0.5 rounded-full bg-[#f5f5f7] dark:bg-[#252527] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/10">
                    {exam.body}
                  </span>
                </div>

                <div className="flex items-center flex-wrap gap-1 mt-2">
                  {exam.slots.map((s) => (
                    <span
                      key={s.id}
                      className="text-[11px] px-2 py-0.5 rounded-full font-normal bg-[#f5f5f7] dark:bg-[#252527] text-[#333333] dark:text-[#cccccc]"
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

      {/* Flat Footnote */}
      <div className="hidden lg:flex px-4 py-3 bg-[#fafafc] dark:bg-[#252527] text-[#7a7a7a] dark:text-[#cccccc] border-t border-[#f0f0f0] dark:border-white/10 items-center gap-2 text-[12px]">
        <ShieldCheck className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff] shrink-0" />
        <span>100% client-side. Never uploaded.</span>
      </div>
    </aside>
  );
};
