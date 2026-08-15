import { AppShell } from '@bopaihui/ui/layouts';
import { CompanyManageScreen } from './company-manage-screen';

export default function Page() {
  return <AppShell activeItem="我的" contentClassName="company-manage-content" hideMobileHeader><CompanyManageScreen /></AppShell>;
}
