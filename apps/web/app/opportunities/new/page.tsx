import { AppShell } from '@bopaihui/ui/layouts';
import { NewOpportunityForm } from './new-opportunity-form';

export default function NewOpportunityPage() {
  return <AppShell activeItem="合作" contentClassName="opportunity-form-content" hideMobileHeader hideMobileNavigation><NewOpportunityForm /></AppShell>;
}
