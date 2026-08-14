import { AppShell } from '@bopaihui/ui/layouts';
import { IntroductionScreen } from './introduction-screen';

export default async function IntroductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell activeItem="消息" contentClassName="introduction-content" hideMobileHeader hideMobileNavigation><IntroductionScreen targetId={id} /></AppShell>;
}
