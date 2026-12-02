import { useEffect, useCallback } from "react";

/**
 * Registers global keyboard shortcuts.
 * @param {Array<{key: string, ctrl?: boolean, shift?: boolean, action: Function, description?: string}>} shortcuts
 */
export function useKeyboardShortcuts(shortcuts) {
  const handler = useCallback(
    (e) => {
      for (const s of shortcuts) {
        const ctrlMatch = s.ctrl ? (e.ctrlKey || e.metaKey) : true;
        const shiftMatch = s.shift ? e.shiftKey : !e.shiftKey || s.allowShift;
        const keyMatch = e.key.toLowerCase() === s.key.toLowerCase();

        // Don't fire when typing in inputs/textareas (unless explicitly allowed)
        const inInput =
          !s.allowInInput &&
          (e.target.tagName === "INPUT" ||
            e.target.tagName === "TEXTAREA" ||
            e.target.isContentEditable);

        if (ctrlMatch && shiftMatch && keyMatch && !inInput) {
          e.preventDefault();
          s.action(e);
          return;
        }
      }
    },
    [shortcuts]
  );

  useEffect(() => {
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handler]);
}
