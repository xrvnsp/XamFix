import React, { useEffect, useRef, useState } from 'react';
import { Monitor, Pause, Play, RotateCcw, Smartphone, X } from 'lucide-react';
import { XamFixLogo } from './XamFixLogo';

interface TourModalProps {
  open: boolean;
  onClose: () => void;
}

type TourMode = 'landscape' | 'portrait';

type Shot = [
  start: number,
  end: number,
  titleA: string,
  titleB: string,
  subA: string,
  subB: string,
  picIndex: number,
  sx: number,
  sy: number,
  w: number,
  h: number,
  tx?: number,
  ty?: number,
];

const DURATION = 35;
const MINT = '#75efc9';

const LOGO_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#059669"/><stop offset="55%" stop-color="#0d9488"/><stop offset="100%" stop-color="#0e7490"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M10 19 V12 C10 10.9 10.9 10 12 10 H19 M45 10 H52 C53.1 10 54 10.9 54 12 V19 M54 45 V52 C54 53.1 53.1 54 52 54 H45 M19 54 H12 C10.9 54 10 53.1 10 52 V45" fill="none" stroke="#a7f3d0" stroke-width="3" stroke-linecap="round"/><path d="M19 19 V44 M19 19 H29 C34.2 19 37 22 37 26.2 C37 30.4 34.2 33.4 29 33.4 H19 M27 33.4 L45 46.5" fill="none" stroke="#ffffff" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M45 32.5 L28.5 46.5" fill="none" stroke="#99f6e4" stroke-width="4.6" stroke-linecap="round"/></svg>'
  );

const PICTURE_SRCS = [
  '/tour/pic0.png',
  '/tour/pic1.png',
  '/tour/pic2.png',
  '/tour/pic3.png',
  '/tour/pic4.png',
  LOGO_DATA_URI,
];

const SHOTS: Shot[] = [
  [0, 4.2, 'Skip 5', 'websites.', 'One clutter-free, ad-free studio', 'for every medical exam upload.', 3, 0, 0, 1024, 640],
  [4.2, 8.0, 'Built-in', 'exam presets.', 'Every exam needs strict specs —', 'tap Medical in one click.', 0, 100, 30, 824, 580, 325, 140],
  [8.0, 12.0, 'Most medical', 'exams ready.', 'NEET PG, INI-CET, MDS & more', 'auto-load exact px & KB limits.', 1, 100, 45, 824, 515, 335, 320],
  [12.0, 15.8, 'Step-by-step', 'guided flow.', 'Pick Passport Photograph,', 'then upload or paste your photo.', 3, 240, 80, 760, 540, 360, 320],
  [15.8, 19.8, 'Easy &', 'clutter-free.', 'Drag to center your face.', 'Use the slider to zoom.', 2, 230, 65, 500, 570, 475, 310],
  [19.8, 23.8, 'Exact', 'portal match.', 'Verify dimensions, DPI & KB', 'live before you download.', 2, 465, 70, 545, 560, 845, 400],
  [23.8, 27.8, 'Save JPG', 'or Exam Kit.', 'Download one file or save it', 'to your Exam Kit (.zip).', 2, 465, 70, 545, 560, 765, 565],
  [27.8, 31.4, 'Ready for', 'your form.', 'Zero ads, zero clutter —', '100% processed in your browser.', 4, 200, 45, 624, 550],
  [31.4, 35.0, 'Try XamFix', 'today.', 'Presets · Step-by-step · Ad-free', 'xamfix.pages.dev', 3, 0, 0, 1024, 640],
];

function ease(n: number): number {
  const clamped = Math.max(0, Math.min(1, n));
  return clamped * clamped * (3 - 2 * clamped);
}

function drawCursor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  sx: number,
  sy: number,
  factor: number,
  tx: number,
  ty: number,
  p: number
) {
  const progress = ease((p - 0.08) * 1.95);
  const dx = x + width * 0.76 * (1 - progress) + (tx - sx) * factor * progress;
  const dy = y + height * 0.65 * (1 - progress) + (ty - sy) * factor * progress;
  ctx.translate(dx, dy);

  const cGlow = ctx.createRadialGradient(14, 24, 2, 14, 24, 48);
  cGlow.addColorStop(0, 'rgba(117,239,201,0.48)');
  cGlow.addColorStop(1, 'rgba(117,239,201,0)');
  ctx.fillStyle = cGlow;
  ctx.beginPath();
  ctx.arc(14, 24, 48, 0, 2 * Math.PI);
  ctx.fill();

  if (p > 0.61 && p < 0.89) {
    ctx.strokeStyle = MINT;
    ctx.lineWidth = 5;
    ctx.globalAlpha = (0.89 - p) / 0.28;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + 135 * (p - 0.61), 0, 2 * Math.PI);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.shadowColor = MINT;
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const [u, v] of [
    [5, 50],
    [17, 38],
    [29, 58],
    [40, 51],
    [28, 32],
    [47, 31],
  ]) {
    ctx.lineTo(u, v);
  }
  ctx.closePath();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#0c231c';
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

