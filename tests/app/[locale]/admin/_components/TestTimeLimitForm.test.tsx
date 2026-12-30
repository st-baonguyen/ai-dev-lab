import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TestTimeLimitForm } from '@/app/[locale]/admin/_components/TestTimeLimitForm';
import { updateTestTimeLimitAction } from '@/app/[locale]/admin/actions';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

vi.mock('@/app/[locale]/admin/actions', () => ({
  updateTestTimeLimitAction: vi.fn(),
}));

const action = vi.mocked(updateTestTimeLimitAction);
const input = () =>
  screen.getByLabelText<HTMLInputElement>(messages.Admin.testTimeLimit);
const save = () => screen.getByRole('button', { name: messages.Common.save });

beforeEach(() => {
  action.mockReset().mockResolvedValue({ ok: true, data: undefined });
});

describe('TestTimeLimitForm', () => {
  it('shows an empty field when there is no limit', () => {
    renderUi(<TestTimeLimitForm testTimeLimitMinutes={null} />);

    expect(input().value).toBe('');
  });

  it('saves a new limit', async () => {
    const { user } = renderUi(<TestTimeLimitForm testTimeLimitMinutes={30} />);
    expect(input().value).toBe('30');

    await user.clear(input());
    await user.type(input(), '45');
    await user.click(save());

    expect(
      await screen.findByText(messages.Admin.testTimeLimitSaved),
    ).toBeTruthy();
    expect(action).toHaveBeenCalledWith({ testTimeLimitMinutes: 45 });
    expect(input().value).toBe('45');
  });

  it('follows the server again after a save', async () => {
    const { user, rerender } = renderUi(
      <TestTimeLimitForm testTimeLimitMinutes={30} />,
    );
    await user.clear(input());
    await user.type(input(), '45');
    await user.click(save());
    await screen.findByText(messages.Admin.testTimeLimitSaved);

    rerender(<TestTimeLimitForm testTimeLimitMinutes={45} />);
    rerender(<TestTimeLimitForm testTimeLimitMinutes={60} />);

    expect(input().value).toBe('60');
  });

  it('keeps the field as it is while the limit is being saved', async () => {
    let finish = () => {};
    action.mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve({ ok: true, data: undefined });
      }),
    );
    const { user } = renderUi(<TestTimeLimitForm testTimeLimitMinutes={30} />);

    await user.click(save());
    await waitFor(() => expect(action).toHaveBeenCalled());
    await user.type(input(), '0');
    expect(input().value).toBe('30');

    finish();
    await screen.findByText(messages.Admin.testTimeLimitSaved);
    expect(input().readOnly).toBe(false);
  });

  it('shows a limit that was saved somewhere else', async () => {
    const { rerender } = renderUi(
      <TestTimeLimitForm testTimeLimitMinutes={30} />,
    );

    rerender(<TestTimeLimitForm testTimeLimitMinutes={45} />);
    expect(input().value).toBe('45');

    rerender(<TestTimeLimitForm testTimeLimitMinutes={null} />);
    expect(input().value).toBe('');
  });

  it('removes the limit when the field is emptied', async () => {
    const { user } = renderUi(<TestTimeLimitForm testTimeLimitMinutes={30} />);

    await user.clear(input());
    await user.click(save());

    await waitFor(() =>
      expect(action).toHaveBeenCalledWith({ testTimeLimitMinutes: null }),
    );
  });

  it('does not take text for an empty field', async () => {
    const { user } = renderUi(<TestTimeLimitForm testTimeLimitMinutes={30} />);

    await user.clear(input());
    await user.type(input(), '-');
    await user.click(save());

    expect(
      await screen.findByText(messages.Validation.notANumber),
    ).toBeTruthy();
    expect(action).not.toHaveBeenCalled();
  });

  it('shows the errors of the server', async () => {
    action.mockResolvedValue({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        reason: 'VALIDATION_ERROR',
        message: '',
        fieldErrors: { testTimeLimitMinutes: [{ key: 'invalid' }] },
      },
    });
    const { user } = renderUi(<TestTimeLimitForm testTimeLimitMinutes={30} />);

    await user.click(save());

    expect(await screen.findByText(messages.Validation.invalid)).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      messages.Errors.VALIDATION_ERROR,
    );
  });

  it('says so when the server cannot be reached', async () => {
    action.mockRejectedValue(new TypeError('Failed to fetch'));
    const { user } = renderUi(<TestTimeLimitForm testTimeLimitMinutes={30} />);

    await user.click(save());

    expect((await screen.findByRole('alert')).textContent).toContain(
      messages.Toast.connectionError,
    );
  });
});
