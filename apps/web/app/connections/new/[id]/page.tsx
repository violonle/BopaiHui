import { AppShell } from '@bopaihui/ui/layouts';
import { ConnectionRequestScreen } from './request-screen';

export default async function NewConnectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell activeItem="消息" contentClassName="connection-content" hideMobileHeader hideMobileNavigation><ConnectionRequestScreen id={id} /></AppShell>;
}
