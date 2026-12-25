"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AppWindow, X } from "lucide-react";

export interface DockedWindow {
  id: string;
  title: string;
  onRestore: () => void;
  onClose: () => void;
}

interface WindowDockActions {
  minimizeWindow: (win: DockedWindow) => void;
  removeWindow: (id: string) => void;
}

const WindowDockActionsContext = createContext<WindowDockActions | null>(null);

export function useWindowDock() {
  return useContext(WindowDockActionsContext);
}

export function WindowDockProvider({ children }: { children: ReactNode }) {
  const [windows, setWindows] = useState<DockedWindow[]>([]);

  const minimizeWindow = useCallback((win: DockedWindow) => {
    setWindows((prev) => {
      const exists = prev.some((w) => w.id === win.id);
      if (exists) {
        return prev.map((w) => (w.id === win.id ? win : w));
      }
      return [...prev, win];
    });
  }, []);

  const removeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.some((w) => w.id === id) ? prev.filter((w) => w.id !== id) : prev
    );
  }, []);

  // Stable actions reference so consumers (like Modal) never re-trigger effects when `windows` changes
  const actions = useMemo(
    () => ({ minimizeWindow, removeWindow }),
    [minimizeWindow, removeWindow]
  );

  return (
    <WindowDockActionsContext.Provider value={actions}>
      {children}
      {windows.length > 0 && (
        <div
          aria-label="Minimized windows dock"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-2 px-3 py-2 rounded-2xl bg-brand/95 text-white border border-white/15 shadow-2xl backdrop-blur-md max-w-[94vw] overflow-x-auto ubuntu-dock-in"
        >
          {windows.map((w) => (
            <div
              key={w.id}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 rounded-xl pl-2.5 pr-1.5 py-1.5 transition-all duration-200 ubuntu-smooth shrink-0"
            >
              <button
                type="button"
                onClick={() => {
                  removeWindow(w.id);
                  w.onRestore();
                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-white max-w-[160px]"
                title={`Restore ${w.title}`}
              >
                <AppWindow className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="truncate">{w.title}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  removeWindow(w.id);
                  w.onClose();
                }}
                aria-label={`Close ${w.title}`}
                className="w-5 h-5 rounded-md hover:bg-red-500/80 flex items-center justify-center text-white/75 hover:text-white transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </WindowDockActionsContext.Provider>
  );
}
