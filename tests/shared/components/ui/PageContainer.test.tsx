import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { renderUi } from '@/tests/support/render';

const classes = () => [...screen.getByText('content').classList];

describe('PageContainer', () => {
  it('is wide unless the page asks for something else', () => {
    renderUi(<PageContainer>content</PageContainer>);

    expect(classes()).toEqual(expect.arrayContaining(['max-w-4xl', 'sm:px-8']));
  });

  it.each([
    ['sm', 'max-w-sm'],
    ['md', 'max-w-md'],
  ] as const)('keeps the small padding at width %s', (width, maxWidth) => {
    renderUi(<PageContainer width={width}>content</PageContainer>);

    expect(classes()).toContain(maxWidth);
    expect(classes()).not.toContain('max-w-4xl');
    expect(classes()).not.toContain('sm:px-8');
  });

  it('adds the classes of the page to its own', () => {
    renderUi(<PageContainer className="gap-6">content</PageContainer>);

    expect(classes()).toEqual(expect.arrayContaining(['gap-6', 'mx-auto']));
  });

  it('leaves the main landmark to the root layout', () => {
    renderUi(<PageContainer>content</PageContainer>);

    expect(screen.queryByRole('main')).toBeNull();
  });
});
