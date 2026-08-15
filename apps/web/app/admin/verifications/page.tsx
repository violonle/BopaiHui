import { AppShell } from '@bopaihui/ui/layouts';
import { CompanyVerificationAdminScreen } from './verification-admin-screen';

export default function Page() {
  return <AppShell activeItem="设置" contentClassName="stage6-content" hideMobileHeader hideMobileNavigation><CompanyVerificationAdminScreen /></AppShell>;
}
