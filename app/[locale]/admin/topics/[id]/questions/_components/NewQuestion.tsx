import { notFound } from 'next/navigation';
import { requireSuperAdmin } from '@/core/auth';
import { getTopic } from '@/core/services/topic.service';
import { idSchema } from '@/shared/validators/common';
import { QuestionForm } from './QuestionForm';

type NewQuestionProps = Pick<
  PageProps<'/[locale]/admin/topics/[id]/questions/new'>,
  'params'
>;

export async function NewQuestion({ params }: NewQuestionProps) {
  await requireSuperAdmin();
  const id = idSchema.safeParse((await params).id);
  const topic = id.success ? await getTopic(id.data) : null;
  if (!topic || topic.isAll) notFound();
  return <QuestionForm key={topic.id} topic={topic} />;
}
