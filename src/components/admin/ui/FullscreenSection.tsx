"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

const EMPTY_SUBSCRIBE = () => () => {};

interface FullscreenCtxValue {
  isFullscreen: boolean;
  toggle: () => void;
  exit: () => void;
}

const FullscreenCtx = createContext<FullscreenCtxValue | null>(null);

export function RecordsFullscreenProvider({ children }: { children: ReactNode }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggle = useCallback(() => setIsFullscreen((v) => !v), []);
  const exit = useCallback(() => setIsFullscreen(false), []);

  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onEsc);
    };
  }, [isFullscreen]);

  const value = useMemo(
    () => ({ isFullscreen, toggle, exit }),
    [isFullscreen, toggle, exit]
  );

  return <FullscreenCtx.Provider value={value}>{children}</FullscreenCtx.Provider>;
}

export function FullscreenToggleButton({ className }: { className?: string }) {
  const ctx = useContext(FullscreenCtx);
  const isFullscreen = ctx?.isFullscreen ?? false;

  return (
    <button
      type="button"
      onClick={() => ctx?.toggle()}
      title={isFullscreen ? "Restore normal view" : "Maximize to full page"}
      aria-label={isFullscreen ? "Restore normal view" : "Maximize to full page"}
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all shrink-0",
        isFullscreen
          ? "bg-accent text-white border-accent shadow-sm"
          : "bg-surface text-text border-border hover:border-accent hover:text-accent",
        className
      )}
    >
      {isFullscreen ? (
        <>
          <Minimize2 className="w-3.5 h-3.5" />
          <span>Restore</span>
        </>
      ) : (
        <>
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Maximize</span>
        </>
      )}
    </button>
  );
}

export function FullscreenSection({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ctx = useContext(FullscreenCtx);
  const mounted = useSyncExternalStore(EMPTY_SUBSCRIBE, () => true, () => false);
  const isFullscreen = ctx?.isFullscreen ?? false;

  if (isFullscreen && mounted) {
    return createPortal(
      <div
        className={cn(
          "fixed inset-0 z-[95] bg-surface overflow-y-auto p-3 sm:p-6 ubuntu-page-in",
          className
        )}
      >
        {children}
      </div>,
      document.body
    );
  }

  return <div className={className}>{children}</div>;
}

export function LocalFullscreenWrapper({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const mounted = useSyncExternalStore(EMPTY_SUBSCRIBE, () => true, () => false);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!maximized) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMaximized(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onEsc);
    };
  }, [maximized]);

  const content = (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => setMaximized((m) => !m)}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors",
            maximized
              ? "bg-accent text-white border-accent"
              : "bg-surface text-text border-border hover:border-accent hover:text-accent"
          )}
        >
          {maximized ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Restore {title ? title : "View"}</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Maximize {title ? title : "View"}</span>
            </>
          )}
        </button>
      </div>
      {children}
    </div>
  );

  if (maximized && mounted) {
    return createPortal(
      <div className="fixed inset-0 z-[95] bg-surface overflow-y-auto p-4 md:p-6 ubuntu-page-in">
        {content}
      </div>,
      document.body
    );
  }

  return content;
}
