"use client";

import { useMemo } from "react";
import { buildQrSvgPath, generateQrMatrix } from "../qr-code";

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label: string;
  foreground?: string;
  className?: string;
}

export function QrCodeSvg({
  value,
  size = 196,
  label,
  foreground = "#0F294A",
  className = "",
}: QrCodeSvgProps) {
  const { viewBoxSize, pathData } = useMemo(() => {
    const matrix = generateQrMatrix(value);
    return buildQrSvgPath(matrix, 4);
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={`block max-w-full rounded-xl bg-white ${className}`}
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
      <path d={pathData} fill={foreground} />
    </svg>
  );
}
