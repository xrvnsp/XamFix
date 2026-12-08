import React from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import { Magnet } from './reactbits/Magnet';
import { ShinyText } from './reactbits/ShinyText';

interface PrivacyStampProps {
  compact?: boolean;
}

export const PrivacyStamp: React.FC<PrivacyStampProps> = ({ compact = false }) => {
  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-600 to-green-600 text-white border border-emerald-400/70 shadow-sm shadow-emerald-950/20">
        <Magnet strength={0.2} padding={20} className="shrink-0">
          <div className="relative w-10 h-10 rounded-full border-2 border-dashed border-emerald-200 bg-emerald-900/50 flex items-center justify-center -rotate-6 shadow-xs">
            <ShieldCheck className="w-5 h-5 text-emerald-200" />
          </div>
        </Magnet>
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-white">
            100% Browser Processed · Never Saved
          </p>
          <p className="text-[11px] text-emerald-50/95 leading-snug">
            Your photos, signatures &amp; thumbs never touch any server — all resizing runs locally on your device.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center gap-3 text-left">
      <Magnet strength={0.22} padding={24} className="shrink-0">
        <div
          aria-label="Verified Local Processing Seal"
          className="relative w-14 h-14 rounded-full border-2 border-dashed border-emerald-500 bg-emerald-600 text-white flex flex-col items-center justify-center -rotate-12 shadow-sm shadow-emerald-950/25 select-none"
        >
          <Lock className="w-4 h-4 text-emerald-100" />
          <span className="text-[7px] font-extrabold uppercase tracking-tighter text-white mt-0.5">
            NO SERVER
          </span>
        </div>
      </Magnet>
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold uppercase tracking-wider">
          <ShinyText text="Zero-Server Privacy Guarantee" speed={4} />
        </p>
        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
          Your photos are <strong className="text-slate-900 dark:text-white">not saved on any server</strong> — everything is processed locally inside your browser.
        </p>
      </div>
    </div>
  );
};
