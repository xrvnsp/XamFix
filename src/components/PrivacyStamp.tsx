import React from 'react';
import { ShieldCheck, Lock } from 'lucide-react';

interface PrivacyStampProps {
  compact?: boolean;
}

export const PrivacyStamp: React.FC<PrivacyStampProps> = ({ compact = false }) => {
  if (compact) {
    return (
      <div className="flex items-start gap-3 px-4 py-3 rounded-[18px] bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/10">
        <div className="w-8 h-8 rounded-full bg-white dark:bg-[#2a2a2c] border border-[#e0e0e0] dark:border-white/15 flex items-center justify-center shrink-0 mt-0.5">
          <ShieldCheck className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold tracking-tight text-[#1d1d1f] dark:text-white">
            100% Browser Processed · Never Saved
          </p>
          <p className="text-[12px] text-[#333333] dark:text-[#cccccc] leading-[1.43] mt-0.5">
            Your photos, signatures &amp; documents stay on your device — zero server uploads.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 pt-4 border-t border-[#f0f0f0] dark:border-white/10 flex items-center justify-center gap-3 text-left">
      <div
        aria-label="Verified Local Processing Seal"
        className="w-11 h-11 rounded-full bg-[#f5f5f7] dark:bg-[#252527] border border-[#e0e0e0] dark:border-white/15 flex flex-col items-center justify-center shrink-0 select-none"
      >
        <Lock className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
        <span className="text-[7px] font-semibold uppercase tracking-tight text-[#333333] dark:text-[#cccccc] mt-0.5">
          LOCAL
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-[#1d1d1f] dark:text-white tracking-tight">
          On-Device Privacy Guarantee
        </p>
        <p className="text-[12px] text-[#7a7a7a] dark:text-[#cccccc] leading-snug mt-0.5">
          Photos are <strong className="font-semibold text-[#1d1d1f] dark:text-white">never saved on any server</strong> — processed locally in your browser.
        </p>
      </div>
    </div>
  );
};
