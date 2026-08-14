import { AppShell } from '@bopaihui/ui/layouts';
import { TopicsListScreen } from './topics-list-screen';

export default function Page() {
  return <AppShell activeItem="广场" contentClassName="topic-content" hideMobileHeader><TopicsListScreen /></AppShell>;
}
