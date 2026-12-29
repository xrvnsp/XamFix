import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  FileText,
  Palette,
  PlayCircle,
  Info,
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
import { SuccessModal, type DownloadCelebrationInfo } from './components/SuccessModal';
import { PdfCounsellingTool } from './components/PdfCounsellingTool';
import { AboutModal } from './components/AboutModal';

const TourModal = lazy(() => import('./components/TourModal'));
import {
  processAndCompressImage,
  type EditSettings,
  type ProcessedResult,
} from './utils/imageProcessor';
import { generateDemoImage } from './utils/demoSamples';
import { createZipBlob } from './utils/zipBuilder';
import { trackXamFixEvent, startXamFixSessionHeartbeat } from './utils/xamfixTelemetry';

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
  originalImg?: HTMLImageElement;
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
        showOnboarding: params.has('choose'),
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

type PaletteId =
  | 'clinical-blue'
  | 'surgical-scrubs'
  | 'night-monitor'
  | 'leica-mono'
  | 'warm-study'
  | 'white-coat'
  | 'icu-sage'
  | 'cardio-crimson'
  | 'ot-steel'
  | 'dental-enamel'
  | 'rx-olive'
  | 'pathology-plum'
  | 'residency-indigo'
  | 'derma-coral'
  | 'pediatrics-sky';

const CORE_THEMES: Array<{ id: PaletteId; label: string }> = [
  { id: 'clinical-blue', label: '1 · Apple Blue' },
  { id: 'surgical-scrubs', label: '2 · Surgical Scrubs' },
  { id: 'night-monitor', label: '3 · Night Monitor' },
  { id: 'leica-mono', label: '4 · Leica Mono' },
  { id: 'warm-study', label: '5 · Warm Study' },
];

const DOCTOR_THEMES: Array<{ id: PaletteId; label: string }> = [
  { id: 'white-coat', label: '6 · White Coat Navy' },
  { id: 'icu-sage', label: '7 · ICU Monitor Sage' },
  { id: 'cardio-crimson', label: '8 · Cardiology Crimson' },
  { id: 'ot-steel', label: '9 · OT Sterile Steel' },
  { id: 'dental-enamel', label: '10 · Dental Enamel Aqua' },
  { id: 'rx-olive', label: '11 · Pharmacy Olive Rx' },
  { id: 'pathology-plum', label: '12 · Pathology Plum' },
  { id: 'residency-indigo', label: '13 · Residency Indigo' },
  { id: 'derma-coral', label: '14 · Dermatology Coral' },
  { id: 'pediatrics-sky', label: '15 · Pediatrics Sky' },
];

const THEME_OPTIONS = [...CORE_THEMES, ...DOCTOR_THEMES];

const STORAGE_PALETTE_KEY = 'xamfix_palette';

