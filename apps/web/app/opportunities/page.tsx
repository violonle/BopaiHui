import { AppShell } from '@bopaihui/ui/layouts';
import { OpportunitiesScreen } from './opportunities-screen';

export default function OpportunitiesPage() {
  return <AppShell activeItem="合作" contentClassName="opportunity-content" hideMobileHeader hideMobileNavigation><OpportunitiesScreen /></AppShell>;
}
