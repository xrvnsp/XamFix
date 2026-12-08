import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  FolderPlus,
  FileCheck2,
  Info,
  Gauge,
  ArrowRight,
  Archive,
} from 'lucide-react';
import type { DocumentSlotSpec } from '../data/exams';
import type { ProcessedResult } from '../utils/imageProcessor';
import { SpotlightCard } from './reactbits/SpotlightCard';
import { CountUp } from './reactbits/CountUp';
import { ClickSpark } from './reactbits/ClickSpark';
import { PrivacyStamp } from './PrivacyStamp';

interface OutputPanelProps {
  examName: string;
  slot: DocumentSlotSpec;
  targetWidth: number;
  targetHeight: number;
  minKB: number;
  maxKB: number;
  targetKB: number;
  onChangeTargetKB: (kb: number) => void;
  isCustomMode: boolean;
  onChangeCustomDimensions: (w: number, h: number, minKB: number, maxKB: number) => void;
  result: ProcessedResult | null;
  isProcessing: boolean;
  onDownload: () => void;
  onSaveToKit: () => void;
  isSavedInKit: boolean;
  nextPendingSlot?: DocumentSlotSpec | null;
  allSlotsSaved?: boolean;
  onGoToNextSlot?: (slotId: string) => void;
  onDownloadKitZip?: () => void;
}

