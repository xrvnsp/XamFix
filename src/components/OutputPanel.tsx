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
import { CountUp } from './reactbits/CountUp';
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
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#f0f0f0] dark:border-white/10 flex items-center justify-between bg-[#fafafc] dark:bg-[#252527]">
          <span className="text-[12px] font-semibold text-[#0066cc] dark:text-[#2997ff] tracking-tight">
            2. Output &amp; Compliance
          </span>
          {result && (
            <span
              className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-0.5 rounded-full ${
                sizeOk
                  ? 'bg-[#0066cc] text-white'
                  : 'bg-[#f5f5f7] dark:bg-[#2a2a2c] text-[#ff9f0a] border border-[#ff9f0a]/40'
              }`}
            >
              {sizeOk ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              <span className="font-mono-num">
                <CountUp to={result.sizeKB} decimals={1} duration={300} /> KB
              </span>
            </span>
          )}
        </div>

        <div className="p-5 space-y-4">
          {isCustomMode ? (
            <div className="p-3.5 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10 space-y-3">
              <p className="text-[12px] font-semibold text-[#1d1d1f] dark:text-white">
                Custom Spec Rules
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#7a7a7a] dark:text-[#cccccc] mb-1">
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
                    className="w-full px-2.5 py-1.5 text-[13px] font-mono-num bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 rounded-lg text-[#1d1d1f] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#7a7a7a] dark:text-[#cccccc] mb-1">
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
                    className="w-full px-2.5 py-1.5 text-[13px] font-mono-num bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 rounded-lg text-[#1d1d1f] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#7a7a7a] dark:text-[#cccccc] mb-1">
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
                    className="w-full px-2.5 py-1.5 text-[13px] font-mono-num bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 rounded-lg text-[#1d1d1f] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#7a7a7a] dark:text-[#cccccc] mb-1">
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
                    className="w-full px-2.5 py-1.5 text-[13px] font-mono-num bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 rounded-lg text-[#1d1d1f] dark:text-white"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
                <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">Dimensions</p>
                <p className="text-[13px] font-semibold font-mono-num text-[#1d1d1f] dark:text-white mt-0.5">
                  {targetWidth}×{targetHeight}
                </p>
                <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">{slot.physicalDim}</p>
              </div>
              <div className="p-2.5 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
                <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">Allowed Size</p>
                <p className="text-[13px] font-semibold font-mono-num text-[#1d1d1f] dark:text-white mt-0.5">
                  {minKB}–{maxKB} KB
                </p>
                <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">{slot.dpi} DPI</p>
              </div>
              <div className="p-2.5 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
                <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">Format</p>
                <p className="text-[13px] font-semibold text-[#1d1d1f] dark:text-white mt-0.5">JPG</p>
                <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">Baseline</p>
              </div>
            </div>
          )}

          {/* Target KB Slider */}
          <div className="p-3.5 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
            <div className="flex items-center justify-between text-[12px] mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1d1d1f] dark:text-white">
                <Gauge className="w-3.5 h-3.5 text-[#0066cc] dark:text-[#2997ff]" />
                Target File Size
              </span>
              <span className="font-mono-num font-semibold text-[#0066cc] dark:text-[#2997ff]">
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
            <div className="flex justify-between text-[11px] font-mono-num text-[#7a7a7a] dark:text-[#cccccc] mt-1">
              <span>Min {minKB} KB</span>
              <span>Max {maxKB} KB</span>
            </div>
          </div>

          {/* Compressed Output Render Container (single Apple product-shadow strictly on preview image) */}
          <div className="rounded-[11px] border border-[#e0e0e0] dark:border-white/10 bg-[#f5f5f7] dark:bg-[#252527] p-5 flex flex-col items-center justify-center min-h-[190px] relative">
            {result ? (
              <>
                <img
                  src={result.previewUrl}
                  alt="Compressed output preview"
                  className="max-h-[180px] max-w-full object-contain rounded-[8px] apple-product-shadow bg-white"
                />
                <div className="mt-3.5 flex items-center gap-2 text-[12px] text-[#333333] dark:text-[#cccccc] font-mono-num">
                  <span>{result.widthPx}×{result.heightPx}px</span>
                  <span>·</span>
                  <span>Q{result.qualityUsed}%</span>
                  <span>·</span>
                  <span className="font-semibold text-[#1d1d1f] dark:text-white">
                    {result.sizeKB.toFixed(1)} KB
                  </span>
                </div>
                {isProcessing && (
                  <span className="absolute top-2.5 right-2.5 text-[11px] px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-[#2a2a2c] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/15">
                    Updating…
                  </span>
                )}
              </>
            ) : (
              <div className="text-center py-6">
                <FileCheck2 className="w-7 h-7 text-[#7a7a7a] dark:text-[#cccccc]/50 mx-auto mb-2" />
                <p className="text-[13px] text-[#7a7a7a] dark:text-[#cccccc]">
                  Upload or load a demo image to preview compressed JPG output
                </p>
              </div>
            )}
          </div>

          {/* Compliance Checklist */}
          {result && (
            <div className="space-y-2 text-[13px]">
              <div className="flex items-center justify-between py-1.5 border-b border-[#f0f0f0] dark:border-white/10">
                <span className="text-[#333333] dark:text-[#cccccc]">
                  File size within {minKB}–{maxKB} KB
                </span>
                {sizeOk ? (
                  <span className="text-[#0066cc] dark:text-[#2997ff] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Pass ({result.sizeKB.toFixed(1)} KB)
                  </span>
                ) : (
                  <span className="text-[#ff9f0a] font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> {result.sizeKB.toFixed(1)} KB
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-[#f0f0f0] dark:border-white/10">
                <span className="text-[#333333] dark:text-[#cccccc]">Exact pixel dimensions</span>
                {dimsOk ? (
                  <span className="text-[#0066cc] dark:text-[#2997ff] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {result.widthPx}×{result.heightPx}
                  </span>
                ) : (
                  <span className="text-[#ff9f0a] font-semibold">
                    Scaled {result.widthPx}×{result.heightPx}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#333333] dark:text-[#cccccc]">
                  JPG + {slot.dpi} DPI metadata
                </span>
                <span className="text-[#0066cc] dark:text-[#2997ff] font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                </span>
              </div>

              {result.paddedToMin && (
                <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] bg-[#f5f5f7] dark:bg-[#252527] rounded-[11px] px-3 py-2 border border-[#e0e0e0] dark:border-white/10">
                  Clean image was under {minKB} KB at Q100 — safely padded JFIF metadata to meet portal minimum without altering pixels.
                </p>
              )}
              {result.scaledToFitMax && (
                <p className="text-[12px] text-[#ff9f0a] bg-[#ff9f0a]/10 rounded-[11px] px-3 py-2 border border-[#ff9f0a]/30">
                  Slightly downscaled dimensions so file stays strictly under {maxKB} KB.
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={!result}
              onClick={onDownload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-[14px] font-normal bg-[#0066cc] hover:bg-[#0071e3] text-white disabled:opacity-40 disabled:pointer-events-none active:scale-95 transition-transform cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download JPG
            </button>
            <button
              type="button"
              disabled={!result}
              onClick={onSaveToKit}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-[14px] font-normal border active:scale-95 transition-transform cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                isSavedInKit
                  ? 'bg-white dark:bg-[#2a2a2c] text-[#0066cc] dark:text-[#2997ff] border-2 border-[#0071e3]'
                  : 'bg-white dark:bg-transparent text-[#0066cc] dark:text-[#2997ff] border-[#0066cc] dark:border-[#2997ff]'
              }`}
            >
              <FolderPlus className="w-4 h-4" />
              {isSavedInKit ? 'Update in Kit' : 'Save to Exam Kit'}
            </button>
          </div>

          {/* Guided Next-Slot Nudge */}
          {isSavedInKit && nextPendingSlot && onGoToNextSlot && (
            <button
              type="button"
              onClick={() => onGoToNextSlot(nextPendingSlot.id)}
              className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-[11px] bg-[#f5f5f7] hover:bg-[#ebebef] dark:bg-[#252527] dark:hover:bg-[#2a2a2c] border border-[#0071e3] text-left active:scale-[0.98] transition-all cursor-pointer group"
            >
              <div>
                <p className="text-[11px] font-semibold text-[#0066cc] dark:text-[#2997ff]">
                  Saved to {examName} Kit
                </p>
                <p className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white">
                  Next: Prepare {nextPendingSlot.shortLabel} →
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff] group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          )}

          {isSavedInKit && !nextPendingSlot && allSlotsSaved && onDownloadKitZip && (
            <button
              type="button"
              onClick={onDownloadKitZip}
              className="w-full flex items-center justify-between gap-2 px-5 py-3 rounded-full bg-[#0066cc] hover:bg-[#0071e3] text-white text-left active:scale-95 transition-transform cursor-pointer"
            >
              <div>
                <p className="text-[11px] text-white/80">All Documents Ready</p>
                <p className="text-[14px] font-semibold">Download Complete {examName} Kit (.zip)</p>
              </div>
              <Archive className="w-4 h-4 text-white shrink-0" />
            </button>
          )}

          <PrivacyStamp compact />
        </div>
      </div>

      {/* Official Rules Card */}
      <div className="bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff] shrink-0" />
          <h3 className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.224px]">
            {examName} · {slot.shortLabel} Guidelines
          </h3>
        </div>
        <ul className="space-y-2.5">
          {slot.rules.map((rule, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[13px] text-[#333333] dark:text-[#cccccc] leading-[1.43]"
            >
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0066cc] dark:bg-[#2997ff] shrink-0" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 pt-3 border-t border-[#f0f0f0] dark:border-white/10 text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">
          Verify against your current session&apos;s official NTA / NBEMS / AIIMS / State bulletin before submission.
        </p>
      </div>
    </div>
  );
};
