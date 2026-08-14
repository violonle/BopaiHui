import { AppShell } from '@bopaihui/ui/layouts';
import { OpportunityMatchesScreen } from './opportunity-matches-screen';

export default async function OpportunityMatchesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell activeItem="合作" contentClassName="opportunity-matches-content" hideMobileHeader hideMobileNavigation><OpportunityMatchesScreen id={id} /></AppShell>;
}
