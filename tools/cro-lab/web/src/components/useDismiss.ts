import { useEffect, useRef } from "react";

/** Closes a popover on Escape or a press outside the returned ref. */
export function useDismiss<T extends HTMLElement>(
  open: boolean,
  close: () => void,
) {
  const root = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, close]);
  return root;
}
