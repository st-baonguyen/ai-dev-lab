import { notFound } from 'next/navigation';
import { requireSuperAdmin } from '@/core/auth';
import { getTopic } from '@/core/services/topic.service';
import { idSchema } from '@/shared/validators/common';
import { TopicForm } from './TopicForm';

type EditTopicProps = Pick<
  PageProps<'/[locale]/admin/topics/[id]/edit'>,
  'params'
>;

export async function EditTopic({ params }: EditTopicProps) {
  await requireSuperAdmin();
  const id = idSchema.safeParse((await params).id);
  const topic = id.success ? await getTopic(id.data) : null;
  if (!topic) notFound();
  return <TopicForm key={topic.id} topic={topic} />;
}
