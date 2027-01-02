import { screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditQuestion } from '@/app/[locale]/admin/topics/[id]/questions/_components/EditQuestion';
import { requireSuperAdmin } from '@/core/auth';
import messages from '@/core/i18n/messages/vi.json';
import { getQuestion } from '@/core/services/question.service';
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
vi.mock('@/core/services/question.service', () => ({ getQuestion: vi.fn() }));
vi.mock('@/app/[locale]/admin/topics/[id]/questions/actions', () => ({
  createQuestionAction: vi.fn(),
  updateQuestionAction: vi.fn(),
}));

const guard = vi.mocked(requireSuperAdmin);
const readTopic = vi.mocked(getTopic);
const readQuestion = vi.mocked(getQuestion);
const actor = { id: '1', name: 'Admin', role: UserRole.SUPER_ADMIN };
const topic = {
  id: '00000000-0000-7000-8000-000000000103',
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 15,
  isAll: false,
  questionCount: 1,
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
  hasAttempts: false,
};
const edit = (id = topic.id, questionId = question.id) =>
  EditQuestion({ params: Promise.resolve({ locale: 'vi', id, questionId }) });
const NOT_FOUND = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' };

beforeEach(() => {
  guard.mockReset().mockResolvedValue(actor);
  readTopic.mockReset().mockResolvedValue(topic);
  readQuestion.mockReset().mockResolvedValue(question);
});

describe('EditQuestion', () => {
  it('opens the question of the URL for a super admin', async () => {
    renderUi(await edit());

    expect(screen.getByText('Chủ đề: Gia đình')).toBeTruthy();
    expect(screen.getByDisplayValue(question.text)).toBeTruthy();
    expect(readQuestion).toHaveBeenCalledWith(question.id, actor);
  });

  it('shows the saved answers once someone has answered a question that was being edited', async () => {
    const { user, rerender } = renderUi(await edit());
    await user.type(screen.getByDisplayValue('할머니'), '!');
    expect(screen.getByDisplayValue('할머니!')).toBeTruthy();

    readQuestion.mockResolvedValue({ ...question, hasAttempts: true });
    rerender(await edit());

    expect(screen.getByDisplayValue('할머니')).toBeTruthy();
    expect(
      screen.getByText(messages.AdminQuestions.answersLocked),
    ).toBeTruthy();
  });

  it.each([
    ['a topic that does not exist', null, question],
    ['a question that does not exist', topic, null],
    [
      'a question of another topic',
      topic,
      { ...question, topicId: '00000000-0000-7000-8000-000000000102' },
    ],
  ])('answers not found for %s', async (_, foundTopic, foundQuestion) => {
    readTopic.mockResolvedValue(foundTopic);
    readQuestion.mockResolvedValue(foundQuestion);

    await expect(edit()).rejects.toMatchObject(NOT_FOUND);
  });

  it.each([
    ['topic', '1', question.id],
    ['question', topic.id, '1'],
  ])(
    'answers not found for a %s id that is not a UUID, without a query',
    async (_, id, questionId) => {
      await expect(edit(id, questionId)).rejects.toMatchObject(NOT_FOUND);
      expect(readTopic).not.toHaveBeenCalled();
      expect(readQuestion).not.toHaveBeenCalled();
    },
  );

  it('reads nothing for anyone the guard turns away', async () => {
    guard.mockImplementation(async () => notFound());

    await expect(edit()).rejects.toMatchObject(NOT_FOUND);
    expect(readTopic).not.toHaveBeenCalled();
    expect(readQuestion).not.toHaveBeenCalled();
  });
});
