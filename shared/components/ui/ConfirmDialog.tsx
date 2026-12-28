"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "./Button";

type ConfirmDialogProps = {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  confirmText?: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  confirmText,
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const t = useTranslations("Common");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const shownRef = useRef(false);
  const [typed, setTyped] = useState("");
  const titleId = useId();
  const descriptionId = useId();
  const canConfirm =
    !pending && (confirmText === undefined || typed === confirmText);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    shownRef.current = true;
    (inputRef.current ?? cancelRef.current)?.focus();
    return () => {
      shownRef.current = false;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      onClose={(event) => {
        // Chrome still closes the dialog on a second Esc, whatever onCancel prevents, so show it
        // again while pending. shownRef keeps it closed on a page that Next.js has hidden.
        if (event.currentTarget.open || !shownRef.current) return;
        if (pending) event.currentTarget.showModal();
        else onCancel();
      }}
      className="m-auto w-full max-w-md rounded-lg bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canConfirm) onConfirm();
        }}
      >
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div
          id={descriptionId}
          className="mt-2 text-sm text-black/70 dark:text-white/70"
        >
          {description}
        </div>

        {confirmText !== undefined && (
          <label className="mt-4 block text-sm">
            {t.rich("typeToConfirm", {
              text: confirmText,
              strong: (chunks) => (
                <strong className="font-mono">{chunks}</strong>
              ),
            })}
            <input
              ref={inputRef}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="mt-2 block h-10 w-full rounded-md border border-black/20 bg-transparent px-3 dark:border-white/20"
            />
          </label>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <Button
            ref={cancelRef}
            variant="secondary"
            onClick={onCancel}
            disabled={pending}
          >
            {cancelLabel ?? t("cancel")}
          </Button>
          <Button
            type="submit"
            variant={destructive ? "destructive" : "primary"}
            pending={pending}
            disabled={!canConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
