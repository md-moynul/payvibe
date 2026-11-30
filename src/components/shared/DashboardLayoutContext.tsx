"use client";

import React, {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
} from "react";

interface IDashboardLayoutContext {
  isCollapsed: boolean;
  setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  toggleCollapse: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;
}

const DashboardLayoutContext = createContext<IDashboardLayoutContext>({
  isCollapsed: false,
  setIsCollapsed: () => {},
  toggleCollapse: () => {},
  isMobileOpen: false,
  setIsMobileOpen: () => {},
  toggleMobileMenu: () => {},
  closeMobileMenu: () => {},
});

export const useDashboardLayout = () => useContext(DashboardLayoutContext);

const COLLAPSED_STORAGE_KEY = "payvibe_sidebar_collapsed";

let sidebarListeners: Array<() => void> = [];

function emitSidebarChange() {
  for (const listener of sidebarListeners) {
    listener();
  }
}

const subscribeSidebar = (listener: () => void) => {
  sidebarListeners.push(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === COLLAPSED_STORAGE_KEY) {
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    sidebarListeners = sidebarListeners.filter((l) => l !== listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
};

const getSidebarSnapshot = (): boolean => {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(COLLAPSED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

const getSidebarServerSnapshot = (): boolean => false;

export const DashboardLayoutProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const isCollapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );

  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  const toggleCollapse = () => {
    try {
      const next = !getSidebarSnapshot();
      localStorage.setItem(COLLAPSED_STORAGE_KEY, String(next));
    } catch {
      // Safe fallback
    }
    emitSidebarChange();
  };

  const setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>> = (
    value,
  ) => {
    try {
      const current = getSidebarSnapshot();
      const next = typeof value === "function" ? value(current) : value;
      localStorage.setItem(COLLAPSED_STORAGE_KEY, String(next));
    } catch {
      // Safe fallback
    }
    emitSidebarChange();
  };

  const toggleMobileMenu = () => setIsMobileOpen((prev) => !prev);
  const closeMobileMenu = () => setIsMobileOpen(false);

  return (
    <DashboardLayoutContext.Provider
      value={{
        isCollapsed,
        setIsCollapsed,
        toggleCollapse,
        isMobileOpen,
        setIsMobileOpen,
        toggleMobileMenu,
        closeMobileMenu,
      }}
    >
      {children}
    </DashboardLayoutContext.Provider>
  );
};

export default DashboardLayoutProvider;
