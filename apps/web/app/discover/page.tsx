import { AppShell } from '@bopaihui/ui/layouts';
import { DiscoverScreen } from './discover-screen';

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const type = params.type;
  const initialCategory = Array.isArray(type) ? type[0] : type;
  const query = params.q;
  const initialQuery = Array.isArray(query) ? query[0] : query;

  return (
    <AppShell
      activeItem={initialCategory === 'PEOPLE' ? '人脉' : initialCategory === 'PROJECTS' ? '项目' : '发现'}
      contentClassName="discover-content"
      hideMobileHeader
      subtitle="多维度搜索，精准找到人、公司、需求、项目与文章"
      title="发现 - 智能搜索与筛选"
    >
      <DiscoverScreen initialCategory={initialCategory} initialQuery={initialQuery} />
    </AppShell>
  );
}
