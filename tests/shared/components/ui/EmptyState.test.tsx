import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { renderUi } from '@/tests/support/render';

describe('EmptyState', () => {
  it('shows what is missing and what to do about it', () => {
    renderUi(
      <EmptyState
        title="No topics"
        description="Add the first one."
        action={<button>Add topic</button>}
        icon={<span>icon</span>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No topics' })).toBeTruthy();
    expect(screen.getByText('Add the first one.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add topic' })).toBeTruthy();
    expect(screen.getByText('icon').closest('[aria-hidden]')).not.toBeNull();
  });

  it('needs only a title', () => {
    const { container } = renderUi(<EmptyState title="No topics" />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelector('p')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
