import { AppShell } from '@bopaihui/ui/layouts';
import { CompanyScreen } from './company-screen';

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell activeItem="发现" contentClassName="company-content" hideMobileHeader><CompanyScreen id={id} /></AppShell>;
}
