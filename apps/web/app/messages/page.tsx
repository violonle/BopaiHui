import { AppShell } from '@bopaihui/ui/layouts';
import { MessagesScreen } from './messages-screen';

export default function MessagesPage() {
  return <AppShell activeItem="消息" contentClassName="messages-content" hideMobileHeader hideMobileNavigation><MessagesScreen /></AppShell>;
}
