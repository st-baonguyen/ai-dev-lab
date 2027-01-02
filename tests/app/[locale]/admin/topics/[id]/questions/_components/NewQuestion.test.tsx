import { screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NewQuestion } from '@/app/[locale]/admin/topics/[id]/questions/_components/NewQuestion';
import { requireSuperAdmin } from '@/core/auth';
import messages from '@/core/i18n/messages/vi.json';
import { getTopic } from '@/core/services/topic.service';
import { UserRole } from '@/generated/prisma/browser';
import { renderUi } from '@/tests/support/render';

vi.mock('next/navigation', async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/vi/admin/topics',
  useParams: () => ({ locale: 'vi' }),
}));
vi.mock('@/core/auth', () => ({ requireSuperAdmin: vi.fn() }));
vi.mock('@/core/services/topic.service', () => ({ getTopic: vi.fn() }));
vi.mock('@/app/[locale]/admin/topics/[id]/questions/actions', () => ({
  createQuestionAction: vi.fn(),
  updateQuestionAction: vi.fn(),
}));

const guard = vi.mocked(requireSuperAdmin);
const get = vi.mocked(getTopic);
const topic = {
  id: '00000000-0000-7000-8000-000000000103',
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 15,
  isAll: false,
  questionCount: 0,
};
const open = (id: string) =>
  NewQuestion({ params: Promise.resolve({ locale: 'vi', id }) });
const NOT_FOUND = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' };

beforeEach(() => {
  guard.mockReset().mockResolvedValue({
    id: '1',
    name: 'Admin',
    role: UserRole.SUPER_ADMIN,
  });
  get.mockReset().mockResolvedValue(topic);
});

describe('NewQuestion', () => {
  it('opens an empty form and names the topic for a super admin', async () => {
    renderUi(await open(topic.id));

    expect(screen.getByText('Chủ đề: Gia đình')).toBeTruthy();
    expect(
      screen.getByLabelText<HTMLTextAreaElement>(
        messages.AdminQuestions.fieldText,
      ).value,
    ).toBe('');
  });

  it.each([
    ['a topic that does not exist', null],
    ['All, which has no questions of its own', { ...topic, isAll: true }],
  ])('answers not found for %s', async (_, found) => {
    get.mockResolvedValue(found);

    await expect(open(topic.id)).rejects.toMatchObject(NOT_FOUND);
  });

  it('answers not found for an id that is not a UUID, without a query', async () => {
    await expect(open('1')).rejects.toMatchObject(NOT_FOUND);
    expect(get).not.toHaveBeenCalled();
  });

  it('reads nothing for anyone the guard turns away', async () => {
    guard.mockImplementation(async () => notFound());

    await expect(open(topic.id)).rejects.toMatchObject(NOT_FOUND);
    expect(get).not.toHaveBeenCalled();
  });
});
