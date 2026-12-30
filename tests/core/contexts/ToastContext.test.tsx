import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToast } from '@/core/contexts/ToastContext';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

function Buttons() {
  const toast = useToast();
  return (
    <>
      <button onClick={() => toast.success('Saved')}>Succeed</button>
      <button onClick={() => toast.error('Not saved')}>Fail</button>
    </>
  );
}

const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('toasts', () => {
  it('announces a success politely and removes it after 4 seconds', () => {
    renderUi(<Buttons />);
    click('Succeed');
    expect(screen.getByRole('status').textContent).toContain('Saved');

    wait(3999);
    expect(screen.queryByText('Saved')).not.toBeNull();
    wait(1);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('keeps an error until the user closes it', () => {
    renderUi(<Buttons />);
    click('Fail');
    wait(60_000);
    expect(screen.getByRole('alert').textContent).toContain('Not saved');

    click(messages.Toast.dismiss);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
