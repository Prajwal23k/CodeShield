"use client";

interface TimeBombDialProps {
  value: number;
  max?: number;
}

export default function TimeBombDial({ value = 75, max = 100 }: TimeBombDialProps) {
  const percentage = Math.min(value / max, 1);
  const angle = percentage * 180 - 90;
  const rotation = `rotate(${angle} 50 50)`;

  const getColor = () => {
    if (percentage < 0.3) return "#22c55e";
    if (percentage < 0.6) return "#eab308";
    if (percentage < 0.8) return "#f97316";
    return "#ef4444";
  };

  return (
    <div className="relative w-[120px] h-[70px] overflow-hidden">
      <svg viewBox="0 0 100 60" className="w-full h-full">
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="8"
        />
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke={getColor()}
          strokeWidth="8"
          strokeDasharray={`${percentage * 126} 126`}
        />
        <circle cx="50" cy="50" r="6" fill="#374151" />
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="18"
          stroke="#374151"
          strokeWidth="3"
          strokeLinecap="round"
          transform={rotation}
        />
      </svg>
      <div className="absolute bottom-0 left-0 right-0 text-center">
        <span className="text-lg font-bold" style={{ color: getColor() }}>
          {value.toFixed(0)}
        </span>
        <span className="text-xs text-gray-500">/100</span>
      </div>
    </div>
  );
}