import { useRef, useState } from "react";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

export const modalBackdropClass =
  "fixed inset-0 z-[80] grid place-items-center overflow-auto bg-[rgb(3_8_10_/_78%)] p-4";
export const modalSheetBackdropClass = `${modalBackdropClass} max-[600px]:items-stretch max-[600px]:p-0`;
export const modalPanelClass =
  "flex max-h-[min(88dvh,_820px)] w-[min(100%,_560px)] flex-col overflow-hidden rounded-[18px] border border-[#303a3e] bg-[#151c18] shadow-[0_24px_80px_rgb(0_0_0_/_45%)]";
export const modalCompactPanelClass = `${modalPanelClass} w-[min(100%,_420px)]`;
export const modalWidePanelClass = `${modalPanelClass} w-[min(100%,_760px)]`;
export const modalBodyClass =
  "min-h-0 flex-1 overflow-auto overscroll-contain p-4";
export const modalHeaderClass =
  "flex flex-none items-center justify-between gap-3 border-b border-[#252d31] px-4 py-3";
export const modalFooterClass =
  "flex flex-none justify-end gap-2 border-t border-[#252d31] bg-[#151c18] px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]";

const buttonVariants = {
  primary:
    "min-h-12 w-full cursor-pointer rounded-xl border-0 bg-button px-4 font-semibold text-[#f4fff7] transition-[background,transform] duration-[120ms] hover:enabled:bg-button-hover hover:enabled:-translate-y-px focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-3 disabled:cursor-wait disabled:opacity-70",
  secondary:
    "inline-flex min-h-11 cursor-pointer items-center rounded-[10px] border border-[#303a3e] bg-[#1b2327] px-[15px] font-semibold text-ink no-underline hover:border-[#59696c] hover:bg-[#222d31] focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:opacity-60",
  danger:
    "min-h-11 cursor-pointer rounded-[10px] border border-[#923e48] bg-[#8f303c] px-4 font-[inherit] font-semibold text-[#fff5f5] hover:enabled:border-[#b84b58] hover:enabled:bg-[#a83b48] focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:opacity-60",
};

export function Button({ variant = "secondary", className = "", ...props }) {
  return (
    <button
      className={`${buttonVariants[variant]} ${className}`.trim()}
      {...props}
    />
  );
}

export function FormField({ className = "", ...props }) {
  return (
    <div
      className={`form-field grid gap-2 mb-[18px] [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] ${className}`.trim()}
      {...props}
    />
  );
}

export function ModalHeader({ className = "", children }) {
  return (
    <header
      className={`${modalHeaderClass} ${className}`.trim()}
    >
      {children}
    </header>
  );
}

export function ModalFooter({ className = "", children }) {
  return (
    <footer
      className={`${modalFooterClass} ${className}`.trim()}
    >
      {children}
    </footer>
  );
}

export function ModalCloseButton({
  label,
  className = "",
  children = "×",
  ...props
}) {
  return (
    <button
      className={`grid size-11 flex-none cursor-pointer place-items-center rounded-full border border-[#303a3e] bg-transparent text-2xl leading-none text-[#c0cece] hover:bg-[#222d31] hover:text-white disabled:cursor-wait disabled:opacity-60 ${className}`.trim()}
      type="button"
      aria-label={label}
      {...props}
    >
      {children}
    </button>
  );
}

export function ConfirmDialog({ confirmation, onClose }) {
  const [confirmingConfirmation, setConfirmingConfirmation] = useState(null);
  const [confirmationError, setConfirmationError] = useState("");
  const [confirmationInput, setConfirmationInput] = useState({
    confirmation: null,
    text: "",
  });
  const confirmationText =
    confirmationInput.confirmation === confirmation ? confirmationInput.text : "";
  const isConfirming = confirmation != null && confirmingConfirmation === confirmation;
  const cancelRef = useRef(null);
  const dialogRef = useRef(null);
  const isConfirmingRef = useRef(false);

  useDialogA11y(dialogRef, {
    open: Boolean(confirmation),
    onClose: () => {
      if (!isConfirmingRef.current) onClose();
    },
    initialFocusRef: cancelRef,
  });

  if (!confirmation) return null;

  async function confirm() {
    if (isConfirming) return;
    if (
      confirmation.requiredText &&
      confirmationText !== confirmation.requiredText
    ) {
      return;
    }
    setConfirmingConfirmation(confirmation);
    isConfirmingRef.current = true;
    setConfirmationError("");
    try {
      await confirmation.onConfirm();
      onClose();
    } catch (error) {
      setConfirmationError(
        error?.message || "Could not complete this action. Try again.",
      );
    } finally {
      isConfirmingRef.current = false;
      setConfirmingConfirmation(null);
    }
  }

  return (
    <div
      className={modalBackdropClass}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isConfirming) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className={`${modalCompactPanelClass} p-4`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        aria-describedby="confirmation-description"
      >
        <h2 className="m-0 text-lg font-semibold text-ink" id="confirmation-title">{confirmation.title}</h2>
        <p className="mb-0 mt-3 whitespace-pre-line text-sm leading-6 text-muted" id="confirmation-description">{confirmation.description}</p>
        {confirmation.requiredText && (
          <label className="mt-4 grid gap-2 text-sm text-muted">
            <span>Type {confirmation.requiredText} to confirm</span>
            <input
              autoComplete="off"
              className="min-h-11 rounded-xl border border-[#39464a] bg-composer px-3 text-ink outline-none focus:border-focus focus:ring-2 focus:ring-focus/20"
              value={confirmationText}
              onChange={(event) =>
                setConfirmationInput({
                  confirmation,
                  text: event.target.value,
                })
              }
            />
          </label>
        )}
        {confirmationError && (
          <p className="mb-0 mt-4 text-sm text-[#ffaaaa]" role="alert">
            {confirmationError}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button ref={cancelRef} className="min-h-[42px] cursor-pointer rounded-[10px] border border-[#303a3e] bg-[#1b2327] px-[15px] font-semibold text-ink hover:border-[#59696c] hover:bg-[#222d31] disabled:cursor-wait disabled:opacity-70" type="button" disabled={isConfirming} onClick={onClose}>
            Cancel
          </button>
          <Button variant="danger" type="button" disabled={isConfirming || Boolean(confirmation.requiredText && confirmationText !== confirmation.requiredText)} onClick={confirm}>
            {isConfirming ? "Working…" : confirmation.confirmLabel ?? "Confirm"}
          </Button>
        </div>
      </section>
    </div>
  );
}
