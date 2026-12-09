import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  PenTool,
  Fingerprint,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  ClipboardPaste,
  Share2,
  Check,
  Repeat,
  Sun,
  Moon,
} from 'lucide-react';
import {
  EXAM_CORES,
  MEDICAL_EXAMS,
  getDefaultCoreForExam,
  type DocumentKind,
  type DocumentSlotSpec,
  type ExamCategory,
  type ExamCoreId,
} from './data/exams';
import { ExamSidebar } from './components/ExamSidebar';
import { CropWorkspace } from './components/CropWorkspace';
import { OutputPanel } from './components/OutputPanel';
import { ExamKitBar, type SavedKitItem } from './components/ExamKitBar';
import { OnboardingPicker } from './components/OnboardingPicker';
import { XamFixLogo } from './components/XamFixLogo';
import { BlurText } from './components/reactbits/BlurText';
import { ShinyText } from './components/reactbits/ShinyText';
import { SuccessModal, type DownloadCelebrationInfo } from './components/SuccessModal';
import { PdfCounsellingTool } from './components/PdfCounsellingTool';
import { FileText } from 'lucide-react';
import {
  processAndCompressImage,
  type EditSettings,
  type ProcessedResult,
} from './utils/imageProcessor';
import { generateDemoImage } from './utils/demoSamples';
import { createZipBlob } from './utils/zipBuilder';

