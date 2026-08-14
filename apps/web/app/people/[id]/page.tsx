import { AppShell } from '@bopaihui/ui/layouts';
import { ProfileScreen } from './profile-screen';

export default async function PeoplePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell activeItem="人脉" contentClassName="profile-content" hideMobileHeader hideMobileNavigation><ProfileScreen id={id} /></AppShell>;
}
