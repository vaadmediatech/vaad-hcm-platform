import { cn } from "@/lib/utils";

interface ProgressRingProps {
  percent: number;
  size?: number;
  stroke?: number;
  /** Text under the percentage (large rings only). */
  caption?: string;
  tone?: "primary" | "success" | "danger";
  className?: string;
}

const tones = {
  primary: "stroke-primary",
  success: "stroke-emerald-500",
  danger: "stroke-red-500",
};

/* Circular progress with the percentage in the middle. */
const ProgressRing = ({ percent, size = 44, stroke = 4, caption, tone = "primary", className }: ProgressRingProps) => {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${value}% complete`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-slate-200" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
          className={cn("transition-[stroke-dashoffset] duration-500", tones[tone])}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className={cn("font-semibold tabular-nums text-foreground", size >= 80 ? "text-xl" : "text-[11px]")}>
          {value}%
        </span>
        {caption && size >= 80 && <span className="mt-1 text-[10px] font-medium text-slate-500">{caption}</span>}
      </span>
    </div>
  );
};

export default ProgressRing;
