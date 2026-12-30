import { screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TopicList } from '@/app/[locale]/admin/topics/_components/TopicList';
import { requireSuperAdmin } from '@/core/auth';
import { listTopics } from '@/core/services/topic.service';
import { UserRole } from '@/generated/prisma/browser';
import { renderUi } from '@/tests/support/render';

vi.mock('@/core/auth', () => ({ requireSuperAdmin: vi.fn() }));
vi.mock('@/core/services/topic.service', () => ({ listTopics: vi.fn() }));
vi.mock('@/app/[locale]/admin/topics/actions', () => ({
  deleteTopicAction: vi.fn(),
}));

const guard = vi.mocked(requireSuperAdmin);
const list = vi.mocked(listTopics);
const topic = {
  id: '00000000-0000-7000-8000-000000000103',
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 15,
  isAll: false,
  questionCount: 0,
};

beforeEach(() => {
  list.mockReset().mockResolvedValue([topic]);
});

describe('TopicList', () => {
  it('lists the topics for a super admin', async () => {
    guard.mockResolvedValue({
      id: '1',
      name: 'Admin',
      role: UserRole.SUPER_ADMIN,
    });
    renderUi(await TopicList());

    expect(screen.getByText('Gia đình')).toBeTruthy();
  });

  it('reads and shows nothing for anyone the guard turns away', async () => {
    guard.mockImplementation(async () => notFound());

    await expect(TopicList()).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
    });
    expect(list).not.toHaveBeenCalled();
  });
});
