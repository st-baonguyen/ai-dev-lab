import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '@/core/i18n/messages/vi.json';
import { useUnsavedChanges } from '@/shared/hooks/useUnsavedChanges';
import { renderUi } from '@/tests/support/render';

const onDiscard = vi.fn();
const confirm = vi.fn<(message?: string) => boolean>();

// `left` tells whether the link was followed, as Next.js decides it: not after preventDefault().
const left = vi.fn<(followed: boolean) => void>();

function Form({ isDirty }: { isDirty: boolean }) {
  const { confirmLeave } = useUnsavedChanges(isDirty, onDiscard);
  return (
    <button
      onClick={(event) => {
        confirmLeave(event);
        left(!event.defaultPrevented);
      }}
    >
      Leave
    </button>
  );
}

const leave = () => screen.getByRole('button', { name: 'Leave' });

/** Whether the browser would warn before it closes or reloads the page. */
function warnsBeforeUnload(): boolean {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

beforeEach(() => {
  onDiscard.mockReset();
  confirm.mockReset();
  left.mockReset();
  vi.stubGlobal('confirm', confirm);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useUnsavedChanges', () => {
  it('lets the user leave a form without changes', async () => {
    const { user } = renderUi(<Form isDirty={false} />);
    await user.click(leave());

    expect(left).toHaveBeenCalledWith(true);
    expect(confirm).not.toHaveBeenCalled();
    expect(warnsBeforeUnload()).toBe(false);
  });

  it('discards the changes when the user agrees', async () => {
    confirm.mockReturnValue(true);
    const { user } = renderUi(<Form isDirty />);
    await user.click(leave());

    expect(confirm).toHaveBeenCalledWith(messages.UnsavedChanges.confirm);
    expect(onDiscard).toHaveBeenCalledOnce();
    expect(left).toHaveBeenCalledWith(true);
  });

  it('stays on the page when the user refuses', async () => {
    confirm.mockReturnValue(false);
    const { user } = renderUi(<Form isDirty />);
    await user.click(leave());

    expect(onDiscard).not.toHaveBeenCalled();
    expect(left).toHaveBeenCalledWith(false);
  });

  it('warns before a reload only while there are changes', () => {
    const { rerender } = renderUi(<Form isDirty />);
    expect(warnsBeforeUnload()).toBe(true);

    rerender(<Form isDirty={false} />);
    expect(warnsBeforeUnload()).toBe(false);
  });
});