function getInitialPalette(): PaletteId {
  try {
    const saved = window.localStorage.getItem(STORAGE_PALETTE_KEY) as PaletteId | null;
    if (saved && THEME_OPTIONS.some((o) => o.id === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'clinical-blue';
}

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getInitialTheme());
  const [palette, setPalette] = useState<PaletteId>(() => getInitialPalette());
  const [initialNav] = useState<InitialNavState>(() => getInitialNavState());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.xfTheme = palette;
    try {
      window.localStorage.setItem(STORAGE_PALETTE_KEY, palette);
    } catch {
      // ignore storage errors
    }
  }, [palette]);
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
  const [showTour, setShowTour] = useState<boolean>(false);
  const [showAbout, setShowAbout] = useState<boolean>(false);
  const [aiCutoutBusy, setAiCutoutBusy] = useState<boolean>(false);
  const [aiCutoutError, setAiCutoutError] = useState<string | null>(null);
  const hasLoggedPageView = useRef(false);

  const handleRunAiCutout = async () => {
    const src = sourceByKind[activeSlot.kind];
    if (!src || aiCutoutBusy) return;
    const baseImg = src.originalImg ?? src.img;
    setAiCutoutBusy(true);
    setAiCutoutError(null);
    try {
      const { aiCutoutToWhite } = await import('./utils/aiBgRemover');
      const { image } = await aiCutoutToWhite(baseImg);
      setSourceByKind((prev) => ({
        ...prev,
        [activeSlot.kind]: {
          img: image,
          originalImg: baseImg,
          filename: src.filename,
        },
      }));
      trackXamFixEvent('ai_cutout', {
        examId: selectedExam.id,
        examName: selectedExam.name,
        coreId: selectedCoreId,
        slotKind: activeSlot.kind,
      });
    } catch (err) {
      setAiCutoutError(
        err instanceof Error ? err.message : 'AI Cutout failed on this device.'
      );
    } finally {
      setAiCutoutBusy(false);
    }
  };

  const handleUndoAiCutout = () => {
    const src = sourceByKind[activeSlot.kind];
    if (!src?.originalImg) return;
    setAiCutoutError(null);
    setSourceByKind((prev) => ({
      ...prev,
      [activeSlot.kind]: {
        img: src.originalImg!,
        filename: src.filename,
      },
    }));
  };

  const handleLogoClick = () => {
    setStudioMode('photo');
    setOnboardingCore(null);
    setShowOnboarding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  useEffect(() => {
    if (hasLoggedPageView.current) return;
    hasLoggedPageView.current = true;
    trackXamFixEvent('page_view', {
      examId: selectedExam.id,
      examName: selectedExam.name,
      coreId: selectedCoreId,
      mode: studioMode,
    });
  }, [selectedExam.id, selectedExam.name, selectedCoreId, studioMode]);

  useEffect(startXamFixSessionHeartbeat, []);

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
      url.searchParams.delete('choose');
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
      trackXamFixEvent('exam_select', {
        examId: exam.id,
        examName: exam.name,
        coreId: nextCore,
      });
    }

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
    trackXamFixEvent('download_single', {
      examId: selectedExam.id,
      examName: selectedExam.name,
      coreId: selectedCoreId,
      slotKind: activeSlot.kind,
    });
    setCelebration({
      examName: selectedExam.name,
      fileName: filename,
      detailLine: `${activeResult.widthPx}×${activeResult.heightPx} px · ${activeResult.sizeKB.toFixed(1)} KB · ${activeSlot.dpi} DPI`,
      isKit: false,
      shareUrl: `https://xamfix.pages.dev/?exam=${encodeURIComponent(selectedExam.id)}`,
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
      shareUrl: `https://xamfix.pages.dev/?exam=${encodeURIComponent(item.examId)}`,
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
    trackXamFixEvent('download_kit_zip', {
      examId: selectedExam.id,
      examName: selectedExam.name,
      coreId: selectedCoreId,
    });
    const totalKB = currentExamKitItems.reduce((sum, i) => sum + i.sizeKB, 0);
    setCelebration({
      examName: selectedExam.name,
      fileName: zipFilename,
      detailLine: `${currentExamKitItems.length} ${currentExamKitItems.length === 1 ? 'file' : 'files'} bundled · ${totalKB.toFixed(1)} KB total`,
      isKit: true,
      shareUrl: `https://xamfix.pages.dev/?exam=${encodeURIComponent(selectedExam.id)}`,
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
    <div className="min-h-screen flex flex-col bg-[var(--xf-canvas)] text-[#1d1d1f] dark:text-white transition-colors">
      {/* Row 1: Apple Global Nav (44px, pure black) */}
      <nav
        aria-label="Global header"
        className="bg-black text-white h-11 px-4 sm:px-6 flex items-center justify-between text-[12px] tracking-[-0.12px]"
      >
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleLogoClick}
              title="Back to Onboarding (Choose Core)"
              className="inline-flex items-center gap-2.5 rounded-lg py-0.5 pr-1 hover:opacity-85 active:scale-[0.98] transition cursor-pointer shrink-0"
            >
              <XamFixLogo className="w-6 h-6" />
              <span className="font-semibold text-[14px] tracking-tight text-white whitespace-nowrap">
                XamFix
              </span>
            </button>
            <span className="hidden md:inline text-[#cccccc] truncate">
              Skip 5 websites. One studio for every exam upload.
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 text-[#cccccc]">
              <ClipboardPaste className="w-3.5 h-3.5 text-[var(--xf-accent)]" />
              Paste with Ctrl+V
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[#cccccc]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--xf-accent)]" />
              Offline Browser Processing
            </span>

            {/* Temp 15-Theme Selector Dropdown */}
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#272729] border border-white/15 text-[11px] sm:text-[12px] text-white cursor-pointer max-w-[165px] sm:max-w-none">
              <Palette className="w-3.5 h-3.5 text-[var(--xf-accent)] shrink-0" />
              <select
                aria-label="Choose UI Theme"
                value={palette}
                onChange={(e) => setPalette(e.target.value as PaletteId)}
                className="bg-transparent text-white focus-visible:outline-2 focus-visible:outline-[var(--xf-focus)] focus-visible:outline-offset-2 rounded cursor-pointer pr-1 truncate"
              >
                <optgroup label="Core Studio Themes (5)" className="bg-[#1d1d1f] text-[#cccccc]">
                  {CORE_THEMES.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-[#1d1d1f] text-white">
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Doctor &amp; Specialty Themes (10)" className="bg-[#1d1d1f] text-[#cccccc]">
                  {DOCTOR_THEMES.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-[#1d1d1f] text-white">
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setShowAbout(true)}
              aria-label="About XamFix"
              title="About XamFix & GitHub"
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-[#272729] hover:bg-[#3a3a3c] text-white text-[12px] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)] cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-[var(--xf-accent)]" />
              <span className="hidden sm:inline">About</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-8 h-8 rounded-full bg-[#272729] hover:bg-[#3a3a3c] text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Row 2: Frosted Sticky Sub-Nav (52px) */}
      <header className="sticky top-0 z-30 h-[52px] apple-frosted-bar bg-[var(--xf-canvas)]/85 border-b border-black/[0.08] dark:border-white/[0.1] px-4 sm:px-6 flex items-center">
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-[17px] sm:text-[21px] font-semibold tracking-[0.011em] text-[#1d1d1f] dark:text-white truncate">
              {studioMode === 'pdf'
                ? 'Counselling PDF'
                : showOnboarding
                  ? 'Exam Studio'
                  : selectedExam.name}
            </h1>
            {studioMode === 'photo' && !showOnboarding && (
              <span className="hidden md:inline text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">
                {activeCoreLabel}
              </span>
            )}
          </div>

          <div
            role="tablist"
            aria-label="XamFix Studio Mode"
            className="inline-flex items-center gap-1.5 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'photo'}
              onClick={() => setStudioMode('photo')}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-[13px] sm:text-[14px] font-normal active:scale-95 transition-transform cursor-pointer ${
                studioMode === 'photo'
                  ? 'bg-[var(--xf-primary)] text-[var(--xf-on-primary)]'
                  : 'bg-transparent text-[#1d1d1f] dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Photo, Sign &amp; Thumb</span>
              <span className="sm:hidden">Photos</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowTour(true);
                trackXamFixEvent('tour_open', {
                  examId: selectedExam.id,
                  examName: selectedExam.name,
                });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] sm:text-[13px] font-semibold bg-gradient-to-r from-emerald-500 to-teal-500 text-white border border-emerald-300/50 shadow-[0_0_16px_rgba(16,185,129,0.42)] hover:brightness-110 active:scale-95 transition cursor-pointer shrink-0"
              title="Watch 35s walkthrough"
            >
              <PlayCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">35s Tour</span>
              <span className="sm:hidden">Tour</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'pdf'}
              onClick={() => setStudioMode('pdf')}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-[13px] sm:text-[14px] font-normal active:scale-95 transition-transform cursor-pointer ${
                studioMode === 'pdf'
                  ? 'bg-[var(--xf-primary)] text-[var(--xf-on-primary)]'
                  : 'bg-transparent text-[#1d1d1f] dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Counselling PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {studioMode === 'pdf' ? (
          <PdfCounsellingTool
            onDownloaded={(filename, detailLine) => {
              trackXamFixEvent('pdf_download', {
                examId: 'counselling-pdf',
                examName: 'Counselling PDF',
                mode: 'pdf',
              });
              setCelebration({
                examName: 'Counselling',
                fileName: filename,
                detailLine,
                isKit: false,
                shareUrl: 'https://xamfix.pages.dev/?mode=pdf',
              });
            }}
          />
        ) : showOnboarding ? (
          <OnboardingPicker
            selectedCoreId={onboardingCore}
            onSelectCore={(coreId) => {
              if (coreId === 'research-funding') window.location.assign('/research-funding/');
              else setOnboardingCore(coreId);
            }}
            onBackToCores={() => setOnboardingCore(null)}
            onSelectExam={(coreId, examId) => handleSelectExam(examId, coreId)}
            canDismiss={hasCompletedSetup}
            onDismiss={() => setShowOnboarding(false)}
            onWatchTour={() => setShowTour(true)}
          />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
          <div className="lg:col-span-9 space-y-6">
            {/* Compact Core -> Exam Context Utility Card */}
            <div className="bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[14px] min-w-0">
                <span className="text-[var(--xf-accent)] font-semibold">
                  {activeCoreLabel}
                </span>
                <span className="text-[#7a7a7a]">/</span>
                <span className="font-semibold text-[#1d1d1f] dark:text-white truncate">
                  {selectedExam.name}
                </span>
                <span className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] hidden sm:inline">
                  ({selectedExam.body})
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-normal bg-[var(--xf-subtle)] hover:opacity-85 border border-[#e0e0e0] dark:border-white/15 text-[var(--xf-accent)] active:scale-95 transition-transform cursor-pointer"
                  title="Copy direct exam link to share in WhatsApp/Telegram"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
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
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-normal bg-[var(--xf-primary)] hover:bg-[var(--xf-primary-hover)] text-[var(--xf-on-primary)] active:scale-95 transition-transform cursor-pointer"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  Change
                </button>
              </div>
            </div>

            {/* Exam Header & Document Slot Switcher */}
            <div className="bg-[var(--xf-card)] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-5 sm:p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#f0f0f0] dark:border-white/10">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.374px] text-[#1d1d1f] dark:text-white">
                      {selectedExam.name}
                    </h2>
                    <span className="text-[12px] font-normal px-2.5 py-0.5 rounded-full bg-[var(--xf-chip)] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/15">
                      {selectedExam.body}
                    </span>
                    <span className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc]">
                      {selectedExam.cycleNote}
                    </span>
                  </div>
                  <p className="text-[14px] text-[#7a7a7a] dark:text-[#cccccc] mt-1">
                    {selectedExam.fullName}
                  </p>
                  {selectedExam.sourceLinks && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[12px]">
                      {selectedExam.sourceLinks.map((source) => (
                        <a
                          key={source.url}
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--xf-accent)] underline underline-offset-2"
                        >
                          {source.label}
                        </a>
                      ))}
                    </div>
                  )}
                  {selectedExam.applicationHelp && (
                    <p className="mt-2 text-[12px] leading-relaxed text-[#7a7a7a] dark:text-[#cccccc]">
                      {selectedExam.applicationHelp}{' '}
                      <a href="?mode=pdf" target="_blank" rel="noopener noreferrer" className="text-[var(--xf-accent)] underline underline-offset-2">
                        Open PDF tool
                      </a>
                    </p>
                  )}
                </div>

                {!currentSource && (
                  <button
                    type="button"
                    onClick={handleLoadDemoSample}
                    className="self-start md:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-normal bg-transparent text-[var(--xf-accent)] border border-[var(--xf-accent)] active:scale-95 transition-transform cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load Demo {activeSlot.shortLabel}
                  </button>
                )}
              </div>

              {/* Configurator Slot Pills */}
              <div className="pt-4 flex flex-wrap gap-2.5">
                {selectedExam.slots.map((slot) => {
                  const isActive = slot.id === activeSlot.id;
                  const saved = currentExamKitItems.some((i) => i.slotId === slot.id);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => handleSelectSlot(slot.id)}
                      className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full text-left active:scale-95 transition-transform cursor-pointer ${
                        isActive
                          ? 'bg-[var(--xf-chip)] text-[#1d1d1f] dark:text-white border-2 border-[var(--xf-focus)]'
                          : 'bg-[var(--xf-subtle)] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/15 hover:border-[var(--xf-focus)]/60'
                      }`}
                    >
                      <span className={isActive ? 'text-[var(--xf-accent)]' : 'text-[#7a7a7a] dark:text-[#cccccc]'}>
                        {KIND_ICON[slot.kind]}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-semibold">{slot.label}</span>
                          {saved && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--xf-accent)]" />
                          )}
                        </div>
                        <p className="text-[11px] font-mono-num text-[#7a7a7a] dark:text-[#cccccc]">
                          {slot.widthPx}×{slot.heightPx}px · {slot.minKB}–{slot.maxKB} KB
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2-Column Editor & Output */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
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
                  processedPreviewUrl={activeResult?.previewUrl ?? null}
                  processedSizeKB={activeResult?.sizeKB ?? null}
                  isProcessing={isProcessing}
                  onRunAiCutout={handleRunAiCutout}
                  onUndoAiCutout={handleUndoAiCutout}
                  hasAiCutout={Boolean(currentSource?.originalImg)}
                  aiCutoutBusy={aiCutoutBusy}
                  aiCutoutError={aiCutoutError}
                />
              </div>

              <div className="xl:col-span-5 xl:sticky xl:top-[68px]">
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

      <footer className="border-t border-[#e0e0e0] dark:border-white/10 bg-[var(--xf-subtle)] py-8 px-4 text-center space-y-2.5">
        <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] tracking-[-0.12px]">
          Zero-stress exam uploads for medicos — built by a proud medico&apos;s husband ❤️
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-[12px]">
          <button
            type="button"
            onClick={() => setShowAbout(true)}
            className="text-[var(--xf-primary)] dark:text-[var(--xf-accent)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)] rounded cursor-pointer"
          >
            About XamFix
          </button>
          <span aria-hidden="true" className="text-[#999999]">·</span>
          <a
            href="https://github.com/xrvnsp/XamFix"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#555555] dark:text-[#cccccc] hover:text-[#1d1d1f] dark:hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xf-focus)] rounded"
          >
            GitHub (xrvnsp/XamFix)
          </a>
        </div>
      </footer>

      <AboutModal
        open={showAbout}
        onClose={() => setShowAbout(false)}
        onWatchTour={() => setShowTour(true)}
      />
      <SuccessModal info={celebration} onClose={() => setCelebration(null)} />
      <Suspense fallback={null}>
        {showTour && <TourModal open={showTour} onClose={() => setShowTour(false)} />}
      </Suspense>
    </div>
  );
}

export default App;
