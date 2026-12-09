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
    <div className="max-w-[1068px] mx-auto space-y-6">
      {/* Header & Target KB Configurator */}
      <div className="bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#f0f0f0] dark:border-white/10">
          <div>
            <h2 className="text-[22px] sm:text-[26px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
              Counselling PDF Compressor &amp; JPG-to-PDF
            </h2>
            <p className="text-[14px] text-[#7a7a7a] dark:text-[#cccccc] mt-1">
              Shrink degree, internship, caste &amp; allotment PDFs under MCC (300 KB), MahaCET (500 KB), or KEA limits locally.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#f5f5f7] dark:bg-[#252527] p-1 rounded-full border border-[#e0e0e0] dark:border-white/10 shrink-0 self-start">
            <button
              type="button"
              onClick={() => {
                setSubMode('compress-pdf');
                setResult(null);
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-normal active:scale-95 transition-transform cursor-pointer ${
                subMode === 'compress-pdf'
                  ? 'bg-[#0066cc] text-white'
                  : 'text-[#333333] dark:text-[#cccccc]'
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
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-normal active:scale-95 transition-transform cursor-pointer ${
                subMode === 'images-to-pdf'
                  ? 'bg-[#0066cc] text-white'
                  : 'text-[#333333] dark:text-[#cccccc]'
              }`}
            >
              <Images className="w-3.5 h-3.5" />
              JPG → PDF
            </button>
          </div>
        </div>

        {/* Target KB Configurator Chips + Custom Slider */}
        <div className="pt-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-7 flex flex-wrap gap-2.5">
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
                  className={`px-4 py-2 rounded-full text-left active:scale-95 transition-transform cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#2a2a2c] text-[#1d1d1f] dark:text-white border-2 border-[#0071e3]'
                      : 'bg-[#fafafc] dark:bg-[#252527] text-[#333333] dark:text-[#cccccc] border border-[#e0e0e0] dark:border-white/15 hover:border-[#0066cc]/60'
                  }`}
                >
                  <div className="text-[13px] font-semibold font-mono-num">≤ {p.label}</div>
                  <div className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">{p.note}</div>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-5 p-3.5 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
            <div className="flex justify-between text-[12px] mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1d1d1f] dark:text-white">
                <Gauge className="w-3.5 h-3.5 text-[#0066cc] dark:text-[#2997ff]" />
                Max PDF Size Limit
              </span>
              <span className="font-mono-num font-semibold text-[#0066cc] dark:text-[#2997ff]">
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload / Page List */}
        <div className="lg:col-span-7 bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-6">
          {subMode === 'compress-pdf' ? (
            <div className="space-y-4">
              <div className="border border-dashed border-[#e0e0e0] dark:border-white/15 rounded-[18px] p-7 text-center bg-[#f5f5f7] dark:bg-[#252527]">
                <div className="w-12 h-12 rounded-full bg-white dark:bg-[#2a2a2c] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
                  {pdfFile ? pdfFile.name : 'Upload Certificate PDF to Compress'}
                </h3>
                <p className="text-[14px] text-[#7a7a7a] dark:text-[#cccccc] mt-1.5 leading-[1.43]">
                  {pdfFile
                    ? `Original size: ${(pdfFile.size / 1024).toFixed(1)} KB`
                    : 'Works on multi-page MBBS degrees, internship, domicile, or caste PDFs.'}
                </p>

                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => pdfInputRef.current?.click()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-[14px] font-normal bg-[#0066cc] hover:bg-[#0071e3] text-white active:scale-95 transition-transform cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    {pdfFile ? 'Choose Another PDF' : 'Select PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDemoPdf}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-[14px] font-normal bg-white dark:bg-transparent text-[#0066cc] dark:text-[#2997ff] border border-[#0066cc] dark:border-[#2997ff] active:scale-95 transition-transform cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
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
                  className="w-full py-2.5 px-4 rounded-full text-[14px] font-normal bg-[#fafafc] hover:bg-[#f0f0f3] dark:bg-[#2a2a2c] dark:hover:bg-[#3a3a3c] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15 active:scale-95 transition-transform cursor-pointer disabled:opacity-40"
                >
                  Re-compress to ≤ {targetMaxKB} KB
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.374px]">
                    Combine Certificate Photos → Single PDF
                  </h3>
                  <p className="text-[13px] text-[#7a7a7a] dark:text-[#cccccc] mt-0.5">
                    Add pages (front + back), reorder them, and compress under {targetMaxKB} KB.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => imgsInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-normal bg-[#0066cc] hover:bg-[#0071e3] text-white active:scale-95 transition-transform cursor-pointer"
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
                <label className="block text-[12px] text-[#7a7a7a] dark:text-[#cccccc] mb-1">
                  Output Filename
                </label>
                <input
                  type="text"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  className="w-full px-3.5 py-2 text-[14px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/15 rounded-lg text-[#1d1d1f] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>

              {imageFiles.length === 0 ? (
                <div className="border border-dashed border-[#e0e0e0] dark:border-white/15 rounded-[18px] p-7 text-center text-[13px] text-[#7a7a7a] dark:text-[#cccccc] bg-[#fafafc] dark:bg-[#252527]">
                  Tap <strong className="font-semibold text-[#1d1d1f] dark:text-white">Add Pages</strong> to select JPG/PNG photos of your certificates.
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {imageFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between gap-2 p-3 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#1d1d1f] dark:text-white truncate">
                          Page {idx + 1}: {f.name}
                        </p>
                        <p className="text-[12px] font-mono-num text-[#7a7a7a] dark:text-[#cccccc]">
                          {(f.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 text-[#1d1d1f] dark:text-white disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 1)}
                          disabled={idx === imageFiles.length - 1}
                          className="p-1.5 rounded-lg bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 text-[#1d1d1f] dark:text-white disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="p-1.5 rounded-lg bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 text-[#ff3b30] cursor-pointer"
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
                  className="w-full py-2.5 px-4 rounded-full text-[14px] font-normal bg-[#fafafc] hover:bg-[#f0f0f3] dark:bg-[#2a2a2c] dark:hover:bg-[#3a3a3c] text-[#0066cc] dark:text-[#2997ff] border border-[#e0e0e0] dark:border-white/15 active:scale-95 transition-transform cursor-pointer disabled:opacity-40"
                >
                  Rebuild PDF (≤ {targetMaxKB} KB)
                </button>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 p-3.5 rounded-[11px] bg-[#ff3b30]/10 border border-[#ff3b30]/30 text-[13px] text-[#ff3b30] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Right: PDF Output & Compliance */}
        <div className="lg:col-span-5 bg-white dark:bg-[#272729] border border-[#e0e0e0] dark:border-white/10 rounded-[18px] p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-semibold text-[#1d1d1f] dark:text-white tracking-[-0.224px]">
              PDF Output &amp; Compliance
            </span>
            {result && (
              <span
                className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1 rounded-full ${
                  underLimit
                    ? 'bg-[#0066cc] text-white'
                    : 'bg-[#f5f5f7] dark:bg-[#2a2a2c] text-[#ff9f0a] border border-[#ff9f0a]/40'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="font-mono-num">
                  <CountUp to={result.sizeKB} decimals={1} duration={300} /> KB
                </span>
              </span>
            )}
          </div>

          {isWorking ? (
            <div className="py-12 text-center">
              <div className="w-8 h-8 border-2 border-[#0066cc] dark:border-[#2997ff] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-[13px] text-[#7a7a7a] dark:text-[#cccccc]">
                {statusMsg || 'Processing PDF locally…'}
              </p>
            </div>
          ) : result ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
                  <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">Original</p>
                  <p className="text-[13px] font-semibold font-mono-num text-[#1d1d1f] dark:text-white mt-0.5">
                    {result.originalKB.toFixed(1)} KB
                  </p>
                </div>
                <div className="p-3 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
                  <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">Compressed</p>
                  <p className="text-[13px] font-semibold font-mono-num text-[#0066cc] dark:text-[#2997ff] mt-0.5">
                    {result.sizeKB.toFixed(1)} KB
                  </p>
                </div>
                <div className="p-3 rounded-[11px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
                  <p className="text-[11px] text-[#7a7a7a] dark:text-[#cccccc]">Pages</p>
                  <p className="text-[13px] font-semibold font-mono-num text-[#1d1d1f] dark:text-white mt-0.5">
                    {result.pageCount}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-[13px]">
                <div className="flex justify-between py-1.5 border-b border-[#f0f0f0] dark:border-white/10">
                  <span className="text-[#7a7a7a] dark:text-[#cccccc]">Target Cap</span>
                  <span className="font-semibold text-[#1d1d1f] dark:text-white">
                    {underLimit ? `Pass (≤ ${targetMaxKB} KB)` : `${result.sizeKB.toFixed(1)} KB`}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#7a7a7a] dark:text-[#cccccc]">Output File</span>
                  <span className="font-mono-num text-[#1d1d1f] dark:text-white truncate max-w-[190px]">
                    {result.filename}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-[15px] font-normal bg-[#0066cc] hover:bg-[#0071e3] text-white active:scale-95 transition-transform cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Compressed PDF
              </button>
            </div>
          ) : (
            <div className="py-10 px-4 text-center text-[13px] text-[#7a7a7a] dark:text-[#cccccc] border border-dashed border-[#e0e0e0] dark:border-white/15 rounded-[11px] bg-[#fafafc] dark:bg-[#252527]">
              Upload a PDF or certificate photos to compress under {targetMaxKB} KB.
            </div>
          )}

          <PrivacyStamp compact />
        </div>
      </div>
    </div>
  );
};
