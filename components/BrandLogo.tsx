interface BrandLogoProps {
  variant?: "light" | "dark";
  showBadge?: boolean;
  compact?: boolean;
}

export function BrandLogo({
  variant = "light",
  showBadge = false,
  compact = false,
}: BrandLogoProps) {
  const isDark = variant === "dark";

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`relative flex shrink-0 items-center justify-center rounded-xl ${
          compact ? "h-9 w-9" : "h-10 w-10"
        } ${
          isDark
            ? "bg-[#1D4ED8] text-white ring-1 ring-white/20"
            : "bg-[#0F294A] text-white shadow-xs"
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className={compact ? "h-6 w-6" : "h-7 w-7"}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* LPR corner brackets */}
          <path
            d="M6 11V7.5C6 6.67157 6.67157 6 7.5 6H11"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M25 6H28.5C29.3284 6 30 6.67157 30 7.5V11"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M6 25V28.5C6 29.3284 6.67157 30 7.5 30H11"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M25 30H28.5C29.3284 30 30 29.3284 30 28.5V25"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Bold P parking glyph */}
          <path
            d="M13.5 25V11H19.4C22.2 11 24 12.65 24 15.25C24 17.85 22.2 19.5 19.4 19.5H16.6V25H13.5ZM16.6 16.9H19.15C20.35 16.9 21 16.25 21 15.25C21 14.25 20.35 13.6 19.15 13.6H16.6V16.9Z"
            fill="currentColor"
          />
          {/* Live available emerald indicator dot */}
          <circle cx="24.5" cy="24" r="2.75" fill="#10B981" />
        </svg>
      </div>

      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`font-bold tracking-tight whitespace-nowrap ${
            compact ? "text-lg" : "text-xl"
          } ${isDark ? "text-white" : "text-[#0F294A]"}`}
        >
          John Hub
        </span>

        {showBadge ? (
          <span
            className={`hidden xl:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
              isDark
                ? "bg-white/10 text-blue-100 ring-1 ring-white/15"
                : "bg-[#EFF6FF] text-[#1D4ED8] border border-[#DBEAFE]"
            }`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#10B981]"
              aria-hidden="true"
            />
            เว็บแอปจองที่จอด • ไม่ต้องโหลดแอป
          </span>
        ) : null}
      </div>
    </div>
  );
}
