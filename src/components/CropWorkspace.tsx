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
import { SpotlightCard } from './reactbits/SpotlightCard';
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
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cropBoxRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [stageWidth, setStageWidth] = useState<number>(420);

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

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
  useEffect(() => {
    zoomRef.current = settings.zoom;
  }, [settings.zoom]);

  useEffect(() => {
    const el = cropBoxRef.current;
    if (!el || !sourceImg) return;
    const handleWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      const nextZoom = Math.max(0.35, Math.min(4.0, Number((zoomRef.current + delta).toFixed(2))));
      onChangeSettings({ zoom: nextZoom });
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
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: settings.panX,
      origPanY: settings.panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !sourceImg) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    onChangeSettings({
      panX: Number((dragStateRef.current.origPanX + dx / frameW).toFixed(4)),
      panY: Number((dragStateRef.current.origPanY + dy / frameH).toFixed(4)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.active) {
      dragStateRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
    }
  };

  const slateOverlayPct = slot.supportsNameDate && settings.nameDateEnabled ? SLATE_RATIO * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Interactive Crop Stage Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-3.5 sm:px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-900/90">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 px-2 py-0.5 rounded-md">
              1. Crop &amp; Frame
            </span>
            {sourceImg && (
              <span
                className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px] sm:max-w-[210px]"
                title={sourceFilename}
              >
                {sourceFilename} ({sourceImg.naturalWidth}×{sourceImg.naturalHeight})
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-2xs transition cursor-pointer whitespace-nowrap"
                title="Automatically crop and center the signature/thumb ink"
              >
                <Crop className="w-3.5 h-3.5" />
                Auto-Trim Ink
              </button>
            )}
            {sourceImg && (
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  showGuide
                    ? 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition cursor-pointer whitespace-nowrap"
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
          className={`relative p-4 sm:p-5 flex flex-col items-center justify-center min-h-[300px] sm:min-h-[360px] checkerboard-bg transition ${
            isDraggingOver ? 'ring-2 ring-inset ring-teal-500 bg-teal-50/40 dark:bg-teal-950/40' : ''
          }`}
        >
          {!sourceImg ? (
            <div className="max-w-sm w-full text-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-300 flex items-center justify-center mx-auto mb-3 border border-teal-100 dark:border-teal-800">
                <ImagePlus className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Drop your {slot.shortLabel.toLowerCase()} here
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Supports JPG, PNG, WebP — or press{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px] font-mono">
                  Ctrl+V
                </kbd>{' '}
                to paste from clipboard.
              </p>

              <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-xs transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Choose Image
                </button>
                <button
                  type="button"
                  onClick={onLoadDemoSample}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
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
                onPointerUp={handlePointerUp}
                style={{ width: frameW, height: frameH }}
                className="relative select-none touch-none cursor-grab active:cursor-grabbing rounded-sm shadow-lg ring-2 ring-teal-500 overflow-hidden bg-white"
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
                          stroke="rgba(13, 148, 136, 0.72)"
                          strokeWidth="1.2"
                          strokeDasharray="3 2.5"
                        />
                        <path
                          d="M 12 130 C 14 96, 30 88, 50 88 C 70 88, 86 96, 88 130"
                          fill="none"
                          stroke="rgba(13, 148, 136, 0.55)"
                          strokeWidth="1.1"
                          strokeDasharray="3 2.5"
                        />
                        <line
                          x1="20"
                          y1="47"
                          x2="80"
                          y2="47"
                          stroke="rgba(13, 148, 136, 0.4)"
                          strokeWidth="0.8"
                          strokeDasharray="2 2"
                        />
                      </svg>
                    ) : (
                      <div className="w-full h-full border border-teal-500/40 relative">
                        <div className="absolute inset-x-3 bottom-[22%] border-b border-dashed border-teal-500/60" />
                        <div className="absolute inset-x-0 top-1/2 border-t border-teal-500/20" />
                        <div className="absolute inset-y-0 left-1/2 border-l border-teal-500/20" />
                      </div>
                    )}
                  </div>
                )}

                <div className="pointer-events-none absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/75 text-[10px] font-mono-num text-white backdrop-blur-xs">
                  {targetWidth}×{targetHeight} px
                </div>
              </div>

              <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Drag image to pan · Pinch/scroll or use slider to zoom
              </p>
            </>
          )}
        </div>

        {/* Transform Bar */}
        {sourceImg && (
          <div className="px-3.5 sm:px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-[190px] flex-1">
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({ zoom: Math.max(0.35, Number((settings.zoom - 0.1).toFixed(2))) })
                }
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={0.35}
                max={4.0}
                step={0.02}
                value={settings.zoom}
                onChange={(e) => onChangeSettings({ zoom: parseFloat(e.target.value) })}
                className="flex-1 h-1.5 cursor-pointer"
                aria-label="Zoom"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({ zoom: Math.min(4.0, Number((settings.zoom + 0.1).toFixed(2))) })
                }
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono-num text-slate-600 dark:text-slate-300 w-9 text-right">
                {Math.round(settings.zoom * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onChangeSettings({ rot90: (settings.rot90 + 3) % 4 })}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Rotate 90° Left"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSettings({ rot90: (settings.rot90 + 1) % 4 })}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Rotate 90° Right"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSettings({ flipH: !settings.flipH })}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    settings.flipH
                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/70 dark:text-teal-200'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                  title="Mirror Horizontal"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-500 dark:text-slate-400">Tilt</span>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={settings.tiltDeg}
                  onChange={(e) => onChangeSettings({ tiltDeg: parseFloat(e.target.value) })}
                  className="w-20 sm:w-16 h-1 cursor-pointer"
                  title="Fine straighten"
                />
                <span className="text-[10px] font-mono-num text-slate-600 dark:text-slate-300 w-7 text-right">
                  {settings.tiltDeg}°
                </span>
              </div>

              <button
                type="button"
                onClick={onResetTransform}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                title="Reset crop & framing"
              >
                <Maximize2 className="w-3 h-3" />
                Fit
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Medico Enhancements & Name/Date Slate */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SpotlightCard className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Wand2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 truncate">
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
                  className="shrink-0 text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {slot.kind === 'photo' && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                      <Eraser className="w-3.5 h-3.5 text-emerald-500" />
                      Remove Wall → Pure White
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSettings({
                          bgRemoveStrength: settings.bgRemoveStrength > 0 ? 0 : 60,
                        })
                      }
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition cursor-pointer ${
                        settings.bgRemoveStrength > 0
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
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
                  <p className="text-[10px] text-slate-400 dark:text-slate-400 mt-0.5">
                    On-device edge-aware cleaner turns cream/tinted walls pure #FFFFFF white.
                  </p>
                </div>
              )}

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {slot.kind === 'photo' ? 'Background Whiten' : 'Clean White Paper'}
                  </span>
                  <span className="font-mono-num text-slate-700 dark:text-slate-200">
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
                <p className="text-[10px] text-slate-400 dark:text-slate-400 mt-0.5">
                  {slot.kind === 'photo'
                    ? 'Gently brightens off-white studio shadows to pure white.'
                    : 'Removes grey phone-camera shadow & ruled lines while keeping ink crisp.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Brightness</span>
                    <span className="font-mono-num text-slate-700 dark:text-slate-200">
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
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Contrast</span>
                    <span className="font-mono-num text-slate-700 dark:text-slate-200">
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

              <div className="flex items-center gap-3 pt-1 flex-wrap">
                {slot.kind !== 'photo' && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.pureInkBW}
                      onChange={(e) => onChangeSettings({ pureInkBW: e.target.checked })}
                      className="rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                    />
                    Crisp Black Ink (B&amp;W)
                  </label>
                )}
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.whiteBorder}
                    onChange={(e) => onChangeSettings({ whiteBorder: e.target.checked })}
                    className="rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                  />
                  Clean White Border
                </label>
              </div>
            </div>
          </div>
        </SpotlightCard>

        {slot.supportsNameDate ? (
          <SpotlightCard className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    Name &amp; Date Slate
                  </h3>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.nameDateEnabled}
                    onChange={(e) => onChangeSettings({ nameDateEnabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600" />
                </label>
              </div>

              {slot.nameDateNote && (
                <p className="text-[11px] text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800 rounded-lg px-2.5 py-1.5">
                  {slot.nameDateNote}
                </p>
              )}

              <div className={`space-y-2 transition ${settings.nameDateEnabled ? '' : 'opacity-50 pointer-events-none'}`}>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Candidate Full Name
                  </label>
                  <input
                    type="text"
                    value={settings.candidateName}
                    onChange={(e) => onChangeSettings({ candidateName: e.target.value })}
                    placeholder="e.g. DR. SURYA PRAKASH"
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Date of Photograph (DOP)
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={settings.photoDate}
                      onChange={(e) => onChangeSettings({ photoDate: e.target.value })}
                      placeholder="DD/MM/YYYY"
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs font-mono-num bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        ) : (
          <SpotlightCard className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
            <div className="flex flex-col justify-between h-full">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Sliders className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    Signature / Thumb Tips
                  </h3>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-1.5">
                    <span className="text-teal-600 dark:text-teal-400 font-bold">•</span>
                    <span>Use <strong>Clean White Paper (45–70%)</strong> if your phone shot looks grey or yellowish.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-teal-600 dark:text-teal-400 font-bold">•</span>
                    <span>Zoom out below 100% if your signature touches the edges — we pad safely with pure white.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-teal-600 dark:text-teal-400 font-bold">•</span>
                    <span>Keep <strong>Crisp Black Ink</strong> off if the portal specifically asks for blue stamp-pad thumbprint.</span>
                  </li>
                </ul>
              </div>
            </div>
          </SpotlightCard>
        )}
      </div>
    </div>
  );
};