const TourModal: React.FC<TourModalProps> = ({ open, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seekRef = useRef<HTMLInputElement | null>(null);
  const clockRef = useRef<HTMLSpanElement | null>(null);
  const scenePillRef = useRef<HTMLSpanElement | null>(null);

  const [mode, setMode] = useState<TourMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'portrait' : 'landscape'
  );
  const modeRef = useRef<TourMode>(mode);

  const [playing, setPlaying] = useState(() =>
    typeof window !== 'undefined'
      ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : true
  );
  const playingRef = useRef(playing);
  const timeRef = useRef(0);
  const lastRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let rafId = 0;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    playingRef.current = !prefersReduced;
    timeRef.current = 0;

    const pictures = PICTURE_SRCS.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });

    const drawFrame = (
      canvas: HTMLCanvasElement,
      ctx: CanvasRenderingContext2D,
      t: number,
      currentMode: TourMode
    ) => {
      const W = currentMode === 'portrait' ? 1080 : 1920;
      const H = currentMode === 'portrait' ? 1920 : 1080;
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }

      const rawIdx = SHOTS.findIndex((row) => t < row[1]);
      const index = rawIdx === -1 ? SHOTS.length - 1 : rawIdx;
      const [start, end, a, b, c, d, id, sx, sy, w, h, tx, ty] = SHOTS[index];
      const p = (t - start) / (end - start);
      const enter = ease(p * 4.5);

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#081b18');
      bg.addColorStop(1, '#0a4239');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const drawText = (
        str: string,
        x: number,
        y: number,
        size: number,
        color: string,
        weight = 600,
        maxW = 670
      ) => {
        ctx.font = `${weight} ${size}px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif`;
        ctx.fillStyle = color;
        ctx.fillText(str, x, y, maxW);
      };

      if (currentMode === 'portrait') {
        const glow = ctx.createRadialGradient(540, 1140, 20, 540, 1140, 740);
        glow.addColorStop(0, '#25c18b50');
        glow.addColorStop(1, '#25c18b00');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        // Top Brand Row + Auto-sized Website URL Pill
        ctx.drawImage(pictures[5], 72, 74, 68, 68);
        drawText('XamFix', 158, 125, 48, 'white', 700, 320);
        const urlLabel = 'xamfix.pages.dev';
        ctx.font = '700 32px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif';
        const pillPadX = 28;
        const pillW = ctx.measureText(urlLabel).width + pillPadX * 2;
        const pillX = W - 72 - pillW;
        ctx.save();
        ctx.fillStyle = 'rgba(117, 239, 201, 0.14)';
        ctx.strokeStyle = 'rgba(117, 239, 201, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(pillX, 76, pillW, 58, 29);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawText(urlLabel, pillX + pillPadX, 116, 32, MINT, 700, pillW);

        // Bold 2-line Headline + Subhead
        ctx.save();
        ctx.translate(0, 24 * (1 - enter));
        drawText(a, 72, 295, 92, '#ffffff', 700, 936);
        drawText(b, 72, 398, 92, MINT, 700, 936);
        drawText(c, 74, 488, 36, '#e3f5ef', 400, 932);
        drawText(d, 74, 540, 36, index === 8 ? MINT : '#e3f5ef', index === 8 ? 700 : 400, 932);
        ctx.restore();

        // Large Centered Screenshot Stage
        const factor = Math.min(936 / w, 980 / h) * (0.96 + 0.04 * enter + 0.02 * p);
        const width = w * factor;
        const height = h * factor;
        const x = 540 - width / 2;
        const y = 1135 - height / 2 + 32 * (1 - enter);

        ctx.save();
        ctx.shadowColor = '#001410a0';
        ctx.shadowBlur = 54;
        ctx.shadowOffsetY = 28;
        ctx.beginPath();
        ctx.roundRect(x - 3, y - 3, width + 6, height + 6, 26);
        ctx.fillStyle = '#87dcc9';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 23);
        ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(pictures[id], sx, sy, w, h, x, y, width, height);

        if (tx !== undefined && ty !== undefined) {
          drawCursor(ctx, x, y, width, height, sx, sy, factor, tx, ty, p);
        }
        ctx.restore();

        // Progress Bars + Footer
        const barW = 92;
        const gap = 12;
        const startX = (W - (SHOTS.length * barW + (SHOTS.length - 1) * gap)) / 2;
        for (let j = 0; j < SHOTS.length; j++) {
          ctx.fillStyle = '#ffffff32';
          ctx.fillRect(startX + j * (barW + gap), 1740, barW, 8);
          ctx.fillStyle = MINT;
          ctx.fillRect(
            startX + j * (barW + gap),
            1740,
            j < index ? barW : j === index ? barW * p : 0,
            8
          );
        }
        drawText('xamfix.pages.dev · 100% Offline · Ad-Free', 72, 1830, 32, MINT, 700, 936);
      } else {
        const glow = ctx.createRadialGradient(1370, 500, 10, 1370, 500, 840);
        glow.addColorStop(0, '#25c18b55');
        glow.addColorStop(1, '#25c18b00');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        ctx.drawImage(pictures[5], 90, 68, 72, 72);
        drawText('XamFix', 182, 122, 52, 'white', 700);
        drawText('xamfix.pages.dev · 100% Browser Processed · Ad-Free', 90, 865, 30, MINT, 600, 680);

        ctx.save();
        ctx.translate(0, 26 * (1 - enter));
        drawText(a, 84, 428, 99, '#ffffff', 700);
        drawText(b, 84, 538, 99, MINT, 700);
        drawText(c, 90, 660, 37, '#e3f5ef', 400);
        drawText(d, 90, 715, 37, index === 8 ? MINT : '#e3f5ef', index === 8 ? 700 : 400);
        ctx.restore();

        const factor = Math.min(1030 / w, 790 / h) * (0.96 + 0.04 * enter + 0.02 * p);
        const width = w * factor;
        const height = h * factor;
        const x = 1315 - width / 2 + 50 * (1 - enter);
        const y = 562 - height / 2;

        ctx.save();
        ctx.shadowColor = '#001410a0';
        ctx.shadowBlur = 58;
        ctx.shadowOffsetY = 30;
        ctx.beginPath();
        ctx.roundRect(x - 3, y - 3, width + 6, height + 6, 24);
        ctx.fillStyle = '#87dcc9';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 21);
        ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(pictures[id], sx, sy, w, h, x, y, width, height);

        if (tx !== undefined && ty !== undefined) {
          drawCursor(ctx, x, y, width, height, sx, sy, factor, tx, ty, p);
        }
        ctx.restore();

        // Top-right URL pill drawn cleanly above screenshot frame
        const urlLabel = 'xamfix.pages.dev';
        ctx.font = '700 30px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif';
        const pillPadX = 26;
        const pillW = ctx.measureText(urlLabel).width + pillPadX * 2;
        const pillX = W - 90 - pillW;
        ctx.save();
        ctx.fillStyle = 'rgba(117, 239, 201, 0.14)';
        ctx.strokeStyle = 'rgba(117, 239, 201, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(pillX, 34, pillW, 52, 26);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawText(urlLabel, pillX + pillPadX, 70, 30, MINT, 700, pillW);

        for (let j = 0; j < SHOTS.length; j++) {
          ctx.fillStyle = '#ffffff32';
          ctx.fillRect(90 + j * 74, 946, 66, 6);
          ctx.fillStyle = MINT;
          ctx.fillRect(
            90 + j * 74,
            946,
            j < index ? 66 : j === index ? 66 * p : 0,
            6
          );
        }
      }

      if (clockRef.current) {
        const sec = Math.floor(t);
        clockRef.current.textContent = `00:${String(sec).padStart(2, '0')} / 00:35`;
      }
      if (scenePillRef.current) {
        scenePillRef.current.textContent = `${index + 1} / ${SHOTS.length} · ${a} ${b}`;
      }
    };

    Promise.all(pictures.map((img) => img.decode()))
      .then(() => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        setReady(true);
        lastRef.current = performance.now();

        const loop = (now: number) => {
          if (cancelled) return;
          if (playingRef.current) {
            timeRef.current = (timeRef.current + (now - lastRef.current) / 1000) % DURATION;
          }
          lastRef.current = now;
          drawFrame(canvas, ctx, timeRef.current, modeRef.current);
          if (seekRef.current) {
            seekRef.current.value = String(timeRef.current);
          }
          rafId = requestAnimationFrame(loop);
        };

        rafId = requestAnimationFrame(loop);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [open]);

  if (!open) return null;

  const togglePlay = () => {
    const next = !playingRef.current;
    playingRef.current = next;
    setPlaying(next);
  };

  const handleReplay = () => {
    timeRef.current = 0;
    playingRef.current = true;
    setPlaying(true);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    timeRef.current = Number(e.target.value);
    playingRef.current = false;
    setPlaying(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="xamfix-tour-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 apple-frosted-bar animate-fade-in"
    >
      <div
        role="presentation"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-6xl max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-1.5rem)] flex flex-col rounded-2xl bg-[var(--xf-card)] border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden animate-pop-in"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 border-b border-black/10 dark:border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <XamFixLogo className="w-6 h-6 shrink-0" />
            <h2
              id="xamfix-tour-title"
              className="text-[14px] sm:text-[15px] font-semibold text-[#1d1d1f] dark:text-white truncate"
            >
              XamFix · 35s Tour
            </h2>
            <span
              ref={scenePillRef}
              className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--xf-primary-soft)] text-[var(--xf-primary)] dark:text-[var(--xf-accent)] border border-[var(--xf-primary)]/20 whitespace-nowrap"
            >
              1 / 9 · Skip 5 websites.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Orientation Switcher: Mobile 9:16 vs Desktop 16:9 */}
            <div
              role="group"
              aria-label="Tour video orientation"
              className="inline-flex items-center rounded-full p-0.5 bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10"
            >
              <button
                type="button"
                onClick={() => setMode('portrait')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  mode === 'portrait'
                    ? 'bg-[var(--xf-primary)] text-[var(--xf-on-primary)]'
                    : 'text-[#555555] dark:text-[#cccccc] hover:text-black dark:hover:text-white'
                }`}
                title="Mobile Portrait (9:16)"
              >
                <Smartphone className="w-3 h-3" />
                <span>9:16</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('landscape')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  mode === 'landscape'
                    ? 'bg-[var(--xf-primary)] text-[var(--xf-on-primary)]'
                    : 'text-[#555555] dark:text-[#cccccc] hover:text-black dark:hover:text-white'
                }`}
                title="Desktop Landscape (16:9)"
              >
                <Monitor className="w-3 h-3" />
                <span>16:9</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close 35s Studio Tour"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dynamic 9:16 / 16:9 Canvas Stage */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center bg-[#071815] p-2 sm:p-2.5 overflow-hidden">
          {!ready && !loadError && (
            <div className="aspect-video w-full max-h-[calc(100dvh-11.5rem)] flex items-center justify-center text-[13px] text-[#a7f3d0]">
              Loading 35s walkthrough…
            </div>
          )}
          {loadError && (
            <div className="aspect-video w-full max-h-[calc(100dvh-11.5rem)] flex items-center justify-center text-[13px] text-rose-400">
              Unable to load tour frames. Please try again.
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={mode === 'portrait' ? 1080 : 1920}
            height={mode === 'portrait' ? 1920 : 1080}
            aria-label="XamFix 35-second walkthrough: pick Medical, choose NEET PG, crop and clean photo, verify specs, and download."
            className={`max-h-[calc(100dvh-11.5rem)] w-auto max-w-full h-auto rounded-xl object-contain ${ready ? 'block' : 'hidden'}`}
          />
        </div>

        {/* Controls Dock (Play/Pause, Replay, Timeline — no Download Video) */}
        <div className="shrink-0 px-3.5 sm:px-4 py-2.5 border-t border-black/10 dark:border-white/10 flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span
              ref={clockRef}
              className="font-mono text-[12px] text-[#555555] dark:text-[#cccccc] tabular-nums shrink-0"
            >
              00:00 / 00:35
            </span>
            <input
              ref={seekRef}
              type="range"
              aria-label="Tour timeline"
              min={0}
              max={34.999}
              step={0.001}
              defaultValue={0}
              onChange={handleSeek}
              className="w-full accent-[var(--xf-primary)] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium bg-[var(--xf-primary)] text-[var(--xf-on-primary)] hover:opacity-90 active:scale-95 transition cursor-pointer"
              >
                {playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium bg-black/5 dark:bg-white/10 text-[#1d1d1f] dark:text-white hover:bg-black/10 dark:hover:bg-white/15 active:scale-95 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay
              </button>
            </div>

            <span className="text-[11px] sm:text-[12px] text-[#666666] dark:text-[#aaaaaa]">
              {mode === 'portrait' ? '9:16 Mobile' : '16:9 Desktop'} · 35s · 60fps
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourModal;
