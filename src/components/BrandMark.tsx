interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className = '' }: BrandMarkProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="9" className="fill-indigo-600" />
        <path
          d="M19.5 8.5V18.25C19.5 21.1495 17.1495 23.5 14.25 23.5C12.35 23.5 10.7 22.48 9.8 20.95"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="21.5" cy="9.5" r="2.2" fill="#A5B4FC" />
      </svg>
      {!compact && (
        <span className="font-bold tracking-tight text-slate-900 dark:text-white text-[17px] whitespace-nowrap">
          JANAN AI
        </span>
      )}
    </div>
  );
}
