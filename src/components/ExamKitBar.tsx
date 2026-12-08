import React from 'react';
import { PackageCheck, Download, Trash2, CheckCircle2, Archive } from 'lucide-react';
import type { DocumentSlotSpec } from '../data/exams';
import { ClickSpark } from './reactbits/ClickSpark';

export interface SavedKitItem {
  examId: string;
  examName: string;
  slotId: string;
  slotLabel: string;
  filename: string;
  blob: Blob;
  previewUrl: string;
  sizeKB: number;
  widthPx: number;
  heightPx: number;
}

interface ExamKitBarProps {
  examName: string;
  slots: DocumentSlotSpec[];
  savedItems: SavedKitItem[];
  onDownloadItem: (item: SavedKitItem) => void;
  onRemoveItem: (slotId: string) => void;
  onDownloadZip: () => void;
  onSelectSlot: (slotId: string) => void;
}

export const ExamKitBar: React.FC<ExamKitBarProps> = ({
  examName,
  slots,
  savedItems,
  onDownloadItem,
  onRemoveItem,
  onDownloadZip,
  onSelectSlot,
}) => {
  if (savedItems.length === 0) return null;

  return (
    <section className="bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 rounded-2xl p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 flex items-center justify-center">
            <PackageCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {examName} Exam Kit ({savedItems.length}/{slots.length} ready)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Bundle your resized documents into one ready-to-upload ZIP archive.
            </p>
          </div>
        </div>

        <ClickSpark sparkColor="#14b8a6" sparkRadius={24}>
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 shadow-xs transition cursor-pointer"
          >
            <Archive className="w-4 h-4 text-teal-400 dark:text-white" />
            Download Kit (.zip)
          </button>
        </ClickSpark>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {slots.map((slot) => {
          const item = savedItems.find((s) => s.slotId === slot.id);
          if (!item) {
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onSelectSlot(slot.id)}
                className="flex items-center justify-between p-2.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:border-teal-300 dark:hover:border-teal-600 hover:bg-teal-50/30 dark:hover:bg-teal-950/40 text-left transition cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {slot.shortLabel}
                  </p>
                  <p className="text-[10px] text-slate-400">Pending · click to prepare</p>
                </div>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300">
                  Add
                </span>
              </button>
            );
          }

          return (
            <div
              key={slot.id}
              className="flex items-center gap-2.5 p-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30"
            >
              <img
                src={item.previewUrl}
                alt={item.slotLabel}
                className="w-10 h-10 object-contain rounded border border-slate-200 dark:border-slate-700 bg-white shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {slot.shortLabel}
                  </p>
                </div>
                <p className="text-[10px] font-mono-num text-slate-600 dark:text-slate-300">
                  {item.widthPx}×{item.heightPx} · {item.sizeKB.toFixed(1)} KB
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onDownloadItem(item)}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  title={`Download ${item.filename}`}
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(slot.id)}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  title="Remove from kit"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
