export function CountdownRing({ left, total, label }: { left: number; total: number; label: string }) {
  return (
    <div role="timer" aria-label={label} className="relative grid size-47.5 place-items-center">
      <svg
        viewBox="0 0 190 190"
        fill="none"
        stroke="currentColor"
        strokeWidth="10"
        className="absolute inset-0 -rotate-90"
        aria-hidden
      >
        <circle cx="95" cy="95" r="88" opacity=".28" />
        <circle
          cx="95"
          cy="95"
          r="88"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${(Math.max(0, left) / total) * 100} 100`}
          className="transition-[stroke-dasharray] duration-500 ease-linear"
        />
      </svg>
      <span className="big text-[4.75rem]">{left}</span>
    </div>
  );
}
