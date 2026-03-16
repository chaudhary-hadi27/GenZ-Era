"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  endsAt: string; // ISO date string
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function CountdownTimer({ endsAt }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState(() =>
    Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000))
  );

  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const hours = Math.floor(timeLeft / 3600);
  const mins = Math.floor((timeLeft % 3600) / 60);
  const secs = timeLeft % 60;

  if (timeLeft <= 0) {
    return <span className="text-sm text-muted font-medium">Expired</span>;
  }

  return (
    <div className="flex items-center gap-1">
      {[
        { val: hours, label: "H" },
        { val: mins, label: "M" },
        { val: secs, label: "S" },
      ].map((unit, i) => (
        <span key={unit.label} className="flex items-center gap-1">
          <span className="inline-flex flex-col items-center">
            <span className="bg-brand text-white font-display font-bold text-sm rounded-lg w-9 h-9 flex items-center justify-center tabular-nums">
              {pad(unit.val)}
            </span>
            <span className="text-[9px] text-muted mt-0.5">{unit.label}</span>
          </span>
          {i < 2 && (
            <span className="text-accent font-bold text-base mb-3">:</span>
          )}
        </span>
      ))}
    </div>
  );
}
