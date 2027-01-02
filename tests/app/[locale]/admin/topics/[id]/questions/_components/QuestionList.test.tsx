import { screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestionList } from '@/app/[locale]/admin/topics/[id]/questions/_components/QuestionList';
import { requireSuperAdmin } from '@/core/auth';
import messages from '@/core/i18n/messages/vi.json';
import { listQuestions } from '@/core/services/question.service';
import { getTopic } from '@/core/services/topic.service';
import { UserRole } from '@/generated/prisma/browser';
import { renderUi } from '@/tests/support/render';

vi.mock('@/core/auth', () => ({ requireSuperAdmin: vi.fn() }));
vi.mock('@/core/services/topic.service', () => ({ getTopic: vi.fn() }));
vi.mock('@/core/services/question.service', () => ({ listQuestions: vi.fn() }));
vi.mock('@/app/[locale]/admin/topics/[id]/questions/actions', () => ({
  retireQuestionAction: vi.fn(),
}));

const guard = vi.mocked(requireSuperAdmin);
const get = vi.mocked(getTopic);
const list = vi.mocked(listQuestions);
const actor = { id: '1', name: 'Admin', role: UserRole.SUPER_ADMIN };
const topic = {
  id: '00000000-0000-7000-8000-000000000103',
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 15,
  isAll: false,
  questionCount: 45,
};
const question = {
  id: '00000000-0000-7000-8000-000000000201',
  topicId: topic.id,
  text: '아버지의 아버지는 누구예요?',
  explanation: 'Bố của bố là ông nội.',
  options: ['할아버지', '할머니', '삼촌', '이모'].map((text, index) => ({
    id: String(index),
    text,
    isCorrect: index === 0,
  })),
  isRetired: false,
};
const t = messages.AdminQuestions;
const base = `/vi/admin/topics/${topic.id}/questions`;
const NOT_FOUND = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' };

const open = (
  id = topic.id,
  searchParams: Record<string, string | string[]> = {},
) =>
  QuestionList({
    params: Promise.resolve({ locale: 'vi', id }),
    searchParams: Promise.resolve(searchParams),
  });
const href = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

beforeEach(() => {
  guard.mockReset().mockResolvedValue(actor);
  get.mockReset().mockResolvedValue(topic);
  list.mockReset().mockResolvedValue({
    data: [question],
    meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
  });
});

describe('QuestionList', () => {
  it('lists the questions in use of the topic in the URL', async () => {
    renderUi(await open());

    expect(
      screen.getByRole('heading', { name: 'Chủ đề: Gia đình' }),
    ).toBeTruthy();
    expect(screen.getByText(question.text)).toBeTruthy();
    expect(href(t.new)).toBe(`${base}/new`);
    expect(list).toHaveBeenCalledWith(
      topic.id,
      { status: 'active', page: 1, pageSize: 20 },
      actor,
    );
  });

  it('marks the chosen filter and keeps it when the page changes', async () => {
    list.mockResolvedValue({
      data: [{ ...question, isRetired: true }],
      meta: { page: 2, pageSize: 20, total: 45, totalPages: 3 },
    });
    renderUi(await open(topic.id, { status: 'retired', page: '2' }));

    expect(list).toHaveBeenCalledWith(
      topic.id,
      { status: 'retired', page: 2, pageSize: 20 },
      actor,
    );
    expect(screen.getByRole('link', { current: 'page' }).textContent).toBe(
      t.statusRetired,
    );
    expect(href(t.statusActive)).toBe(base);
    expect(href(messages.Pagination.next)).toBe(
      `${base}?status=retired&page=3`,
    );
  });

  it('shows the first page when the address makes no sense', async () => {
    await open(topic.id, { page: '-1', status: 'retired' });

    expect(list).toHaveBeenCalledWith(
      topic.id,
      { status: 'active', page: 1, pageSize: 20 },
      actor,
    );
  });

  it.each([
    ['a topic that does not exist', null],
    ['All, which has no questions of its own', { ...topic, isAll: true }],
  ])('answers not found for %s', async (_, found) => {
    get.mockResolvedValue(found);

    await expect(open()).rejects.toMatchObject(NOT_FOUND);
    expect(list).not.toHaveBeenCalled();
  });

  it('answers not found for an id that is not a UUID, without a query', async () => {
    await expect(open('1')).rejects.toMatchObject(NOT_FOUND);
    expect(get).not.toHaveBeenCalled();
  });

  it('reads nothing for anyone the guard turns away', async () => {
    guard.mockImplementation(async () => notFound());

    await expect(open()).rejects.toMatchObject(NOT_FOUND);
    expect(get).not.toHaveBeenCalled();
    expect(list).not.toHaveBeenCalled();
  });
});
