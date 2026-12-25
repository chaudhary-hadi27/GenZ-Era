"use client";

import { useEffect } from "react";

const FIELD_SELECTOR =
  'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])';

export function KeyboardNavHandler() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "PageDown" && e.key !== "PageUp") return;

      const activeEl = document.activeElement as HTMLElement | null;
      const isField =
        activeEl &&
        (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT");

      // Inside a form field: PageDown / PageUp jumps to next / previous input
      if (isField) {
        const container =
          activeEl.closest("form") ||
          activeEl.closest('[role="dialog"]') ||
          document.body;
        const fields = Array.from(
          container.querySelectorAll<HTMLElement>(FIELD_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        const idx = fields.indexOf(activeEl);
        if (idx !== -1) {
          e.preventDefault();
          const nextIdx =
            e.key === "PageDown"
              ? Math.min(fields.length - 1, idx + 1)
              : Math.max(0, idx - 1);
          const target = fields[nextIdx];
          if (target && target !== activeEl) {
            target.focus();
            target.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        }
        return;
      }

      // Outside text boxes: smoothly scroll the active modal body, or admin main / window
      const modalScrollers = Array.from(
        document.querySelectorAll<HTMLElement>("[data-modal-scroll]")
      ).filter((el) => el.offsetParent !== null);
      const activeModalScroll = modalScrollers[modalScrollers.length - 1];

      const direction = e.key === "PageDown" ? 1 : -1;

      if (activeModalScroll) {
        e.preventDefault();
        activeModalScroll.scrollBy({
          top: direction * Math.round(activeModalScroll.clientHeight * 0.78),
          behavior: "smooth",
        });
        return;
      }

      const mainEl = document.querySelector<HTMLElement>("main");
      if (mainEl && mainEl.scrollHeight > mainEl.clientHeight + 4) {
        e.preventDefault();
        mainEl.scrollBy({
          top: direction * Math.round(mainEl.clientHeight * 0.78),
          behavior: "smooth",
        });
      } else {
        e.preventDefault();
        window.scrollBy({
          top: direction * Math.round(window.innerHeight * 0.78),
          behavior: "smooth",
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
