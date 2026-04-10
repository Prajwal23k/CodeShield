"use client";

import { useState, useEffect } from "react";

interface DebtClockProps {
  hourlyRate?: number;
  riskScore?: number;
}

export default function DebtClock({ hourlyRate = 75, riskScore = 30 }: DebtClockProps) {
  const [debt, setDebt] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      const costPerSecond = (hourlyRate / 3600) * riskScore / 100;
      setDebt((prev) => prev + costPerSecond);
    }, 1000);

    return () => clearInterval(interval);
  }, [hourlyRate, riskScore]);

  return (
    <div className="glass-card p-6 border-l-4 border-red-500 bg-red-950/20">
      <div className="flex items-center justify-between mb-3">
        <span className="text-white font-medium flex items-center gap-2">
          DEBT CLOCK
        </span>
        <span className="text-xs text-red-400 font-medium animate-pulse bg-red-500/20 px-2 py-1 rounded border border-red-500/30">LIVE</span>
      </div>
      <div className="text-4xl font-bold text-red-500 tracking-tight glow-text-red">
        ${debt.toFixed(2)}
      </div>
      <div className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
        Accumulating continuously based on local risk scores
      </div>
    </div>
  );
}