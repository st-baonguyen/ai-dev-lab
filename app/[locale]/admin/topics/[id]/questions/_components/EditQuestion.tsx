import { notFound } from 'next/navigation';
import { requireSuperAdmin } from '@/core/auth';
import { getQuestion } from '@/core/services/question.service';
import { getTopic } from '@/core/services/topic.service';
import { idSchema } from '@/shared/validators/common';
import { QuestionForm } from './QuestionForm';

type EditQuestionProps = Pick<
  PageProps<'/[locale]/admin/topics/[id]/questions/[questionId]/edit'>,
  'params'
>;

export async function EditQuestion({ params }: EditQuestionProps) {
  const actor = await requireSuperAdmin();
  const { id, questionId } = await params;
  const topicId = idSchema.safeParse(id);
  const ownId = idSchema.safeParse(questionId);
  if (!topicId.success || !ownId.success) notFound();

  const [topic, question] = await Promise.all([
    getTopic(topicId.data),
    getQuestion(ownId.data, actor),
  ]);
  if (!topic || question?.topicId !== topic.id) notFound();
  return (
    // A kept form starts over once the question has attempts. Otherwise answers that were being
    // edited would be locked on the screen, and every save would be refused.
    <QuestionForm
      key={`${question.id}-${question.hasAttempts}`}
      topic={topic}
      question={question}
    />
  );
}
