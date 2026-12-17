import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  Eye,
  EyeOff,
  Sparkles,
  ImagePlus,
  Maximize2,
  Calendar,
  User,
  Wand2,
  Sliders,
  Crop,
  Eraser,
} from 'lucide-react';
import type { DocumentSlotSpec } from '../data/exams';
import { PrivacyStamp } from './PrivacyStamp';
import {
  autoTrimInkTransform,
  renderToCanvas,
  SLATE_RATIO,
  type EditSettings,
} from '../utils/imageProcessor';

interface CropWorkspaceProps {
  slot: DocumentSlotSpec;
  targetWidth: number;
  targetHeight: number;
  sourceImg: HTMLImageElement | null;
  sourceFilename: string;
  settings: EditSettings;
  onChangeSettings: (patch: Partial<EditSettings>) => void;
  onResetTransform: () => void;
  onUploadFile: (file: File) => void;
  onLoadDemoSample: () => void;
  processedPreviewUrl?: string | null;
  processedSizeKB?: number | null;
  isProcessing?: boolean;
  onRunAiCutout?: () => void;
  onUndoAiCutout?: () => void;
  hasAiCutout?: boolean;
  aiCutoutBusy?: boolean;
  aiCutoutError?: string | null;
}

export const CropWorkspace: React.FC<CropWorkspaceProps> = ({
  slot,
  targetWidth,
  targetHeight,
  sourceImg,
  sourceFilename,
  settings,
  onChangeSettings,
  onResetTransform,
  onUploadFile,
  onLoadDemoSample,
  processedPreviewUrl = null,
  processedSizeKB = null,
  isProcessing = false,
  onRunAiCutout,
  onUndoAiCutout,
  hasAiCutout = false,
  aiCutoutBusy = false,
  aiCutoutError = null,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cropBoxRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [stageWidth, setStageWidth] = useState<number>(420);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startMidX: number;
    startMidY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    startDist: 1,
    startZoom: 1,
    startMidX: 0,
    startMidY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateWidth = () => {
      setStageWidth(el.clientWidth);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const aspect = Math.max(0.2, Math.min(5, targetWidth / Math.max(1, targetHeight)));
  const maxBoxW = Math.min(420, Math.max(200, stageWidth - 32));
  const maxBoxH = stageWidth < 400 ? 290 : 340;
  let frameW = maxBoxW;
  let frameH = frameW / aspect;
  if (frameH > maxBoxH) {
    frameH = maxBoxH;
    frameW = frameH * aspect;
  }
  frameW = Math.round(frameW);
  frameH = Math.round(frameH);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !sourceImg) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const renderW = Math.round(frameW * dpr);
    const renderH = Math.round(frameH * dpr);

    const offscreen = renderToCanvas(
      sourceImg,
      renderW,
      renderH,
      settings,
      slot.supportsNameDate && settings.nameDateEnabled
    );

    canvas.width = renderW;
    canvas.height = renderH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, renderW, renderH);
      ctx.drawImage(offscreen, 0, 0);
    }
  }, [sourceImg, settings, frameW, frameH, slot.supportsNameDate]);

  const zoomRef = useRef(settings.zoom);
  const panRef = useRef({ x: settings.panX, y: settings.panY });
  useEffect(() => {
    zoomRef.current = settings.zoom;
  }, [settings.zoom]);
  useEffect(() => {
    panRef.current = { x: settings.panX, y: settings.panY };
  }, [settings.panX, settings.panY]);

  useEffect(() => {
    const el = cropBoxRef.current;
    if (!el || !sourceImg) return;
    const handleWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      // Supports both trackpad pinch gestures (ctrlKey === true) and mouse scroll wheel
      const nextZoom = e.ctrlKey
        ? zoomRef.current * Math.exp(-e.deltaY * 0.008)
        : zoomRef.current + (e.deltaY < 0 ? 0.08 : -0.08);
      const clamped = Math.max(0.35, Math.min(4.0, Number(nextZoom.toFixed(2))));
      zoomRef.current = clamped;
      onChangeSettings({ zoom: clamped });
    };
    el.addEventListener('wheel', handleWheelNative, { passive: false });
    return () => el.removeEventListener('wheel', handleWheelNative);
  }, [sourceImg, onChangeSettings]);

  const handleFilePick = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;
    onUploadFile(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceImg) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unsupported
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      pinchRef.current.active = false;
      dragStateRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
    } else if (pointersRef.current.size === 2) {
      dragStateRef.current.active = false;
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      pinchRef.current = {
        active: true,
        startDist: Math.max(12, dist),
        startZoom: zoomRef.current,
        startMidX: (p1.x + p2.x) / 2,
        startMidY: (p1.y + p2.y) / 2,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceImg || !pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2 && pinchRef.current.active) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const scale = dist / pinchRef.current.startDist;
      const nextZoom = Math.max(
        0.35,
        Math.min(4.0, Number((pinchRef.current.startZoom * scale).toFixed(2)))
      );
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const nextPanX = Number(
        (pinchRef.current.origPanX + (midX - pinchRef.current.startMidX) / frameW).toFixed(4)
      );
      const nextPanY = Number(
        (pinchRef.current.origPanY + (midY - pinchRef.current.startMidY) / frameH).toFixed(4)
      );
      zoomRef.current = nextZoom;
      panRef.current = { x: nextPanX, y: nextPanY };
      onChangeSettings({ zoom: nextZoom, panX: nextPanX, panY: nextPanY });
      return;
    }

    if (pointersRef.current.size === 1 && dragStateRef.current.active) {
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      const nextPanX = Number((dragStateRef.current.origPanX + dx / frameW).toFixed(4));
      const nextPanY = Number((dragStateRef.current.origPanY + dy / frameH).toFixed(4));
      panRef.current = { x: nextPanX, y: nextPanY };
      onChangeSettings({ panX: nextPanX, panY: nextPanY });
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if pointer already released
    }

    if (pointersRef.current.size === 1) {
      pinchRef.current.active = false;
      const [remaining] = Array.from(pointersRef.current.values());
      dragStateRef.current = {
        active: true,
        startX: remaining.x,
        startY: remaining.y,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
    } else if (pointersRef.current.size === 0) {
      pinchRef.current.active = false;
      dragStateRef.current.active = false;
    }
  };

  const slateOverlayPct = slot.supportsNameDate && settings.nameDateEnabled ? SLATE_RATIO * 100 : 0;

  return (
    <div className="space-y-5">
      {/* Interactive Crop Stage Card */}
      <div className="bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#f0f0f0] dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5 bg-[var(--xf-subtle)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="shrink-0 text-[12px] font-semibold text-[var(--xf-accent)] tracking-tight">
              1. Crop &amp; Frame
            </span>
            {sourceImg && (
              <span
                className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] truncate max-w-[160px] sm:max-w-[230px]"
                title={sourceFilename}
              >
                {sourceFilename} · {sourceImg.naturalWidth}×{sourceImg.naturalHeight}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {sourceImg && slot.kind !== 'photo' && (
              <button
                type="button"
                onClick={() => {
                  const trim = autoTrimInkTransform(
                    sourceImg,
                    targetWidth,
                    targetHeight,
                    settings.rot90,
                    settings.flipH
                  );
                  onChangeSettings({
                    ...trim,
                    tiltDeg: 0,
                    paperClean: Math.max(settings.paperClean, 45),
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-normal bg-[var(--xf-primary)] hover:bg-[var(--xf-primary-hover)] text-[var(--xf-on-primary)] active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
                title="Automatically crop and center signature or thumb ink"
              >
                <Crop className="w-3.5 h-3.5" />
                Auto-Trim Ink
              </button>
            )}
            {sourceImg && (
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-normal border active:scale-95 transition-transform cursor-pointer ${
                  showGuide
                    ? 'bg-[var(--xf-card)] text-[var(--xf-accent)] border-[var(--xf-focus)]'
                    : 'bg-[var(--xf-subtle)] text-[#333333] dark:text-[#cccccc] border-[#e0e0e0] dark:border-white/15'
                }`}
                title="Toggle official framing guide"
              >
                {showGuide ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                Guide
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-normal bg-[var(--xf-primary)] hover:bg-[var(--xf-primary-hover)] text-[var(--xf-on-primary)] active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {sourceImg ? 'Replace' : 'Upload'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFilePick(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Stage Body */}
        <div
          ref={stageRef}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingOver(false);
            handleFilePick(e.dataTransfer.files);
          }}
          className={`relative p-5 sm:p-7 flex flex-col items-center justify-center min-h-[320px] sm:min-h-[380px] checkerboard-bg transition ${
            isDraggingOver ? 'ring-2 ring-inset ring-[var(--xf-focus)] bg-[var(--xf-primary)]/5' : ''
          }`}
        >
          {!sourceImg ? (
            <div className="max-w-sm w-full text-center bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-6">
              <div className="w-12 h-12 rounded-full bg-[var(--xf-chip)] text-[var(--xf-accent)] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center mx-auto mb-4">
                <ImagePlus className="w-5 h-5" />
              </div>
              <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
                Add your {slot.shortLabel.toLowerCase()}
              </h3>
              <p className="text-[14px] text-[#7a7a7a] dark:text-[#cccccc] mt-1.5 leading-[1.43]">
                Drag and drop JPG, PNG, or WebP, or press{' '}
                <kbd className="px-1.5 py-0.5 bg-[var(--xf-chip)] border border-[#e0e0e0] dark:border-white/15 rounded text-[11px] font-mono-num">
                  Ctrl+V
                </kbd>{' '}
                to paste.
              </p>

              <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-[14px] font-normal bg-[var(--xf-primary)] hover:bg-[var(--xf-primary-hover)] text-[var(--xf-on-primary)] active:scale-95 transition-transform cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Choose Image
                </button>
                <button
                  type="button"
                  onClick={onLoadDemoSample}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-[14px] font-normal bg-transparent text-[var(--xf-accent)] border border-[var(--xf-accent)] active:scale-95 transition-transform cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Try Demo {slot.shortLabel}
                </button>
              </div>

              <PrivacyStamp />
            </div>
          ) : (
            <>
              <div
                ref={cropBoxRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onLostPointerCapture={handlePointerEnd}
                style={{ width: frameW, height: frameH }}
                className="relative select-none touch-none cursor-grab active:cursor-grabbing apple-product-shadow ring-2 ring-[var(--xf-focus)] overflow-hidden bg-white"
              >
                <canvas
                  ref={previewCanvasRef}
                  style={{ width: frameW, height: frameH }}
                  className="block"
                />

                {showGuide && (
                  <div className="pointer-events-none absolute inset-0">
                    {slot.kind === 'photo' ? (
                      <svg
                        viewBox="0 0 100 130"
                        preserveAspectRatio="none"
                        className="w-full h-full"
                        style={{
                          height: `${100 - slateOverlayPct}%`,
                        }}
                      >
                        <ellipse
                          cx="50"
                          cy="50"
                          rx="27"
                          ry="34"
                          fill="none"
                          stroke="rgba(0, 113, 227, 0.72)"
                          strokeWidth="1.2"
                          strokeDasharray="3 2.5"
                        />
                        <path
                          d="M 12 130 C 14 96, 30 88, 50 88 C 70 88, 86 96, 88 130"
                          fill="none"
                          stroke="rgba(0, 113, 227, 0.55)"
                          strokeWidth="1.1"
                          strokeDasharray="3 2.5"
                        />
                        <line
                          x1="20"
                          y1="47"
                          x2="80"
                          y2="47"
                          stroke="rgba(0, 113, 227, 0.4)"
                          strokeWidth="0.8"
                          strokeDasharray="2 2"
                        />
                      </svg>
                    ) : (
                      <div className="w-full h-full border border-[#0071e3]/40 relative">
                        <div className="absolute inset-x-3 bottom-[22%] border-b border-dashed border-[#0071e3]/60" />
                        <div className="absolute inset-x-0 top-1/2 border-t border-[#0071e3]/20" />
                        <div className="absolute inset-y-0 left-1/2 border-l border-[#0071e3]/20" />
                      </div>
                    )}
                  </div>
                )}

                <div className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#d2d2d7]/70 dark:bg-black/65 backdrop-blur-md text-[11px] font-mono-num text-[#1d1d1f] dark:text-white">
                  {targetWidth}×{targetHeight} px
                </div>
              </div>

              <p className="mt-4 text-[12px] text-[#7a7a7a] dark:text-[#cccccc] text-center">
                Drag to pan · Pinch with two fingers, scroll, or use the slider to zoom
              </p>
            </>
          )}
        </div>

        {/* Transform Bar */}
        {sourceImg && (
          <div className="px-4 sm:px-5 py-3.5 bg-[var(--xf-card)] border-t border-[#f0f0f0] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-[200px] flex-1">
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({ zoom: Math.max(0.35, Number((settings.zoom - 0.1).toFixed(2))) })
                }
                className="w-9 h-9 rounded-full bg-[var(--xf-chip)] hover:opacity-80 text-[#1d1d1f] dark:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
                title="Zoom Out"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0.35}
                max={4.0}
                step={0.02}
                value={settings.zoom}
                onChange={(e) => onChangeSettings({ zoom: parseFloat(e.target.value) })}
                className="flex-1 h-2 cursor-pointer"
                aria-label="Zoom"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({ zoom: Math.min(4.0, Number((settings.zoom + 0.1).toFixed(2))) })
                }
                className="w-9 h-9 rounded-full bg-[var(--xf-chip)] hover:opacity-80 text-[#1d1d1f] dark:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
                title="Zoom In"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-[12px] font-mono-num text-[#333333] dark:text-[#cccccc] w-10 text-right">
                {Math.round(settings.zoom * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeSettings({ rot90: (settings.rot90 + 3) % 4 })}
                  className="w-9 h-9 rounded-lg bg-[var(--xf-chip)] hover:opacity-80 text-[#1d1d1f] dark:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                  title="Rotate 90° Left"
                  aria-label="Rotate 90 degrees left"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSettings({ rot90: (settings.rot90 + 1) % 4 })}
                  className="w-9 h-9 rounded-lg bg-[var(--xf-chip)] hover:opacity-80 text-[#1d1d1f] dark:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                  title="Rotate 90° Right"
                  aria-label="Rotate 90 degrees right"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSettings({ flipH: !settings.flipH })}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
                    settings.flipH
                      ? 'bg-[var(--xf-primary)] text-[var(--xf-on-primary)]'
                      : 'bg-[var(--xf-chip)] hover:opacity-80 text-[#1d1d1f] dark:text-white'
                  }`}
                  title="Mirror Horizontal"
                  aria-label="Mirror horizontal"
                >
                  <FlipHorizontal2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/10">
                <span className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">Tilt</span>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={settings.tiltDeg}
                  onChange={(e) => onChangeSettings({ tiltDeg: parseFloat(e.target.value) })}
                  className="w-20 sm:w-16 h-1.5 cursor-pointer"
                  title="Fine straighten"
                />
                <span className="text-[12px] font-mono-num text-[#1d1d1f] dark:text-white w-8 text-right">
                  {settings.tiltDeg}°
                </span>
              </div>

              <button
                type="button"
                onClick={onResetTransform}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--xf-subtle)] hover:opacity-85 border border-[#e0e0e0] dark:border-white/15 text-[13px] font-normal text-[#1d1d1f] dark:text-white active:scale-95 transition-transform cursor-pointer"
                title="Reset crop and framing"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Fit
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Studio Touch-Up & Name/Date Slate Utility Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Wand2 className="w-4 h-4 text-[var(--xf-accent)] shrink-0" />
                <h3 className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.224px] truncate">
                  {slot.kind === 'photo' ? 'Studio Touch-Up' : 'Paper Whitener & Ink'}
                </h3>
              </div>
              {(settings.paperClean > 0 ||
                settings.bgRemoveStrength > 0 ||
                settings.brightness !== 0 ||
                settings.contrast !== 0 ||
                settings.pureInkBW) && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      brightness: 0,
                      contrast: 0,
                      paperClean: 0,
                      bgRemoveStrength: 0,
                      pureInkBW: false,
                    })
                  }
                  className="shrink-0 text-[13px] font-normal text-[var(--xf-accent)] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="space-y-3.5">
              {/* Mobile/Tablet/Compact-Laptop Live Result Strip so output is visible right next to sliders */}
              {processedPreviewUrl && (
                <div className="xl:hidden flex flex-col sm:flex-row items-center gap-3.5 p-3 rounded-[14px] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/10">
                  <div className="w-36 h-44 sm:w-40 sm:h-48 rounded-xl bg-white border border-black/10 shadow-sm overflow-hidden shrink-0 flex items-center justify-center p-1">
                    <img
                      src={processedPreviewUrl}
                      alt="Live processed preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <span className="text-[13px] font-semibold text-[#1d1d1f] dark:text-white">
                        Live Output Preview
                      </span>
                      {processedSizeKB !== null && (
                        <span className="text-[11px] font-mono-num px-2.5 py-0.5 rounded-full bg-[var(--xf-primary-soft)] text-[var(--xf-primary)] dark:text-[var(--xf-accent)]">
                          {isProcessing ? 'Updating…' : `${processedSizeKB.toFixed(1)} KB`}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] mt-1">
                      Updates live as you drag sliders below, no scrolling needed.
                    </p>
                  </div>
                </div>
              )}

              {slot.kind === 'photo' && (
                <div className="p-3.5 rounded-[11px] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1d1d1f] dark:text-white">
                      <Eraser className="w-3.5 h-3.5 text-[var(--xf-accent)]" />
                      Remove Wall → Pure White
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSettings({
                          bgRemoveStrength: settings.bgRemoveStrength > 0 ? 0 : 60,
                        })
                      }
                      className={`text-[12px] font-normal px-3 py-1 rounded-full active:scale-95 transition-transform cursor-pointer ${
                        settings.bgRemoveStrength > 0
                          ? 'bg-[var(--xf-primary)] text-[var(--xf-on-primary)]'
                          : 'bg-[var(--xf-card)] text-[var(--xf-accent)] border border-[#e0e0e0] dark:border-white/15'
                      }`}
                    >
                      {settings.bgRemoveStrength > 0 ? `On (${settings.bgRemoveStrength}%)` : 'Auto Clean'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.bgRemoveStrength}
                    onChange={(e) =>
                      onChangeSettings({ bgRemoveStrength: parseInt(e.target.value, 10) })
                    }
                    className="w-full h-1.5 cursor-pointer"
                    aria-label="Remove wall background strength"
                  />
                  <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">
                    Instant 0 MB cleaner for plain walls. For messy/outdoor backgrounds, use AI Cutout:
                  </p>

                  {sourceImg && onRunAiCutout && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={aiCutoutBusy}
                        onClick={onRunAiCutout}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm hover:brightness-110 active:scale-95 disabled:opacity-60 transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {aiCutoutBusy
                          ? 'Running Offline AI…'
                          : hasAiCutout
                            ? 'Re-run AI Cutout'
                            : 'AI Cutout (Messy BG)'}
                      </button>

                      {hasAiCutout && onUndoAiCutout && (
                        <button
                          type="button"
                          onClick={onUndoAiCutout}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium bg-[var(--xf-card)] text-[#1d1d1f] dark:text-white border border-[#e0e0e0] dark:border-white/15 hover:opacity-85 active:scale-95 transition cursor-pointer"
                        >
                          Undo AI
                        </button>
                      )}
                    </div>
                  )}

                  {aiCutoutError && (
                    <p className="text-[11px] text-rose-500">{aiCutoutError}</p>
                  )}
                </div>
              )}

              <div>
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="text-[#333333] dark:text-[#cccccc]">
                    {slot.kind === 'photo' ? 'Background Whiten' : 'Clean White Paper'}
                  </span>
                  <span className="font-mono-num text-[#1d1d1f] dark:text-white">
                    {settings.paperClean}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.paperClean}
                  onChange={(e) => onChangeSettings({ paperClean: parseInt(e.target.value, 10) })}
                  className="w-full h-1.5 cursor-pointer"
                />
                <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] mt-1">
                  {slot.kind === 'photo'
                    ? 'Brightens off-white studio shadows to pure white.'
                    : 'Removes phone-camera paper shadow while keeping ink crisp.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <div className="flex justify-between text-[12px] mb-1.5">
                    <span className="text-[#333333] dark:text-[#cccccc]">Brightness</span>
                    <span className="font-mono-num text-[#1d1d1f] dark:text-white">
                      {settings.brightness}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={settings.brightness}
                    onChange={(e) => onChangeSettings({ brightness: parseInt(e.target.value, 10) })}
                    className="w-full h-1.5 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[12px] mb-1.5">
                    <span className="text-[#333333] dark:text-[#cccccc]">Contrast</span>
                    <span className="font-mono-num text-[#1d1d1f] dark:text-white">
                      {settings.contrast}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={60}
                    value={settings.contrast}
                    onChange={(e) => onChangeSettings({ contrast: parseInt(e.target.value, 10) })}
                    className="w-full h-1.5 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1 flex-wrap">
                {slot.kind !== 'photo' && (
                  <label className="inline-flex items-center gap-2 text-[13px] text-[#1d1d1f] dark:text-white cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.pureInkBW}
                      onChange={(e) => onChangeSettings({ pureInkBW: e.target.checked })}
                      className="rounded border-[#d2d2d7] dark:border-white/25 accent-[#0066cc]"
                    />
                    Crisp Black Ink (B&amp;W)
                  </label>
                )}
                <label className="inline-flex items-center gap-2 text-[13px] text-[#1d1d1f] dark:text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.whiteBorder}
                    onChange={(e) => onChangeSettings({ whiteBorder: e.target.checked })}
                    className="rounded border-[#d2d2d7] dark:border-white/25 accent-[#0066cc]"
                  />
                  Clean White Border
                </label>
              </div>
            </div>
          </div>
        </div>

        {slot.supportsNameDate ? (
          <div className="bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[var(--xf-accent)]" />
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.224px]">
                    Name &amp; Date Slate
                  </h3>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    aria-label="Enable Name and Date Slate"
                    checked={settings.nameDateEnabled}
                    onChange={(e) => onChangeSettings({ nameDateEnabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-6 bg-[#d2d2d7] dark:bg-[#424245] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--xf-focus)] rounded-full peer peer-checked:after:translate-x-4 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[var(--xf-primary)]" />
                </label>
              </div>

              {slot.nameDateNote && (
                <p className="text-[12px] text-[#333333] dark:text-[#cccccc] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/10 rounded-[11px] px-3 py-2">
                  {slot.nameDateNote}
                </p>
              )}

              <div className={`space-y-3 transition ${settings.nameDateEnabled ? '' : 'opacity-45 pointer-events-none'}`}>
                <div>
                  <label htmlFor="xf-candidate-name" className="block text-[12px] text-[#7a7a7a] dark:text-[#cccccc] mb-1">
                    Candidate Full Name
                  </label>
                  <input
                    id="xf-candidate-name"
                    type="text"
                    value={settings.candidateName}
                    onChange={(e) => onChangeSettings({ candidateName: e.target.value })}
                    placeholder="e.g. DR. SURYA PRAKASH"
                    className="w-full px-3.5 py-2 text-[14px] bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/15 rounded-lg text-[#1d1d1f] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)] uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="xf-photo-dop" className="block text-[12px] text-[#7a7a7a] dark:text-[#cccccc] mb-1">
                    Date of Photograph (DOP)
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#7a7a7a] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="xf-photo-dop"
                      type="text"
                      value={settings.photoDate}
                      onChange={(e) => onChangeSettings({ photoDate: e.target.value })}
                      placeholder="DD/MM/YYYY"
                      className="w-full pl-9 pr-3.5 py-2 text-[14px] font-mono-num bg-[var(--xf-subtle)] border border-[#e0e0e0] dark:border-white/15 rounded-lg text-[#1d1d1f] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-5">
            <div className="flex flex-col justify-between h-full">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sliders className="w-4 h-4 text-[var(--xf-accent)]" />
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.224px]">
                    Signature / Thumb Tips
                  </h3>
                </div>
                <ul className="space-y-2.5 text-[13px] text-[#333333] dark:text-[#cccccc] leading-[1.43]">
                  <li className="flex items-start gap-2">
                    <span className="text-[var(--xf-accent)] font-semibold">•</span>
                    <span>
                      Tap <strong className="font-semibold text-[#1d1d1f] dark:text-white">Auto-Trim Ink</strong> or pinch to center and scale signature strokes cleanly.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[var(--xf-accent)] font-semibold">•</span>
                    <span>
                      Use <strong className="font-semibold text-[#1d1d1f] dark:text-white">Clean White Paper (45–70%)</strong> if your phone photo looks dim or grey.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[var(--xf-accent)] font-semibold">•</span>
                    <span>
                      Keep <strong className="font-semibold text-[#1d1d1f] dark:text-white">Crisp Black Ink</strong> off when portals require blue stamp-pad thumbprints.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
