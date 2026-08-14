import { AppShell } from '@bopaihui/ui/layouts';
import { OpportunityDetailScreen } from './opportunity-detail-screen';

export default async function OpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell activeItem="合作" contentClassName="opportunity-detail-content" hideMobileHeader hideMobileNavigation><OpportunityDetailScreen id={id} /></AppShell>;
}
