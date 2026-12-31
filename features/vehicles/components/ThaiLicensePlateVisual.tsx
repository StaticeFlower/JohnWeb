interface ThaiLicensePlateVisualProps {
  plateNumber: string;
  province: string;
  size?: "sm" | "md" | "lg";
  muted?: boolean;
}

export function ThaiLicensePlateVisual({
  plateNumber,
  province,
  size = "md",
  muted = false,
}: ThaiLicensePlateVisualProps) {
  const containerClasses =
    size === "sm"
      ? "min-w-[132px] px-3 py-2"
      : size === "lg"
        ? "min-w-[200px] px-5 py-3"
        : "min-w-[164px] px-4 py-2.5";

  const plateTextClasses =
    size === "sm"
      ? "text-base tracking-wide"
      : size === "lg"
        ? "text-2xl tracking-wider"
        : "text-xl tracking-wide";

  const provinceTextClasses =
    size === "sm"
      ? "text-[11px]"
      : size === "lg"
        ? "text-xs"
        : "text-[11px]";

  return (
    <div
      className={`relative inline-flex shrink-0 flex-col items-center justify-center rounded-xl border-2 border-[#0F294A] bg-white shadow-2xs select-none ${containerClasses} ${
        muted ? "opacity-65" : ""
      }`}
    >
      {/* Subtle inner plate embossing border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] rounded-lg border border-[#CBD5E1]/70"
      />
      {/* Top plate mounting rivets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 top-2 h-1.5 w-1.5 rounded-full bg-[#CBD5E1]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-2 h-1.5 w-1.5 rounded-full bg-[#CBD5E1]"
      />

      <span
        className={`relative z-10 font-bold leading-tight tabular-nums text-[#0F294A] whitespace-nowrap ${plateTextClasses}`}
      >
        {plateNumber}
      </span>
      <span
        className={`relative z-10 mt-0.5 max-w-[180px] truncate font-medium text-[#334155] ${provinceTextClasses}`}
      >
        {province}
      </span>
    </div>
  );
}
