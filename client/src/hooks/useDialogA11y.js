import { useEffect, useRef } from "react";

export function useDialogA11y(dialogRef, { open, onClose, initialFocusRef }) {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const returnFocusTarget = document.activeElement;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => {
      const firstFocusable = dialogRef.current?.querySelector(
        'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      (initialFocusRef?.current ?? firstFocusable)?.focus();
    });

    function handleKeyDown(event) {
      const actionSheet = document.querySelector(".action-sheet");
      if (actionSheet && dialogRef.current !== actionSheet) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const selector = 'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), a[href], [tabindex]:not([tabindex="-1"])';
      const dialog = dialogRef.current;
      const mainFocusable = Array.from(dialog?.querySelectorAll(selector) ?? []);
      const portalRoots = dialog?.id
        ? Array.from(document.querySelectorAll(`[data-dialog-focus-scope="${dialog.id}"]`))
        : [];
      const portalFocusable = portalRoots.flatMap((root) => Array.from(root.querySelectorAll(selector)));
      const focusable = [...mainFocusable, ...portalFocusable];
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const portalRoot = event.target.closest?.("[data-dialog-focus-scope]");
      if (portalRoot && portalRoots.includes(portalRoot)) {
        const currentPortalFocusable = Array.from(portalRoot.querySelectorAll(selector));
        if (event.shiftKey && event.target === currentPortalFocusable[0] && mainFocusable.length) {
          event.preventDefault();
          mainFocusable[mainFocusable.length - 1].focus();
          return;
        }
        if (!event.shiftKey && event.target === currentPortalFocusable[currentPortalFocusable.length - 1] && mainFocusable.length) {
          event.preventDefault();
          mainFocusable[0].focus();
          return;
        }
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      requestAnimationFrame(() => {
        if (returnFocusTarget?.isConnected) returnFocusTarget.focus();
      });
    };
  }, [dialogRef, initialFocusRef, open]);
}
