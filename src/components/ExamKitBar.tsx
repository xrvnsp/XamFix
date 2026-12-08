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
    <section className="bg-white border border-teal-200 rounded-2xl p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center">
            <PackageCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {examName} Exam Kit ({savedItems.length}/{slots.length} ready)
            </h3>
            <p className="text-[11px] text-slate-500">
              Bundle your resized documents into one ready-to-upload ZIP archive.
            </p>
          </div>
        </div>

        <ClickSpark sparkColor="#14b8a6" sparkRadius={24}>
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 shadow-xs transition cursor-pointer"
          >
            <Archive className="w-4 h-4 text-teal-400" />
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
                className="flex items-center justify-between p-2.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 hover:border-teal-300 hover:bg-teal-50/30 text-left transition cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-600">{slot.shortLabel}</p>
                  <p className="text-[10px] text-slate-400">Pending · click to prepare</p>
                </div>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
                  Add
                </span>
              </button>
            );
          }

          return (
            <div
              key={slot.id}
              className="flex items-center gap-2.5 p-2 rounded-xl border border-emerald-200 bg-emerald-50/40"
            >
              <img
                src={item.previewUrl}
                alt={item.slotLabel}
                className="w-10 h-10 object-contain rounded border border-slate-200 bg-white shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                  <p className="text-xs font-bold text-slate-900 truncate">{slot.shortLabel}</p>
                </div>
                <p className="text-[10px] font-mono-num text-slate-600">
                  {item.widthPx}×{item.heightPx} · {item.sizeKB.toFixed(1)} KB
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onDownloadItem(item)}
                  className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer"
                  title={`Download ${item.filename}`}
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(slot.id)}
                  className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 cursor-pointer"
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
