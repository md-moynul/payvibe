export type TLogoVariant = "full-color" | "light" | "dark" | "monochrome";

export interface IPayVibeLogoProps {
  /** Logo variant: "full-color" | "light" | "dark" | "monochrome" */
  variant?: TLogoVariant;
  /** Whether to render icon-only without wordmark (defaults to false) */
  isIconOnly?: boolean;
  /** Custom HEX or CSS color when variant is 'monochrome' (e.g. #635BFF) */
  color?: string;
  /** Custom width in pixels or CSS string */
  width?: number | string;
  /** Custom height in pixels or CSS string */
  height?: number | string;
  /** Additional CSS class names */
  className?: string;
  /** Alt text for accessibility */
  alt?: string;
  /** Click handler if logo is interactive */
  onClick?: () => void;
  /** Priority loading for LCP */
  priority?: boolean;
}

export interface IBrandColorTokens {
  brandPrimary: string;
  brandPrimaryDark: string;
  brandPrimaryLight: string;
  brandDarkNavy: string;
  light: {
    bgApp: string;
    surface: string;
    surfaceSecondary: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    primary: string;
    primaryHover: string;
    primarySoft: string;
    semantic: {
      success: string;
      warning: string;
      error: string;
      info: string;
    };
  };
  dark: {
    bgApp: string;
    surface: string;
    surfaceSecondary: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    primary: string;
    primaryHover: string;
    primarySoft: string;
    semantic: {
      success: string;
      warning: string;
      error: string;
      info: string;
    };
  };
}
