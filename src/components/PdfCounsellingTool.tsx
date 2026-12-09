import React, { useRef, useState } from 'react';
import {
  FileText,
  Upload,
  Download,
  CheckCircle2,
  Sparkles,
  Trash2,
  ArrowUp,
  ArrowDown,
  Images,
  Gauge,
  AlertTriangle,
} from 'lucide-react';
import {
  compressExistingPdf,
  generateDemoCertificatePdf,
  imagesToCompressedPdf,
  type PdfCompressResult,
} from '../utils/pdfProcessor';
import { SpotlightCard } from './reactbits/SpotlightCard';
import { ClickSpark } from './reactbits/ClickSpark';
import { CountUp } from './reactbits/CountUp';
import { PrivacyStamp } from './PrivacyStamp';

interface PdfCounsellingToolProps {
  onDownloaded: (filename: string, detailLine: string) => void;
}

const PDF_PRESETS = [
  { label: '200 KB', kb: 200, note: 'Strict KEA / NEET' },
  { label: '300 KB', kb: 300, note: 'MCC AIQ / TN' },
  { label: '500 KB', kb: 500, note: 'MahaCET / State' },
  { label: '1000 KB', kb: 1000, note: '1 MB Standard' },
];

export const PdfCounsellingTool: React.FC<PdfCounsellingToolProps> = ({ onDownloaded }) => {
  const [subMode, setSubMode] = useState<'compress-pdf' | 'images-to-pdf'>('compress-pdf');
  const [targetMaxKB, setTargetMaxKB] = useState<number>(300);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState<string>('Counselling_Certificate');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isWorking, setIsWorking] = useState<boolean>(false);
  const [result, setResult] = useState<PdfCompressResult | null>(null);

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imgsInputRef = useRef<HTMLInputElement>(null);

  const runPdfCompression = async (fileToCompress: File, maxKB: number) => {
    setIsWorking(true);
    setErrorMsg('');
    setResult(null);
    try {
      const res = await compressExistingPdf(fileToCompress, maxKB, setStatusMsg);
      setResult(res);
      setStatusMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not process PDF file.');
      setStatusMsg('');
    } finally {
      setIsWorking(false);
    }
  };

  const runImagesToPdf = async (files: File[], maxKB: number, name: string) => {
    if (files.length === 0) return;
    setIsWorking(true);
    setErrorMsg('');
    setResult(null);
    try {
      const res = await imagesToCompressedPdf(files, maxKB, name, setStatusMsg);
      setResult(res);
      setStatusMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not build PDF from images.');
      setStatusMsg('');
    } finally {
      setIsWorking(false);
    }
  };

  const handlePickPdf = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const f = files[0];
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please select a valid .pdf document.');
      return;
    }
    setPdfFile(f);
    runPdfCompression(f, targetMaxKB);
  };

  const handlePickImages = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imgs = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imgs.length === 0) return;
    const merged = [...imageFiles, ...imgs];
    setImageFiles(merged);
    runImagesToPdf(merged, targetMaxKB, outputName);
  };

  const handleLoadDemoPdf = async () => {
    const sample = await generateDemoCertificatePdf();
    setSubMode('compress-pdf');
    setPdfFile(sample);
    runPdfCompression(sample, targetMaxKB);
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= imageFiles.length) return;
    const copy = [...imageFiles];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setImageFiles(copy);
    runImagesToPdf(copy, targetMaxKB, outputName);
  };

  const removeImage = (idx: number) => {
    const copy = imageFiles.filter((_, i) => i !== idx);
    setImageFiles(copy);
    if (copy.length > 0) runImagesToPdf(copy, targetMaxKB, outputName);
    else setResult(null);
  };

  const handleDownload = () => {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onDownloaded(
      result.filename,
      `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${result.sizeKB.toFixed(1)} KB (from ${result.originalKB.toFixed(1)} KB)`
    );
  };

  const underLimit = result ? result.sizeKB <= targetMaxKB : false;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Mode & Preset Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Counselling PDF Compressor &amp; JPG-to-PDF
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Shrink MBBS/BDS degree, internship, caste &amp; allotment PDFs under MCC (300 KB), MahaCET (500 KB), or KEA limits — 100% locally.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0 self-start">
            <button
              type="button"
              onClick={() => {
                setSubMode('compress-pdf');
                setResult(null);
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                subMode === 'compress-pdf'
                  ? 'bg-slate-900 text-white dark:bg-teal-600 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Compress PDF
            </button>
            <button
              type="button"
              onClick={() => {
                setSubMode('images-to-pdf');
                setResult(null);
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                subMode === 'images-to-pdf'
                  ? 'bg-slate-900 text-white dark:bg-teal-600 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Images className="w-3.5 h-3.5" />
              JPG → PDF
            </button>
          </div>
        </div>

        {/* Target KB Quick Presets + Custom Slider */}
        <div className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-7 flex flex-wrap gap-2">
            {PDF_PRESETS.map((p) => {
              const active = targetMaxKB === p.kb;
              return (
                <button
                  key={p.kb}
                  type="button"
                  onClick={() => {
                    setTargetMaxKB(p.kb);
                    if (subMode === 'compress-pdf' && pdfFile) runPdfCompression(pdfFile, p.kb);
                    if (subMode === 'images-to-pdf' && imageFiles.length > 0)
                      runImagesToPdf(imageFiles, p.kb, outputName);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white border-teal-500 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold font-mono-num">≤ {p.label}</div>
                  <div
                    className={`text-[10px] ${
                      active ? 'text-teal-100' : 'text-slate-400'
                    }`}
                  >
                    {p.note}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
            <div className="flex justify-between text-[11px] mb-1">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                <Gauge className="w-3.5 h-3.5 text-teal-500" />
                Max PDF Size Limit
              </span>
              <span className="font-mono-num font-bold text-teal-600 dark:text-teal-300">
                {targetMaxKB} KB
              </span>
            </div>
            <input
              type="range"
              min={100}
              max={1500}
              step={25}
              value={targetMaxKB}
              onChange={(e) => setTargetMaxKB(parseInt(e.target.value, 10))}
              onMouseUp={() => {
                if (subMode === 'compress-pdf' && pdfFile) runPdfCompression(pdfFile, targetMaxKB);
                if (subMode === 'images-to-pdf' && imageFiles.length > 0)
                  runImagesToPdf(imageFiles, targetMaxKB, outputName);
              }}
              onTouchEnd={() => {
                if (subMode === 'compress-pdf' && pdfFile) runPdfCompression(pdfFile, targetMaxKB);
                if (subMode === 'images-to-pdf' && imageFiles.length > 0)
                  runImagesToPdf(imageFiles, targetMaxKB, outputName);
              }}
              className="w-full h-1.5 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Main 2-column PDF Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Upload / Page List */}
        <SpotlightCard className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          {subMode === 'compress-pdf' ? (
            <div className="space-y-4">
              <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center bg-slate-50/70 dark:bg-slate-950/50">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-300 border border-teal-100 dark:border-teal-800 flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {pdfFile ? pdfFile.name : 'Upload Certificate PDF to Compress'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {pdfFile
                    ? `Original size: ${(pdfFile.size / 1024).toFixed(1)} KB`
                    : 'Works on multi-page MBBS degrees, internship, domicile, or caste PDFs.'}
                </p>

                <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => pdfInputRef.current?.click()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white shadow-xs transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {pdfFile ? 'Choose Another PDF' : 'Select PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDemoPdf}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-teal-500" />
                    Try Sample Certificate PDF
                  </button>
                </div>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    handlePickPdf(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>

              {pdfFile && (
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => runPdfCompression(pdfFile, targetMaxKB)}
                  className="w-full py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-700 transition cursor-pointer disabled:opacity-50"
                >
                  Re-compress to ≤ {targetMaxKB} KB
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Combine Certificate Photos → Single PDF
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Add multiple pages (front + back), reorder them, and compress under {targetMaxKB} KB.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => imgsInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Add Pages
                </button>
                <input
                  ref={imgsInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handlePickImages(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Output Filename
                </label>
                <input
                  type="text"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              {imageFiles.length === 0 ? (
                <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center text-xs text-slate-400">
                  Click <strong>Add Pages</strong> to select JPG/PNG photos of your certificates.
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {imageFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          Page {idx + 1}: {f.name}
                        </p>
                        <p className="text-[10px] font-mono-num text-slate-500 dark:text-slate-400">
                          {(f.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 1)}
                          disabled={idx === imageFiles.length - 1}
                          className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                          title="Remove page"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {imageFiles.length > 0 && (
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => runImagesToPdf(imageFiles, targetMaxKB, outputName)}
                  className="w-full py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-700 transition cursor-pointer disabled:opacity-50"
                >
                  Rebuild PDF (≤ {targetMaxKB} KB)
                </button>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </SpotlightCard>

        {/* Right: PDF Output & Compliance */}
        <SpotlightCard className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              PDF Output &amp; Compliance
            </span>
            {result && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  underLimit
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                <span className="font-mono-num">
                  <CountUp to={result.sizeKB} decimals={1} duration={300} /> KB
                </span>
              </span>
            )}
          </div>

          {isWorking ? (
            <div className="py-12 text-center">
              <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {statusMsg || 'Processing PDF locally…'}
              </p>
            </div>
          ) : result ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] text-slate-400">Original</p>
                  <p className="text-xs font-bold font-mono-num text-slate-700 dark:text-slate-200 mt-0.5">
                    {result.originalKB.toFixed(1)} KB
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] text-slate-400">Compressed</p>
                  <p className="text-xs font-bold font-mono-num text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {result.sizeKB.toFixed(1)} KB
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] text-slate-400">Pages</p>
                  <p className="text-xs font-bold font-mono-num text-slate-900 dark:text-white mt-0.5">
                    {result.pageCount}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Target Cap</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {underLimit ? `Pass (≤ ${targetMaxKB} KB)` : `${result.sizeKB.toFixed(1)} KB`}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Output File</span>
                  <span className="font-mono-num text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                    {result.filename}
                  </span>
                </div>
              </div>

              <ClickSpark sparkColor="#10b981" sparkRadius={24}>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white shadow-xs transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Compressed PDF
                </button>
              </ClickSpark>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              Upload a PDF or certificate photos to compress under {targetMaxKB} KB.
            </div>
          )}

          <PrivacyStamp compact />
        </SpotlightCard>
      </div>
    </div>
  );
};
