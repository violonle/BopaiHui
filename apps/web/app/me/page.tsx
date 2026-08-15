import { AppShell } from '@bopaihui/ui/layouts';
import { MeScreen } from './me-screen';

export default function Page() {
  return <AppShell activeItem="我的" contentClassName="me-content" hideMobileHeader hideMobileNavigation><MeScreen /></AppShell>;
}
