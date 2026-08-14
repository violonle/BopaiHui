import { AppShell } from '@bopaihui/ui/layouts';
import { CollectionsScreen } from './collections-screen';

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  return <AppShell activeItem={params.tab === 'recent' ? '最近' : '收藏'} contentClassName="collections-content" hideMobileHeader hideMobileNavigation><CollectionsScreen initialTab={params.tab === 'recent' ? '最近访问' : '收藏'} /></AppShell>;
}