export const OutputPanel: React.FC<OutputPanelProps> = ({
  examName,
  slot,
  targetWidth,
  targetHeight,
  minKB,
  maxKB,
  targetKB,
  onChangeTargetKB,
  isCustomMode,
  onChangeCustomDimensions,
  result,
  isProcessing,
  onDownload,
  onSaveToKit,
  isSavedInKit,
  nextPendingSlot = null,
  allSlotsSaved = false,
  onGoToNextSlot,
  onDownloadKitZip,
}) => {
  const sizeOk = result ? result.sizeKB >= minKB && result.sizeKB <= maxKB : false;
  const dimsOk = result
    ? result.widthPx === targetWidth && result.heightPx === targetHeight
    : false;

  return (
    <div className="space-y-4">
      <SpotlightCard className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/90">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            2. Output &amp; Compliance
          </span>
          {result && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                sizeOk
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
              }`}
            >
              {sizeOk ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertTriangle className="w-3 h-3" />
              )}
              <span className="font-mono-num">
                <CountUp to={result.sizeKB} decimals={1} duration={300} /> KB
              </span>
            </span>
          )}
        </div>

        <div className="p-4 space-y-4">
          {isCustomMode ? (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Custom Spec Rules
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                    Width (px)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={3000}
                    value={targetWidth}
                    onChange={(e) =>
                      onChangeCustomDimensions(
                        Math.max(50, Number(e.target.value) || 100),
                        targetHeight,
                        minKB,
                        maxKB
                      )
                    }
                    className="w-full px-2 py-1 text-xs font-mono-num bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                    Height (px)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={3000}
                    value={targetHeight}
                    onChange={(e) =>
                      onChangeCustomDimensions(
                        targetWidth,
                        Math.max(50, Number(e.target.value) || 100),
                        minKB,
                        maxKB
                      )
                    }
                    className="w-full px-2 py-1 text-xs font-mono-num bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                    Min KB
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={minKB}
                    onChange={(e) =>
                      onChangeCustomDimensions(
                        targetWidth,
                        targetHeight,
                        Math.max(1, Number(e.target.value) || 5),
                        maxKB
                      )
                    }
                    className="w-full px-2 py-1 text-xs font-mono-num bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                    Max KB
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={5000}
                    value={maxKB}
                    onChange={(e) =>
                      onChangeCustomDimensions(
                        targetWidth,
                        targetHeight,
                        minKB,
                        Math.max(minKB + 1, Number(e.target.value) || 100)
                      )
                    }
                    className="w-full px-2 py-1 text-xs font-mono-num bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Dimensions</p>
                <p className="text-xs font-bold font-mono-num text-slate-900 dark:text-white mt-0.5">
                  {targetWidth}×{targetHeight}
                </p>
                <p className="text-[10px] text-slate-400">{slot.physicalDim}</p>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Allowed Size</p>
                <p className="text-xs font-bold font-mono-num text-slate-900 dark:text-white mt-0.5">
                  {minKB}–{maxKB} KB
                </p>
                <p className="text-[10px] text-slate-400">{slot.dpi} DPI</p>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Format</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">JPG</p>
                <p className="text-[10px] text-slate-400">Baseline</p>
              </div>
            </div>
          )}

          {/* Target KB Slider */}
          <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                <Gauge className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                Target File Size
              </span>
              <span className="font-mono-num font-bold text-teal-700 dark:text-teal-300">
                {targetKB} KB
              </span>
            </div>
            <input
              type="range"
              min={minKB}
              max={maxKB}
              step={1}
              value={Math.max(minKB, Math.min(maxKB, targetKB))}
              onChange={(e) => onChangeTargetKB(parseInt(e.target.value, 10))}
              className="w-full h-1.5 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono-num text-slate-400 mt-1">
              <span>Min {minKB} KB</span>
              <span>Max {maxKB} KB</span>
            </div>
          </div>

          {/* Compressed Preview Box */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-950/60 p-3 flex flex-col items-center justify-center min-h-[170px] relative">
            {result ? (
              <>
                <img
                  src={result.previewUrl}
                  alt="Compressed output preview"
                  className="max-h-[180px] max-w-full object-contain rounded-xs shadow-sm border border-slate-300 dark:border-slate-700 bg-white"
                />
                <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 font-mono-num">
                  <span>{result.widthPx}×{result.heightPx}px</span>
                  <span>·</span>
                  <span>Q{result.qualityUsed}%</span>
                  <span>·</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {result.sizeKB.toFixed(1)} KB
                  </span>
                </div>
                {isProcessing && (
                  <span className="absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    Updating…
                  </span>
                )}
              </>
            ) : (
              <div className="text-center py-6">
                <FileCheck2 className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-1.5" />
                <p className="text-xs text-slate-400">
                  Upload or load a demo image to preview compressed JPG output
                </p>
              </div>
            )}
          </div>

          {/* Compliance Checklist */}
          {result && (
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">
                  File size within {minKB}–{maxKB} KB
                </span>
                {sizeOk ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Pass ({result.sizeKB.toFixed(1)} KB)
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> {result.sizeKB.toFixed(1)} KB
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">Exact pixel dimensions</span>
                {dimsOk ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {result.widthPx}×{result.heightPx}
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400 font-semibold">
                    Scaled {result.widthPx}×{result.heightPx}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-slate-600 dark:text-slate-300">
                  JPG + {slot.dpi} DPI metadata
                </span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                </span>
              </div>

              {result.paddedToMin && (
                <p className="text-[11px] text-slate-500 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 rounded-lg px-2.5 py-1.5 border border-slate-200/70 dark:border-slate-700">
                  Clean white image was below {minKB} KB at 100% quality — safely padded JFIF metadata to satisfy portal minimum without altering pixels.
                </p>
              )}
              {result.scaledToFitMax && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 rounded-lg px-2.5 py-1.5 border border-amber-200 dark:border-amber-800">
                  Slightly downscaled dimensions so file stays strictly under {maxKB} KB.
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <ClickSpark sparkColor="#10b981" sparkRadius={24}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={!result}
                onClick={onDownload}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-500 disabled:opacity-40 disabled:pointer-events-none shadow-xs transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download JPG
              </button>
              <button
                type="button"
                disabled={!result}
                onClick={onSaveToKit}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                  isSavedInKit
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700 dark:hover:bg-emerald-900/60'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700'
                }`}
              >
                <FolderPlus className="w-4 h-4" />
                {isSavedInKit ? 'Update in Kit' : 'Save to Exam Kit'}
              </button>
            </div>
          </ClickSpark>

          {/* Guided Next-Slot Nudge */}
          {isSavedInKit && nextPendingSlot && onGoToNextSlot && (
            <button
              type="button"
              onClick={() => onGoToNextSlot(nextPendingSlot.id)}
              className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100/90 dark:bg-teal-950/70 dark:hover:bg-teal-900/80 border border-teal-200 dark:border-teal-800 text-left transition cursor-pointer group"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  Saved to {examName} Kit
                </p>
                <p className="text-xs font-bold text-teal-950 dark:text-white">
                  Next: Prepare {nextPendingSlot.shortLabel} →
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-teal-700 dark:text-teal-300 group-hover:translate-x-0.5 transition shrink-0" />
            </button>
          )}

          {isSavedInKit && !nextPendingSlot && allSlotsSaved && onDownloadKitZip && (
            <button
              type="button"
              onClick={onDownloadKitZip}
              className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-left transition cursor-pointer group"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-300 dark:text-teal-100">
                  All Documents Ready
                </p>
                <p className="text-xs font-bold">Download Complete {examName} Kit (.zip)</p>
              </div>
              <Archive className="w-4 h-4 text-teal-400 dark:text-white shrink-0" />
            </button>
          )}

          <PrivacyStamp compact />
        </div>
      </SpotlightCard>

      {/* Official Rules Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-2 mb-2.5">
          <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            {examName} · {slot.shortLabel} Guidelines
          </h3>
        </div>
        <ul className="space-y-2">
          {slot.rules.map((rule, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
            >
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400">
          Always verify against your current session's official NTA / NBEMS / AIIMS Information Bulletin before final submission.
        </p>
      </div>
    </div>
  );
};
