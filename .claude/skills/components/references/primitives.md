# UI primitives

Create any of these that do not exist yet, at exactly these paths, before building a screen that needs them. They use only packages already in `package.json` (React, Next.js, Tailwind v4, Zod, React Hook Form, TanStack Query) and pass the repo's ESLint config. If a file already exists, use it; extend it rather than writing a second version.

Mount `QueryProvider` and `ToastProvider` once in the root layout, `app/[locale]/layout.tsx`, around `{children}`.

## Contents

- `shared/components/ui/Button.tsx` — `Button`, `buttonClasses`, `Spinner`
- `shared/components/ui/SubmitButton.tsx` — pending-aware submit
- `shared/components/ui/ConfirmDialog.tsx` — destructive confirmation, typed confirmation
- `shared/components/ui/EmptyState.tsx`
- `shared/components/ui/Skeleton.tsx` — `Skeleton`, `TableSkeleton`
- `shared/components/ui/Field.tsx` — label + control + inline error
- `core/contexts/ToastContext.tsx` — `ToastProvider`, `useToast`
- `core/contexts/QueryProvider.tsx` — TanStack Query client
- `shared/hooks/useUnsavedChanges.ts`
- `shared/hooks/useZodForm.ts` — React Hook Form + Zod

### `shared/components/ui/Button.tsx`

```tsx
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary" | "destructive" | "ghost";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-foreground text-background hover:opacity-90 focus-visible:outline-foreground",
  secondary:
    "border border-black/15 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10 focus-visible:outline-foreground",
  // Semantic red for anything destructive (delete, purge, overwrite).
  destructive:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
  ghost:
    "hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-foreground",
};

/** Use on <Link> too, so links that act as buttons look the same. */
export function buttonClasses(
  variant: ButtonVariant = "primary",
  className = "",
): string {
  return [
    "inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    className,
  ].join(" ");
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`size-4 animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        className="opacity-25"
      />
      <path
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  /** Disables the button and shows a spinner (prevents double submission). */
  pending?: boolean;
};

export function Button({
  variant = "primary",
  pending = false,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={buttonClasses(variant, className)}
      {...rest}
    >
      {pending && <Spinner />}
      {children}
    </button>
  );
}
```

### `shared/components/ui/SubmitButton.tsx`

```tsx
"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "./Button";

type SubmitButtonProps = Omit<ButtonProps, "type"> & {
  /** Label while pending, e.g. "Saving…". */
  pendingLabel?: ReactNode;
};

/**
 * Disabled + spinner as soon as the form submits.
 * With useZodForm pass `pending={form.formState.isSubmitting}`; inside a plain
 * <form action={…}> it reads useFormStatus() by itself.
 */
