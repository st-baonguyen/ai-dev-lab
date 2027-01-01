import { requireSuperAdmin } from '@/core/auth';
import { TopicForm } from './TopicForm';

export async function NewTopic() {
  await requireSuperAdmin();
  return <TopicForm />;
}
