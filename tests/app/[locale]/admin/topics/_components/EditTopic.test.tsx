import { screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditTopic } from '@/app/[locale]/admin/topics/_components/EditTopic';
import { requireSuperAdmin } from '@/core/auth';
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
vi.mock('@/app/[locale]/admin/topics/actions', () => ({
  createTopicAction: vi.fn(),
  updateTopicAction: vi.fn(),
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
const edit = (id: string) =>
  EditTopic({ params: Promise.resolve({ locale: 'vi', id }) });
const NOT_FOUND = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' };

beforeEach(() => {
  guard.mockReset().mockResolvedValue({
    id: '1',
    name: 'Admin',
    role: UserRole.SUPER_ADMIN,
  });
  get.mockReset().mockResolvedValue(topic);
});

describe('EditTopic', () => {
  it('opens the topic of the URL for a super admin', async () => {
    renderUi(await edit(topic.id));

    expect(screen.getByDisplayValue('Gia đình')).toBeTruthy();
  });

  it('answers not found for a topic that does not exist', async () => {
    get.mockResolvedValue(null);

    await expect(edit(topic.id)).rejects.toMatchObject(NOT_FOUND);
  });

  it('answers not found for an id that is not a UUID, without a query', async () => {
    await expect(edit('1')).rejects.toMatchObject(NOT_FOUND);
    expect(get).not.toHaveBeenCalled();
  });

  it('reads nothing for anyone the guard turns away', async () => {
    guard.mockImplementation(async () => notFound());

    await expect(edit(topic.id)).rejects.toMatchObject(NOT_FOUND);
    expect(get).not.toHaveBeenCalled();
  });
});
