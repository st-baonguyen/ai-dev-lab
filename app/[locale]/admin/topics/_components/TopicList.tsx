import { requireSuperAdmin } from '@/core/auth';
import { listTopics } from '@/core/services/topic.service';
import { TopicTable } from './TopicTable';

export async function TopicList() {
  await requireSuperAdmin();
  return <TopicTable topics={await listTopics()} />;
}
