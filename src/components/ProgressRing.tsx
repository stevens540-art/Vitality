"use client";

export function ProgressRing({
  value,
  max,
  label,
  sublabel,
  size = 132,
  stroke = 10,
  color = "var(--leaf)",
}: {
  value: number;
  max: number;
  label: string;
  sublabel?: string;
  size?: number;
  stroke?: number;
  color?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.min(value / max, 1) : 0;
  const offset = circumference * (1 - pct);

  return (
    <div className="relative inline-flex flex-col items-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(20,36,28,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="progress-ring"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="brand-font text-2xl text-[var(--ink)]">{Math.round(value)}</span>
        <span className="text-[11px] uppercase tracking-wide text-[var(--ink-soft)]">{label}</span>
        {sublabel ? <span className="text-[10px] text-[var(--ink-soft)]">{sublabel}</span> : null}
      </div>
    </div>
  );
}
