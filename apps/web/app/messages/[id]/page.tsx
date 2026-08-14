import { AppShell } from '@bopaihui/ui/layouts';
import { MobileConversationScreen } from '../conversation-screen';

export default async function MobileConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell activeItem="消息" contentClassName="message-mobile-freeze-content" hideMobileHeader hideMobileNavigation><MobileConversationScreen id={id} /></AppShell>;
}
