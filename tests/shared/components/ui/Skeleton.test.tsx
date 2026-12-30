import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import messages from '@/core/i18n/messages/vi.json';
import { TableSkeleton } from '@/shared/components/ui/Skeleton';
import { renderUi } from '@/tests/support/render';

describe('TableSkeleton', () => {
  it.each([
    [{}, 15],
    [{ rows: 2, columns: 4 }, 8],
  ])('for %j draws %i cells and announces only the loading', (size, cells) => {
    renderUi(<TableSkeleton {...size} />);
    // The toast area is a status too, so start from the text.
    const status = screen
      .getByText(messages.Common.loading)
      .closest('[role=status]');
    expect(status?.querySelectorAll('[aria-hidden=true]')).toHaveLength(cells);
    expect(status?.textContent).toBe(messages.Common.loading);
  });
});
