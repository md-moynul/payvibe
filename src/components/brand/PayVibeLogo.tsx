"use client";

import React, { useState } from "react";
import Image from "next/image";
import { IPayVibeLogoProps, TLogoVariant } from "@/types/brand.type";

const LOGO_PATHS: Record<TLogoVariant, { full: string; icon: string }> = {
  "full-color": {
    full: "/branding/logo-full-color.svg",
    icon: "/branding/logo-icon.svg",
  },
  light: {
    full: "/branding/logo-light.svg",
    icon: "/branding/logo-icon.svg",
  },
  dark: {
    full: "/branding/logo-dark.svg",
    icon: "/branding/logo-icon.svg",
  },
  monochrome: {
    full: "/branding/logo-monochrome.svg",
    icon: "/branding/logo-icon.svg",
  },
};

/**
 * PayVibeLogo Component
 *
 * Implements official PayVibe branding with strict preservation of provided vector geometry.
 *
 * Features:
 * - 4 variants: full-color (default), light, dark, monochrome
 * - Custom HEX coloring for monochrome via non-destructive CSS vector mask
 * - Icon-only or full wordmark modes
 * - Responsive sizing & custom dimensions
 * - Safe typography fallback while awaiting user-provided SVG assets
 *
 * Note: Under strict branding rules, no substitute logos are invented.
 */
export const PayVibeLogo: React.FC<IPayVibeLogoProps> = ({
  variant = "full-color",
  isIconOnly = false,
  color,
  width,
  height,
  className = "",
  alt = "PayVibe - Bank Smart. Live Better.",
  onClick,
  priority = false,
}) => {
  const [loadFailed, setLoadFailed] = useState(false);

  // Default dimensions if none provided
  const defaultWidth = isIconOnly ? 36 : 140;
  const defaultHeight = isIconOnly ? 36 : 40;

  const resolvedWidth = width ?? defaultWidth;
  const resolvedHeight = height ?? defaultHeight;

  // Resolve vector path
  const assetSrc = isIconOnly
    ? LOGO_PATHS[variant].icon
    : LOGO_PATHS[variant].full;

  // Custom Monochrome recoloring via CSS Mask: preserves 100% original geometry
  const isCustomMonochrome = variant === "monochrome" && Boolean(color);

  if (loadFailed) {
    return (
      <div
        className={`inline-flex items-center justify-center font-bold tracking-tight text-[var(--brand-primary)] ${className}`}
        style={{
          width: typeof resolvedWidth === "number" ? `${resolvedWidth}px` : resolvedWidth,
          height: typeof resolvedHeight === "number" ? `${resolvedHeight}px` : resolvedHeight,
        }}
        onClick={onClick}
        role="img"
        aria-label={alt}
      >
        {isIconOnly ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-xs font-black tracking-tight text-[var(--primary)] select-none">
            PV
          </span>
        ) : (
          <span className="text-lg font-black tracking-tighter">PayVibe</span>
        )}
      </div>
    );
  }

  if (isCustomMonochrome) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`inline-block shrink-0 transition-colors ${className}`}
        style={{
          width: typeof resolvedWidth === "number" ? `${resolvedWidth}px` : resolvedWidth,
          height: typeof resolvedHeight === "number" ? `${resolvedHeight}px` : resolvedHeight,
          backgroundColor: color,
          WebkitMaskImage: `url("${assetSrc}")`,
          WebkitMaskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          WebkitMaskSize: "contain",
          maskImage: `url("${assetSrc}")`,
          maskRepeat: "no-repeat",
          maskPosition: "center",
          maskSize: "contain",
        }}
        onClick={onClick}
      />
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{
        width: typeof resolvedWidth === "number" ? `${resolvedWidth}px` : resolvedWidth,
        height: typeof resolvedHeight === "number" ? `${resolvedHeight}px` : resolvedHeight,
      }}
      onClick={onClick}
    >
      <Image
        src={assetSrc}
        alt={alt}
        fill
        className="object-contain"
        priority={priority}
        unoptimized
        onError={() => setLoadFailed(true)}
      />
    </div>
  );
};

export default PayVibeLogo;
