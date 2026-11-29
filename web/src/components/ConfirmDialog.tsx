import { useEffect, useId, useRef } from "react";
import { Button } from "./ui";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Accessible native <dialog> confirmation replacing browser window.confirm(). */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onCancel();
      }}
      className="confirm-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-hairline bg-paper p-0 text-ink shadow-[0_16px_40px_-8px_rgba(15,26,43,0.18)]"
    >
      <div className="space-y-3 p-6">
        <h2 id={titleId} className="text-base font-semibold text-ink">
          {title}
        </h2>
        <p id={messageId} className="text-sm leading-relaxed text-ink-secondary">
          {message}
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-hairline bg-canvas px-6 py-3.5">
        <Button variant="secondary" size="sm" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button
          variant={destructive ? "danger" : "primary"}
          size="sm"
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
