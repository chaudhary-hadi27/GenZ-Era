"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SmartDropdownOption {
  value: string;
  label: string;
}

interface SmartDropdownProps {
  value: string;
  options: SmartDropdownOption[];
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}

/**
 * Smart drop-up / drop-down selector that auto-flips upward when near the viewport bottom,
 * animated with Ubuntu/GNOME smooth cubic-bezier transitions.
 */
export function SmartDropdown({
  value,
  options,
  onChange,
  label,
  className,
}: SmartDropdownProps) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  function toggleOpen() {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setDropUp(spaceBelow < 220 && rect.top > 220);
    }
    setOpen((o) => !o);
  }

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative inline-block", className)}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-label={label || "Select option"}
        className="inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-border bg-card-bg text-xs font-semibold text-text hover:border-accent transition-colors w-full min-w-[130px]"
      >
        <span className="truncate">{selectedOption?.label ?? value}</span>
        {open ? (
          dropUp ? (
            <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-muted shrink-0" />
          )
        ) : dropUp ? (
          <ChevronUp className="w-3.5 h-3.5 text-muted shrink-0" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
        )}
      </button>

      {open && (
        <div
          className={cn(
            "absolute z-50 left-0 min-w-full w-48 rounded-xl border border-border bg-surface shadow-xl py-1 ubuntu-window-in",
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          )}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "w-full text-left px-3 py-2 text-xs font-semibold transition-colors",
                  active
                    ? "bg-accent/10 text-accent"
                    : "text-text hover:bg-glass"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
