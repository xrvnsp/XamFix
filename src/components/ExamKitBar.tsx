import React from 'react';
import { PackageCheck, Download, Trash2, CheckCircle2, Archive } from 'lucide-react';
import type { DocumentSlotSpec } from '../data/exams';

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
    <section className="bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#f5f5f7] dark:bg-[#252527] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center shrink-0">
            <PackageCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
              {examName} Exam Kit ({savedItems.length}/{slots.length} ready)
            </h3>
            <p className="text-[13px] text-[#7a7a7a] dark:text-[#cccccc]">
              Bundle resized documents into one ZIP archive.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[14px] font-normal bg-[#0066cc] hover:bg-[#0071e3] text-white active:scale-95 transition-transform cursor-pointer"
        >
          <Archive className="w-4 h-4" />
          Download Kit (.zip)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {slots.map((slot) => {
          const item = savedItems.find((s) => s.slotId === slot.id);
          if (!item) {
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onSelectSlot(slot.id)}
                className="flex items-center justify-between p-3 rounded-[11px] border border-dashed border-[#e0e0e0] dark:border-white/15 bg-[#fafafc] dark:bg-[#252527] hover:border-[#0071e3] text-left transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-[13px] font-semibold text-[#333333] dark:text-white">
                    {slot.shortLabel}
                  </p>
                  <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">
                    Pending · click to prepare
                  </p>
                </div>
                <span className="text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 text-[#0066cc] dark:text-[#2997ff]">
                  Add
                </span>
              </button>
            );
          }

          return (
            <div
              key={slot.id}
              className="flex items-center gap-2.5 p-2.5 rounded-[11px] border border-[#0071e3] bg-[#f5f5f7] dark:bg-[#252527]"
            >
              <img
                src={item.previewUrl}
                alt={item.slotLabel}
                className="w-10 h-10 object-contain rounded-[8px] border border-[#e0e0e0] dark:border-white/15 bg-white shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0066cc] dark:text-[#2997ff] shrink-0" />
                  <p className="text-[13px] font-semibold text-[#1d1d1f] dark:text-white truncate">
                    {slot.shortLabel}
                  </p>
                </div>
                <p className="text-[11px] font-mono-num text-[#7a7a7a] dark:text-[#cccccc]">
                  {item.widthPx}×{item.heightPx} · {item.sizeKB.toFixed(1)} KB
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onDownloadItem(item)}
                  className="p-1.5 rounded-lg bg-white dark:bg-[#2a2a2c] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15 cursor-pointer"
                  title={`Download ${item.filename}`}
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(slot.id)}
                  className="p-1.5 rounded-lg bg-white dark:bg-[#2a2a2c] text-[#7a7a7a] hover:text-[#ff3b30] border border-[#e0e0e0] dark:border-white/15 cursor-pointer"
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
