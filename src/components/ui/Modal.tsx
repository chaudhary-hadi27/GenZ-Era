"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWindowDock } from "./WindowDockContext";

const EMPTY_SUBSCRIBE = () => () => {};

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  minimizable?: boolean;
}

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  minimizable = true,
}: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const windowId = useId();
  const dock = useWindowDock();
  const mounted = useSyncExternalStore(EMPTY_SUBSCRIBE, () => true, () => false);
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) {
      setMinimized(false);
      setMaximized(false);
    }
  }

  const canMinimize = Boolean(dock && minimizable && title);
  const visible = isOpen && !minimized;

  // Remove from dock only when transitioning from open -> closed
  const wasOpenRef = useRef(isOpen);
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      dock?.removeWindow(windowId);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, dock, windowId]);

  const handleMinimize = () => {
    if (!canMinimize || !dock || !title) {
      onClose();
      return;
    }
    setMinimized(true);
    dock.minimizeWindow({
      id: windowId,
      title,
      onRestore: () => setMinimized(false),
      onClose: () => {
        setMinimized(false);
        onClose();
      },
    });
  };

  // Close/minimize on Escape
  useEffect(() => {
    if (!visible) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [visible, onClose]);

  // Lock body scroll only while modal is visibly open
  useEffect(() => {
    document.body.style.overflow = visible ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [visible]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 overlay transition-opacity duration-200 ubuntu-smooth",
        minimized ? "pointer-events-none opacity-0 invisible" : "opacity-100 visible"
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (canMinimize) {
            handleMinimize();
          } else {
            onClose();
          }
        }
      }}
      role="dialog"
      aria-modal={!minimized}
      aria-hidden={minimized}
    >
      <div
        ref={ref}
        className={cn(
          "w-full bg-surface shadow-2xl border border-border flex flex-col ubuntu-window-in transition-[max-width,height,border-radius] duration-250 ubuntu-smooth",
          maximized
            ? "max-w-[96vw] h-[92dvh] rounded-2xl"
            : cn("max-h-[90dvh] rounded-2xl", sizeClasses[size])
        )}
      >
        {/* Header with Shared Window Controls (Minimize, Maximize/Restore, Close) */}
        {title && (
          <div className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border gap-3">
            <h2 className="text-base sm:text-lg font-bold text-brand truncate">
              {title}
            </h2>
            <div className="flex items-center gap-1.5 shrink-0">
              {canMinimize && (
                <button
                  type="button"
                  onClick={handleMinimize}
                  title="Minimize to bottom dock"
                  aria-label="Minimize window"
                  className="w-7 h-7 rounded-lg bg-glass border border-border/70 flex items-center justify-center text-muted hover:text-amber-600 hover:border-amber-400/50 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setMaximized((m) => !m)}
                title={maximized ? "Restore size" : "Maximize window"}
                aria-label={maximized ? "Restore window" : "Maximize window"}
                className="w-7 h-7 rounded-lg bg-glass border border-border/70 flex items-center justify-center text-muted hover:text-accent hover:border-accent/50 transition-colors"
              >
                {maximized ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                title="Close"
                aria-label="Close"
                className="w-7 h-7 rounded-lg bg-glass border border-border/70 flex items-center justify-center text-muted hover:bg-danger/10 hover:text-danger hover:border-danger/40 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        <div
          data-modal-scroll
          className="relative flex-1 min-h-0 overflow-y-auto p-4 sm:p-6"
        >
          {!title && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-glass"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