export function SubmitButton({
  pending,
  pendingLabel,
  children,
  ...rest
}: SubmitButtonProps) {
  const status = useFormStatus();
  const isPending = pending ?? status.pending;
  return (
    <Button type="submit" pending={isPending} {...rest}>
      {isPending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
```

### `shared/components/ui/ConfirmDialog.tsx`

```tsx
"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "./Button";

type ConfirmDialogProps = {
  title: string;
  description: ReactNode;
  /** Verb that names the action: "Delete", "Purge", "Overwrite". Never "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  /** Red confirm button. True for anything that destroys or overwrites data. */
  destructive?: boolean;
  /** Critical data: the user must type this exact text (e.g. the project name) to enable confirm. */
  confirmText?: string;
  /** Disables both buttons and shows a spinner while the action runs. */
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Modal confirmation built on <dialog>: focus is trapped, Esc cancels, Enter confirms.
 * Render it only while needed: `{target && <ConfirmDialog … />}`; it opens on mount.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  confirmText,
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [typed, setTyped] = useState("");
  const titleId = useId();
  const descriptionId = useId();
  const canConfirm =
    !pending && (confirmText === undefined || typed === confirmText);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    // Focus the input for typed confirmation, otherwise the safe default (Cancel).
    (inputRef.current ?? cancelRef.current)?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault(); // we decide when to close
        if (!pending) onCancel();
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
            Type <strong className="font-mono">{confirmText}</strong> to
            confirm.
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

        {/* Same order everywhere: Cancel left, primary action right. */}
        <div className="mt-6 flex justify-end gap-3">
          <Button
            ref={cancelRef}
            variant="secondary"
            onClick={onCancel}
            disabled={pending}
          >
            {cancelLabel}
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
```

### `shared/components/ui/EmptyState.tsx`

```tsx
import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: ReactNode;
  /** The next step, e.g. a "Create post" link styled with buttonClasses(). */
  action?: ReactNode;
  icon?: ReactNode;
};

/** Shown instead of an empty list or table. */
export function EmptyState({
  title,
  description,
  action,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-black/15 px-6 py-12 text-center dark:border-white/15">
      <div className="text-black/40 dark:text-white/40" aria-hidden="true">
        {icon ?? (
          <svg
            className="size-10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              d="M3 13h4l2 3h6l2-3h4M5 5h14l2 8v6H3v-6l2-8Z"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description && (
        <p className="max-w-sm text-sm text-black/60 dark:text-white/60">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
```

### `shared/components/ui/Skeleton.tsx`

```tsx
/** Placeholder block. Size it like the content it stands for. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-black/10 dark:bg-white/10 ${className}`}
    />
  );
}

export function TableSkeleton({
  rows = 5,
  columns = 3,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div role="status" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex gap-4">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className="h-5 flex-1" />
          ))}
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
```

### `shared/components/ui/Field.tsx`

```tsx
import type { ReactNode } from "react";

type FieldProps = {
  /** Must match the id of the control inside. */
  id: string;
  label: string;
  /** `form.formState.errors.<name>?.message` */
  error?: string;
  hint?: string;
  children: ReactNode;
};

/**
 * Label + control + inline error. Give the control
 * `aria-invalid={!!error}` and `aria-describedby={error ? `${id}-error` : undefined}`.
 */
export function Field({ id, label, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-black/60 dark:text-white/60">{hint}</p>
      ) : null}
    </div>
  );
}
```

### `core/contexts/ToastContext.tsx`

```tsx
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

const SUCCESS_TIMEOUT_MS = 4000; // success: 3–5 s, then gone

type ToastKind = "success" | "error";
type Toast = { id: number; kind: ToastKind; message: string };
type ToastApi = {
  success: (message: string) => void;
  /** Errors stay until dismissed, so the user has time to read the reason and the fix. */
  error: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

/** Mount once in app/layout.tsx around {children}. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (kind: ToastKind, message: string) => {
      const id = ++nextId.current;
      setToasts((current) => [...current, { id, kind, message }]);
      if (kind === "success") setTimeout(() => dismiss(id), SUCCESS_TIMEOUT_MS);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => show("success", m),
      error: (m) => show("error", m),
    }),
    [show],
  );

  return (
    <ToastContext value={api}>
      {children}
      <div className="fixed right-4 bottom-4 z-50 flex w-80 flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.kind === "error" ? "alert" : "status"}
            className={`flex items-start gap-3 rounded-md px-4 py-3 text-sm shadow-lg ${
              toast.kind === "error"
                ? "bg-red-600 text-white"
                : "bg-foreground text-background"
            }`}
          >
            <p className="flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss"
              className="opacity-80 hover:opacity-100"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context)
    throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
```

### `core/contexts/QueryProvider.tsx`

```tsx
"use client";

import {
  environmentManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import type { ReactNode } from "react";

function makeQueryClient() {
  return new QueryClient({
    // Above 0, so data that was just fetched is not fetched again on mount.
    // With the first query, also set `retry` to skip an ApiClientError with status 400–499:
    // the default repeats every error 3 times, so a 401 would show about 7 s late.
    defaultOptions: { queries: { staleTime: 60_000 } },
  });
}

let browserClient: QueryClient | undefined;

/** Server: a new client per request, or one user's data could reach another. Browser: one client. */
function getQueryClient() {
  if (environmentManager.isServer()) return makeQueryClient();
  browserClient ??= makeQueryClient();
  return browserClient;
}

/** Mount once in the root layout around {children}. */
export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
    </QueryClientProvider>
  );
}
```

### `shared/hooks/useUnsavedChanges.ts`

```ts
"use client";

import { useCallback, useEffect } from "react";

const MESSAGE = "You have unsaved changes. Are you sure you want to leave?";

/**
 * Warns before the tab closes or reloads while `isDirty`.
 * App Router has no API to block client-side navigation, so call the returned
 * `confirmLeave` in onClick of in-app links/buttons that leave the form (Cancel, Back).
 */
export function useUnsavedChanges(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const confirmLeave = useCallback(
    (event: { preventDefault: () => void }) => {
      if (isDirty && !window.confirm(MESSAGE)) event.preventDefault();
    },
    [isDirty],
  );

  return { confirmLeave };
}
```

### `shared/hooks/useZodForm.ts`

```ts
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
} from "react-hook-form";
import type { z } from "zod";
import type { FieldErrors } from "@/shared/types/api";

type ZodFormOptions<Input extends FieldValues> = {
  /** Give every text field `""`, not undefined, or `isDirty` is wrong. An empty number is undefined. */
  defaultValues: DefaultValues<Input>;
  /**
   * Turns a Zod issue into translated text, e.g. "At most 200 characters" from `issue.maximum`.
   * A message written in the schema wins over this one, so schemas carry none.
   */
  errorMessage: z.core.$ZodErrorMap;
};

/**
 * React Hook Form with the Zod schema the server uses: a field is checked on blur,
 * then on every change once it has been touched. `handleSubmit` focuses the first invalid
 * field. Send the server `form.getValues()`, not the parsed values `handleSubmit` passes:
 * the server parses again, and a schema that changes a type rejects its own output.
 */
export function useZodForm<Input extends FieldValues, Output>(
  schema: z.ZodType<Output, Input>,
  { defaultValues, errorMessage }: ZodFormOptions<Input>,
) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema, { error: errorMessage }),
    mode: "onTouched",
    defaultValues,
  });

  /** Shows `error.fieldErrors` of a failed ActionResult under the matching fields. */
  function setServerErrors(fieldErrors: FieldErrors = {}) {
    for (const [name, messages] of Object.entries(fieldErrors)) {
      if (messages?.length) {
        form.setError(name as Path<Input>, {
          type: "server",
          message: messages[0],
        });
      }
    }
  }

  return { ...form, setServerErrors };
}
```
