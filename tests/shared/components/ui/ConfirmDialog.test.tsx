import { act, fireEvent, screen } from "@testing-library/react";
import { Activity, type ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import messages from "@/core/i18n/messages/vi.json";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { renderUi } from "@/tests/support/render";

function renderDialog(props: Partial<ComponentProps<typeof ConfirmDialog>>) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  const view = renderUi(
    <ConfirmDialog
      title="Delete topic"
      description="This cannot be undone."
      confirmLabel="Delete"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { ...view, onConfirm, onCancel };
}

const dialog = () =>
  screen.getByRole<HTMLDialogElement>("dialog", { name: "Delete topic" });
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>("button", { name });

describe("ConfirmDialog", () => {
  it("opens with the focus on cancel, the safe choice", () => {
    renderDialog({});
    expect(dialog().open).toBe(true);
    expect(document.activeElement).toBe(button(messages.Common.cancel));
  });

  it("confirms or cancels with its two buttons", async () => {
    const { user, onConfirm, onCancel } = renderDialog({ cancelLabel: "Keep" });

    await user.click(button("Delete"));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(button("Keep"));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("confirms only after the exact text is typed", async () => {
    const { user, onConfirm } = renderDialog({ confirmText: "Topik" });
    const input = screen.getByRole("textbox");
    expect(document.activeElement).toBe(input);

    await user.type(input, "topik{Enter}");
    expect(button("Delete").disabled).toBe(true);
    // Enter in the box submits the form even when no button allows it.
    fireEvent.submit(input);
    expect(onConfirm).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "Topik{Enter}");
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("asks its parent to close on Esc instead of closing itself", () => {
    const { onCancel } = renderDialog({});
    const allowed = fireEvent(
      dialog(),
      new Event("cancel", { cancelable: true }),
    );
    expect(allowed).toBe(false);
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("tells its parent when the browser closes it anyway", () => {
    const { onCancel } = renderDialog({});
    act(() => dialog().close());
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("cannot be left or confirmed again while pending", async () => {
    const { user, onConfirm, onCancel } = renderDialog({ pending: true });

    await user.click(button("Delete"));
    await user.click(button(messages.Common.cancel));
    fireEvent(dialog(), new Event("cancel", { cancelable: true }));
    act(() => dialog().close());

    expect(dialog().open).toBe(true);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("does not report a cancel when Next.js hides its page", () => {
    const onCancel = vi.fn();
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <ConfirmDialog
          title="Delete topic"
          description="This cannot be undone."
          confirmLabel="Delete"
          onConfirm={vi.fn()}
          onCancel={onCancel}
        />
      </Activity>
    );
    const { rerender } = renderUi(page("visible"));
    const element = dialog();

    rerender(page("hidden"));
    expect(element.open).toBe(false);
    expect(onCancel).not.toHaveBeenCalled();
  });
});
