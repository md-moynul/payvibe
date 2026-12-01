"use client";

import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "./ThemeProvider";

interface IThemeToggleProps {
  className?: string;
  size?: "sm" | "md";
}

export const ThemeToggle: React.FC<IThemeToggleProps> = ({
  className = "",
  size = "md",
}) => {
  const { resolvedTheme, toggleTheme, mounted } = useTheme();

  const isDark = mounted && resolvedTheme === "dark";
  const btnSize = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  const iconSize = size === "sm" ? "h-4 w-4" : "h-4.5 w-4.5";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`relative inline-flex items-center justify-center rounded-lg border border-(--border) bg-(--surface) text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary) transition-all cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:border-(--primary)/40 ${btnSize} ${className}`}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? (
        <Sun className={`${iconSize} text-amber-400 transition-transform hover:rotate-45`} />
      ) : (
        <Moon className={`${iconSize} text-(--primary) transition-transform hover:-rotate-12`} />
      )}
    </button>
  );
};

export default ThemeToggle;
