import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import type { MiniCopy } from './miniI18n';

interface CountdownTimerProps {
  endDate: string;
  copy: MiniCopy;
  compact?: boolean;
  showFlame?: boolean;
}

function getTimeLeft(endDate: string) {
  const diff = Math.max(0, new Date(endDate).getTime() - Date.now());
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const min = Math.floor((diff % 3600000) / 60000);
  const sec = Math.floor((diff % 60000) / 1000);
  return { days, hrs, min, sec };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownTimer({ endDate, copy, compact, showFlame }: CountdownTimerProps) {
  const [time, setTime] = useState(() => getTimeLeft(endDate));

  useEffect(() => {
    setTime(getTimeLeft(endDate));
    const timer = setInterval(() => {
      setTime(getTimeLeft(endDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [endDate]);

  const blocks = [
    { val: pad(time.days), label: copy.days },
    { val: pad(time.hrs), label: copy.hrs },
    { val: pad(time.min), label: copy.min },
    { val: pad(time.sec), label: copy.sec },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-slate-600 dark:text-[#A8C4B6]">
        {showFlame && <Flame className="w-3.5 h-3.5 text-[#F5B71A]" />}
        <span>{copy.timeRemaining}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-center gap-1.5">
        {blocks.map((b, idx) => (
          <div key={b.label} className="contents">
            <div
              className={`rounded-2xl border border-slate-200 dark:border-[#24392C] bg-white/90 dark:bg-[#0D1611]/90 flex flex-col items-center justify-center ${
                compact ? 'py-2.5 px-1' : 'py-2.5 px-2'
              }`}
            >
              <span
                className={`${
                  compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                } font-extrabold font-sans tabular-nums tracking-tight text-amber-600 dark:text-[#F5B71A] leading-none`}
              >
                {b.val}
              </span>
              <span className="mt-1 text-[9px] font-bold tracking-wider text-slate-500 dark:text-[#8E9E96]">
                {b.label}
              </span>
            </div>
            {idx < blocks.length - 1 && (
              <span className="text-lg font-extrabold text-amber-500 dark:text-[#F5B71A] select-none">
                :
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompactCornerCountdown({ endDate, copy }: { endDate: string; copy: MiniCopy }) {
  const [time, setTime] = useState(() => getTimeLeft(endDate));

  useEffect(() => {
    setTime(getTimeLeft(endDate));
    const timer = setInterval(() => {
      setTime(getTimeLeft(endDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [endDate]);

  return (
    <div
      aria-label={copy.timeRemaining}
      className="px-2.5 py-1.5 rounded-xl bg-black/80 backdrop-blur-md border border-[#F5B71A]/40 shadow-lg flex items-center gap-1.5"
    >
      <Flame className="w-3.5 h-3.5 text-[#F5B71A] shrink-0" />
      <div className="flex items-baseline gap-1 font-extrabold font-sans tabular-nums text-xs text-[#F5B71A] leading-none">
        <span>
          {pad(time.days)}
          <span className="text-[9px] font-bold text-slate-300 ml-0.5">d</span>
        </span>
        <span className="text-[#F5B71A]/70">:</span>
        <span>
          {pad(time.hrs)}
          <span className="text-[9px] font-bold text-slate-300 ml-0.5">h</span>
        </span>
        <span className="text-[#F5B71A]/70">:</span>
        <span>
          {pad(time.min)}
          <span className="text-[9px] font-bold text-slate-300 ml-0.5">m</span>
        </span>
        <span className="text-[#F5B71A]/70">:</span>
        <span>
          {pad(time.sec)}
          <span className="text-[9px] font-bold text-slate-300 ml-0.5">s</span>
        </span>
      </div>
    </div>
  );
}