function getTodayFormatted(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function createDefaultSettings(slot: DocumentSlotSpec): EditSettings {
  return {
    zoom: 1,
    panX: 0,
    panY: 0,
    rot90: 0,
    tiltDeg: 0,
    flipH: false,
    brightness: 0,
    contrast: 0,
    paperClean: slot.kind === 'photo' ? 0 : 35,
    bgRemoveStrength: 0,
    pureInkBW: false,
    whiteBorder: false,
    nameDateEnabled: Boolean(slot.supportsNameDate && slot.nameDateDefaultOn),
    candidateName: '',
    photoDate: getTodayFormatted(),
    targetKB: slot.recommendedKB,
  };
}

interface SlotSourceState {
  img: HTMLImageElement;
  filename: string;
}

const KIND_ICON: Record<DocumentKind, React.ReactNode> = {
  photo: <Camera className="w-4 h-4" />,
  signature: <PenTool className="w-4 h-4" />,
  thumb: <Fingerprint className="w-4 h-4" />,
};

const STORAGE_CORE_KEY = 'xamfix_core';
const STORAGE_EXAM_KEY = 'xamfix_exam';
const STORAGE_THEME_KEY = 'xamfix_theme';

function getInitialTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

interface InitialNavState {
  coreId: ExamCoreId;
  examId: string;
  showOnboarding: boolean;
  onboardingCore: ExamCoreId | null;
}

function getInitialNavState(): InitialNavState {
  if (typeof window === 'undefined') {
    return { coreId: 'medical', examId: 'neet-pg', showOnboarding: false, onboardingCore: null };
  }

  const params = new URLSearchParams(window.location.search);
  const examParam = params.get('exam')?.trim().toLowerCase();
  const coreParam = params.get('core')?.trim().toLowerCase() as ExamCoreId | undefined;

  const validCore = EXAM_CORES.find((c) => c.id === coreParam)?.id ?? null;

  if (examParam) {
    const matchedExam = MEDICAL_EXAMS.find((e) => e.id === examParam);
    if (matchedExam) {
      const resolvedCore = validCore ?? getDefaultCoreForExam(matchedExam.id);
      try {
        window.localStorage.setItem(STORAGE_CORE_KEY, resolvedCore);
        window.localStorage.setItem(STORAGE_EXAM_KEY, matchedExam.id);
      } catch {
        // ignore storage restrictions
      }
      return {
        coreId: resolvedCore,
        examId: matchedExam.id,
        showOnboarding: false,
        onboardingCore: null,
      };
    }
  }

  if (validCore) {
    return {
      coreId: validCore,
      examId: EXAM_CORES.find((c) => c.id === validCore)?.examIds[0] ?? 'neet-pg',
      showOnboarding: true,
      onboardingCore: validCore,
    };
  }

  try {
    const savedExamId = window.localStorage.getItem(STORAGE_EXAM_KEY);
    const savedCoreId = window.localStorage.getItem(STORAGE_CORE_KEY) as ExamCoreId | null;
    if (savedExamId && MEDICAL_EXAMS.some((e) => e.id === savedExamId)) {
      const resolvedCore =
        savedCoreId && EXAM_CORES.some((c) => c.id === savedCoreId)
          ? savedCoreId
          : getDefaultCoreForExam(savedExamId);
      return {
        coreId: resolvedCore,
        examId: savedExamId,
        showOnboarding: false,
        onboardingCore: null,
      };
    }
  } catch {
    // ignore storage errors
  }

  return {
    coreId: 'medical',
    examId: 'neet-pg',
    showOnboarding: true,
    onboardingCore: null,
  };
}

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getInitialTheme());
  const [initialNav] = useState<InitialNavState>(() => getInitialNavState());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);
  const [selectedCategory, setSelectedCategory] = useState<ExamCategory>('all');
  const [selectedCoreId, setSelectedCoreId] = useState<ExamCoreId>(initialNav.coreId);
  const [selectedExamId, setSelectedExamId] = useState<string>(initialNav.examId);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(initialNav.showOnboarding);
  const [onboardingCore, setOnboardingCore] = useState<ExamCoreId | null>(initialNav.onboardingCore);
  const [studioMode, setStudioMode] = useState<'photo' | 'pdf'>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'pdf') {
      return 'pdf';
    }
    return 'photo';
  });
  const [hasCompletedSetup, setHasCompletedSetup] = useState<boolean>(!initialNav.showOnboarding);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const selectedExam = useMemo(
    () => MEDICAL_EXAMS.find((e) => e.id === selectedExamId) ?? MEDICAL_EXAMS[0],
    [selectedExamId]
  );

  const [selectedSlotId, setSelectedSlotId] = useState<string>(selectedExam.slots[0].id);

  // Ensure selectedSlotId exists in the active exam
  const activeSlot = useMemo(
    () => selectedExam.slots.find((s) => s.id === selectedSlotId) ?? selectedExam.slots[0],
    [selectedExam, selectedSlotId]
  );

  // Store uploaded image & edit settings per kind ('photo' | 'signature' | 'thumb') or slot key
  // Storing by `${exam.id}:${slot.id}` for settings and by `slot.kind` for source images
  // lets medicos reuse the same photo/signature across NEET PG & INI-CET effortlessly!
  const [sourceByKind, setSourceByKind] = useState<Partial<Record<DocumentKind, SlotSourceState>>>(
    {}
  );
  const [settingsBySlotKey, setSettingsBySlotKey] = useState<Record<string, EditSettings>>({});

  // Custom Spec dimensions
  const [customDims, setCustomDims] = useState<{
    width: number;
    height: number;
    minKB: number;
    maxKB: number;
  }>({
    width: 413,
    height: 531,
    minKB: 10,
    maxKB: 100,
  });

  const isCustomMode = selectedExam.id === 'custom-spec';
  const slotKey = `${selectedExam.id}:${activeSlot.id}`;

  const currentSettings = useMemo(() => {
    return settingsBySlotKey[slotKey] ?? createDefaultSettings(activeSlot);
  }, [settingsBySlotKey, slotKey, activeSlot]);

  const currentSource = sourceByKind[activeSlot.kind] ?? null;

  const targetWidth = isCustomMode ? customDims.width : activeSlot.widthPx;
  const targetHeight = isCustomMode ? customDims.height : activeSlot.heightPx;
  const minKB = isCustomMode ? customDims.minKB : activeSlot.minKB;
  const maxKB = isCustomMode ? customDims.maxKB : activeSlot.maxKB;

  const [result, setResult] = useState<ProcessedResult | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const lastPreviewUrlRef = useRef<string | null>(null);

  // Saved Exam Kit items
  const [kitItems, setKitItems] = useState<SavedKitItem[]>([]);
  const kitItemsRef = useRef<SavedKitItem[]>([]);
  useEffect(() => {
    kitItemsRef.current = kitItems;
  }, [kitItems]);

  const [celebration, setCelebration] = useState<DownloadCelebrationInfo | null>(null);

  const updateSettings = useCallback(
    (patch: Partial<EditSettings>) => {
      setSettingsBySlotKey((prev) => {
        const base = prev[slotKey] ?? createDefaultSettings(activeSlot);
        return {
          ...prev,
          [slotKey]: { ...base, ...patch },
        };
      });
    },
    [slotKey, activeSlot]
  );

  const persistSelection = useCallback((coreId: ExamCoreId, examId: string) => {
    try {
      window.localStorage.setItem(STORAGE_CORE_KEY, coreId);
      window.localStorage.setItem(STORAGE_EXAM_KEY, examId);
      const url = new URL(window.location.href);
      url.searchParams.set('exam', examId);
      url.searchParams.delete('core');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore storage/history restrictions
    }
  }, []);

  const handleSelectExam = (examId: string, explicitCore?: ExamCoreId) => {
    const exam = MEDICAL_EXAMS.find((e) => e.id === examId);
    const nextCore = explicitCore ?? getDefaultCoreForExam(examId);
    setSelectedCoreId(nextCore);
    setSelectedExamId(examId);
    setShowOnboarding(false);
    setHasCompletedSetup(true);
    persistSelection(nextCore, examId);

    if (exam) {
      // Try keeping same slot kind/id if available
      const matching =
        exam.slots.find((s) => s.id === selectedSlotId) ??
        exam.slots.find((s) => s.kind === activeSlot.kind) ??
        exam.slots[0];
      setSelectedSlotId(matching.id);
      if (exam.id === 'custom-spec') {
        setCustomDims({
          width: matching.widthPx,
          height: matching.heightPx,
          minKB: matching.minKB,
          maxKB: matching.maxKB,
        });
      }
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/?exam=${encodeURIComponent(selectedExam.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // fallback: ensure URL bar reflects ?exam=
      persistSelection(selectedCoreId, selectedExam.id);
    }
  };

  const handleSelectSlot = (slotId: string) => {
    setSelectedSlotId(slotId);
    if (isCustomMode) {
      const s = selectedExam.slots.find((x) => x.id === slotId);
      if (s) {
        setCustomDims({
          width: s.widthPx,
          height: s.heightPx,
          minKB: s.minKB,
          maxKB: s.maxKB,
        });
      }
    }
  };

  const loadFileIntoActiveKind = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        setSourceByKind((prev) => ({
          ...prev,
          [activeSlot.kind]: { img, filename: file.name },
        }));
        // Reset transform for clean framing on new upload while keeping Name/Date
        setSettingsBySlotKey((prev) => {
          const existing = prev[slotKey] ?? createDefaultSettings(activeSlot);
          return {
            ...prev,
            [slotKey]: {
              ...existing,
              zoom: 1,
              panX: 0,
              panY: 0,
              rot90: 0,
              tiltDeg: 0,
              flipH: false,
            },
          };
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
      };
      img.src = url;
    },
    [activeSlot, slotKey]
  );

  const handleLoadDemoSample = useCallback(async () => {
    const { img, filename, demoName } = await generateDemoImage(activeSlot.kind);
    setSourceByKind((prev) => ({
      ...prev,
      [activeSlot.kind]: { img, filename },
    }));
    setSettingsBySlotKey((prev) => {
      const existing = prev[slotKey] ?? createDefaultSettings(activeSlot);
      const isExistingDemoOrEmpty =
        !existing.candidateName ||
        existing.candidateName === 'DR. SURYA PRAKASH' ||
        existing.candidateName === 'DR. KAYALVIZHI PRAKASH';
      return {
        ...prev,
        [slotKey]: {
          ...existing,
          zoom: 1,
          panX: 0,
          panY: 0,
          rot90: 0,
          tiltDeg: 0,
          flipH: false,
          candidateName:
            demoName && isExistingDemoOrEmpty ? demoName : existing.candidateName,
        },
      };
    });
  }, [activeSlot, slotKey]);

  // Global Ctrl+V paste support
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadFileIntoActiveKind(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadFileIntoActiveKind]);

  // Debounced output compression whenever image, slot, or settings change
  useEffect(() => {
    if (!currentSource) {
      if (lastPreviewUrlRef.current) {
        URL.revokeObjectURL(lastPreviewUrlRef.current);
        lastPreviewUrlRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      setIsProcessing(true);
      try {
        const res = await processAndCompressImage(
          currentSource.img,
          activeSlot,
          targetWidth,
          targetHeight,
          minKB,
          maxKB,
          currentSettings
        );
        if (cancelled) {
          URL.revokeObjectURL(res.previewUrl);
          return;
        }
        if (lastPreviewUrlRef.current) {
          URL.revokeObjectURL(lastPreviewUrlRef.current);
        }
        lastPreviewUrlRef.current = res.previewUrl;
        setResult(res);
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [currentSource, activeSlot, targetWidth, targetHeight, minKB, maxKB, currentSettings]);

  const activeResult = currentSource ? result : null;

  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      if (lastPreviewUrlRef.current) {
        URL.revokeObjectURL(lastPreviewUrlRef.current);
      }
      for (const item of kitItemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadCurrent = () => {
    if (!activeResult) return;
    const filename = `${activeSlot.defaultFilename}.jpg`;
    triggerDownload(activeResult.blob, filename);
    setCelebration({
      examName: selectedExam.name,
      fileName: filename,
      detailLine: `${activeResult.widthPx}×${activeResult.heightPx} px · ${activeResult.sizeKB.toFixed(1)} KB · ${activeSlot.dpi} DPI`,
      isKit: false,
    });
  };

  const handleSaveToKit = () => {
    if (!activeResult) return;
    const itemPreview = URL.createObjectURL(activeResult.blob);
    const newItem: SavedKitItem = {
      examId: selectedExam.id,
      examName: selectedExam.name,
      slotId: activeSlot.id,
      slotLabel: activeSlot.label,
      filename: `${activeSlot.defaultFilename}.jpg`,
      blob: activeResult.blob,
      previewUrl: itemPreview,
      sizeKB: activeResult.sizeKB,
      widthPx: activeResult.widthPx,
      heightPx: activeResult.heightPx,
    };

    setKitItems((prev) => {
      const existing = prev.find(
        (x) => x.examId === selectedExam.id && x.slotId === activeSlot.id
      );
      if (existing) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      return [
        ...prev.filter((x) => !(x.examId === selectedExam.id && x.slotId === activeSlot.id)),
        newItem,
      ];
    });
  };

  const currentExamKitItems = useMemo(
    () => kitItems.filter((item) => item.examId === selectedExam.id),
    [kitItems, selectedExam.id]
  );

  const handleRemoveFromKit = (slotId: string) => {
    setKitItems((prev) => {
      const target = prev.find((x) => x.examId === selectedExam.id && x.slotId === slotId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((x) => !(x.examId === selectedExam.id && x.slotId === slotId));
    });
  };

  const handleDownloadKitItem = (item: SavedKitItem) => {
    triggerDownload(item.blob, item.filename);
    setCelebration({
      examName: item.examName,
      fileName: item.filename,
      detailLine: `${item.widthPx}×${item.heightPx} px · ${item.sizeKB.toFixed(1)} KB`,
      isKit: false,
    });
  };

  const handleDownloadKitZip = async () => {
    if (currentExamKitItems.length === 0) return;
    const zipBlob = await createZipBlob(
      currentExamKitItems.map((i) => ({ filename: i.filename, blob: i.blob }))
    );
    const safeExamName = selectedExam.name.replace(/[^a-z0-9]+/gi, '_');
    const zipFilename = `${safeExamName}_Exam_Kit.zip`;
    triggerDownload(zipBlob, zipFilename);
    const totalKB = currentExamKitItems.reduce((sum, i) => sum + i.sizeKB, 0);
    setCelebration({
      examName: selectedExam.name,
      fileName: zipFilename,
      detailLine: `${currentExamKitItems.length} ${currentExamKitItems.length === 1 ? 'file' : 'files'} bundled · ${totalKB.toFixed(1)} KB total`,
      isKit: true,
    });
  };

  const isSavedInKit = currentExamKitItems.some((item) => item.slotId === activeSlot.id);
  const nextPendingSlot = useMemo(
    () =>
      selectedExam.slots.find(
        (slot) =>
          slot.id !== activeSlot.id &&
          !currentExamKitItems.some((saved) => saved.slotId === slot.id)
      ) ?? null,
    [selectedExam.slots, activeSlot.id, currentExamKitItems]
  );
  const allSlotsSaved =
    selectedExam.slots.length > 0 &&
    selectedExam.slots.every((slot) =>
      currentExamKitItems.some((saved) => saved.slotId === slot.id)
    );
  const activeCoreLabel =
    EXAM_CORES.find((c) => c.id === selectedCoreId)?.label ?? 'Medical';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-14 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <XamFixLogo />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  <span>Xam</span>
                  <span className="text-emerald-600 dark:text-emerald-400">Fix</span>
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 whitespace-nowrap">
                  <ShinyText text="For Medicos" speed={4} />
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden md:block truncate">
                <BlurText
                  text="Medical & Dental Exam Photo, Signature & Thumb Resizer · NEET PG, NEET MDS, INI-CET, NEET UG"
                  delay={25}
                />
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
              <ClipboardPaste className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Tip: Paste image with Ctrl+V</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 border border-emerald-400/80 text-[11px] font-bold text-white shadow-sm shadow-emerald-950/25 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
              <span className="sm:hidden">100% Offline</span>
              <span className="hidden sm:inline">Offline Browser Processing</span>
            </div>
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        {/* Studio Mode Switcher */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="XamFix Studio Mode"
            className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/90 border border-slate-300/70 dark:border-slate-700"
          >
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'photo'}
              onClick={() => setStudioMode('photo')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                studioMode === 'photo'
                  ? 'bg-white dark:bg-emerald-950/90 text-slate-900 dark:text-emerald-200 shadow-sm ring-1 ring-slate-200 dark:ring-emerald-600/60'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Photo, Sign &amp; Thumb Studio</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'pdf'}
              onClick={() => setStudioMode('pdf')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                studioMode === 'pdf'
                  ? 'bg-white dark:bg-emerald-950/90 text-slate-900 dark:text-emerald-200 shadow-sm ring-1 ring-slate-200 dark:ring-emerald-600/60'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Counselling PDF Tool</span>
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                KB + JPG→PDF
              </span>
            </button>
          </div>
          {studioMode === 'pdf' && (
            <button
              type="button"
              onClick={() => setStudioMode('photo')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              ← Back to Photo &amp; Signature Studio
            </button>
          )}
        </div>

        {studioMode === 'pdf' ? (
          <PdfCounsellingTool
            onDownloaded={(filename, detailLine) =>
              setCelebration({
                examName: 'Counselling',
                fileName: filename,
                detailLine,
                isKit: false,
              })
            }
          />
        ) : showOnboarding ? (
          <OnboardingPicker
            selectedCoreId={onboardingCore}
            onSelectCore={(coreId) => setOnboardingCore(coreId)}
            onBackToCores={() => setOnboardingCore(null)}
            onSelectExam={(coreId, examId) => handleSelectExam(examId, coreId)}
            canDismiss={hasCompletedSetup}
            onDismiss={() => setShowOnboarding(false)}
          />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Categorized Exam Selector */}
          <div className="lg:col-span-3">
            <ExamSidebar
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              selectedExamId={selectedExam.id}
              onSelectExam={handleSelectExam}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          </div>

          {/* Right Area: Active Exam Studio */}
          <div className="lg:col-span-9 space-y-5">
            {/* Compact Core -> Exam Context Bar */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs min-w-0">
                <span className="font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 px-2 py-0.5 rounded-md">
                  {activeCoreLabel}
                </span>
                <span className="text-slate-400">▸</span>
                <span className="font-bold text-slate-900 dark:text-white truncate">
                  {selectedExam.name}
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  ({selectedExam.body})
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                  title="Copy direct exam link to share in WhatsApp/Telegram"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-700 dark:text-emerald-400">Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                      <span>Share Exam</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOnboardingCore(null);
                    setShowOnboarding(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition cursor-pointer"
                >
                  <Repeat className="w-3 h-3 text-teal-400 dark:text-white" />
                  Change
                </button>
              </div>
            </div>

            {/* Exam Header & Document Slot Tabs */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {selectedExam.name}
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                      {selectedExam.body}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedExam.cycleNote}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {selectedExam.fullName}
                  </p>
                </div>

                {!currentSource && (
                  <button
                    type="button"
                    onClick={handleLoadDemoSample}
                    className="self-start md:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800 dark:hover:bg-teal-900/70 transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load Demo {activeSlot.shortLabel}
                  </button>
                )}
              </div>

              {/* Document Slot Switcher */}
              <div className="pt-3.5 flex flex-wrap gap-2">
                {selectedExam.slots.map((slot) => {
                  const isActive = slot.id === activeSlot.id;
                  const saved = currentExamKitItems.some((i) => i.slotId === slot.id);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => handleSelectSlot(slot.id)}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-teal-600 dark:border-teal-500 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span className={isActive ? 'text-teal-400 dark:text-white' : 'text-slate-500 dark:text-slate-400'}>
                        {KIND_ICON[slot.kind]}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold">{slot.label}</span>
                          {saved && (
                            <CheckCircle2
                              className={`w-3.5 h-3.5 ${
                                isActive ? 'text-emerald-400 dark:text-emerald-200' : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            />
                          )}
                        </div>
                        <p
                          className={`text-[10px] font-mono-num ${
                            isActive ? 'text-slate-300 dark:text-teal-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {slot.widthPx}×{slot.heightPx}px · {slot.minKB}–{slot.maxKB} KB
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2-Column Editor & Output */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-7">
                <CropWorkspace
                  slot={activeSlot}
                  targetWidth={targetWidth}
                  targetHeight={targetHeight}
                  sourceImg={currentSource?.img ?? null}
                  sourceFilename={currentSource?.filename ?? ''}
                  settings={currentSettings}
                  onChangeSettings={updateSettings}
                  onResetTransform={() =>
                    updateSettings({ zoom: 1, panX: 0, panY: 0, rot90: 0, tiltDeg: 0, flipH: false })
                  }
                  onUploadFile={loadFileIntoActiveKind}
                  onLoadDemoSample={handleLoadDemoSample}
                />
              </div>

              <div className="xl:col-span-5">
                <OutputPanel
                  examName={selectedExam.name}
                  slot={activeSlot}
                  targetWidth={targetWidth}
                  targetHeight={targetHeight}
                  minKB={minKB}
                  maxKB={maxKB}
                  targetKB={currentSettings.targetKB}
                  onChangeTargetKB={(kb) => updateSettings({ targetKB: kb })}
                  isCustomMode={isCustomMode}
                  onChangeCustomDimensions={(w, h, nextMin, nextMax) => {
                    setCustomDims({ width: w, height: h, minKB: nextMin, maxKB: nextMax });
                    if (currentSettings.targetKB < nextMin || currentSettings.targetKB > nextMax) {
                      updateSettings({ targetKB: Math.round((nextMin + nextMax) / 2) });
                    }
                  }}
                  result={activeResult}
                  isProcessing={isProcessing}
                  onDownload={handleDownloadCurrent}
                  onSaveToKit={handleSaveToKit}
                  isSavedInKit={isSavedInKit}
                  nextPendingSlot={nextPendingSlot}
                  allSlotsSaved={allSlotsSaved}
                  onGoToNextSlot={(slotId) => {
                    handleSelectSlot(slotId);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onDownloadKitZip={handleDownloadKitZip}
                />
              </div>
            </div>

            {/* Exam Kit Tray */}
            <ExamKitBar
              examName={selectedExam.name}
              slots={selectedExam.slots}
              savedItems={currentExamKitItems}
              onDownloadItem={handleDownloadKitItem}
              onRemoveItem={handleRemoveFromKit}
              onDownloadZip={handleDownloadKitZip}
              onSelectSlot={handleSelectSlot}
            />
          </div>
        </div>
        )}
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 py-3.5 px-4 text-center">
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Zero-stress exam uploads for medicos — built by a proud medico&apos;s husband{' '}
          <span aria-hidden="true" className="text-rose-500">❤️</span>
        </p>
      </footer>

      <SuccessModal info={celebration} onClose={() => setCelebration(null)} />
    </div>
  );
}

export default App;
