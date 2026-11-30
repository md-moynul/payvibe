"use client";

import React, { useState } from "react";
import Image from "next/image";
import { IPayVibeLogoProps } from "@/types/brand.type";
import { useTheme } from "@/components/theme/ThemeProvider";

/**
 * PayVibeLogo Component
 *
 * Displays the theme-aware PayVibe logo mark alongside the "PayVibe" wordmark
 * (unless `isIconOnly` is true) in a vertically centered horizontal flex layout:
 * - Light mode: /logos/Light%20Mode.png
 * - Dark mode:  /logos/dark%20mode.png
 */
export const PayVibeLogo: React.FC<IPayVibeLogoProps> = ({
  variant = "full-color",
  isIconOnly = false,
  width,
  height,
  className = "",
  alt = "PayVibe - Bank Smart. Live Better.",
  onClick,
  priority = false,
}) => {
  const { resolvedTheme } = useTheme();
  const [loadFailed, setLoadFailed] = useState(false);

  const defaultSize = isIconOnly ? 34 : 36;
  const resolvedHeight = height ?? defaultSize;
  const numericHeight = typeof resolvedHeight === "number" ? resolvedHeight : 36;
  const resolvedWidth = width ?? numericHeight;
  const numericWidth = typeof resolvedWidth === "number" ? resolvedWidth : 36;

  let assetSrc =
    resolvedTheme === "dark"
      ? "/logos/dark%20mode.png"
      : "/logos/Light%20Mode.png";

  if (variant === "light") {
    assetSrc = "/logos/Light%20Mode.png";
  } else if (variant === "dark") {
    assetSrc = "/logos/dark%20mode.png";
  } else if (variant === "monochrome") {
    assetSrc = "/logos/Monochrome%20(Black).png";
  }

  return (
    <div
      className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}
      onClick={onClick}
    >
      {!loadFailed && (
        <Image
          src={assetSrc}
          alt={isIconOnly ? alt : "PayVibe logo"}
          width={numericWidth}
          height={numericHeight}
          className="w-auto object-contain shrink-0"
          style={{
            height:
              typeof resolvedHeight === "number"
                ? `${resolvedHeight}px`
                : resolvedHeight,
          }}
          priority={priority}
          unoptimized
          onError={() => setLoadFailed(true)}
        />
      )}

      {!isIconOnly && (
        <span className="font-sans font-extrabold text-[20px] sm:text-[22px] leading-none tracking-tight text-[var(--primary)] select-none">
          PayVibe
        </span>
      )}
    </div>
  );
};

export default PayVibeLogo;
