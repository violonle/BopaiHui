'use client';

import {
  Bell,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  Clock3,
  Filter,
  Handshake,
  MapPin,
  Compass,
  Home,
  MessageCircle,
  Plus,
  Search,
  UserRound,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthState } from '@bopaihui/ui/auth';
import { useUnreadMessageCount } from '@bopaihui/ui/layouts';

const apiUrl = '/api';
const categories = [
  { type: 'SUPPLY', label: '采购需求', icon: WalletCards },
  { type: 'COOPERATION', label: '项目合作', icon: Handshake },
  { type: 'TALENT', label: '技术合作', icon: BriefcaseBusiness },
  { type: 'INVESTMENT', label: '融资机会', icon: Building2 },
] as const;
const typeLabels: Record<string, string> = {
  SUPPLY: '找供应商',
  COOPERATION: '项目合作',
  TALENT: '技术合作',
  INVESTMENT: '投融资',
};

export type Opportunity = {
  id: string;
  title: string;
  description: string;
  type: string;
  tags: string[];
  city?: string;
  status: string;
  budgetMin?: number;
  budgetMax?: number;
  publishedAt?: string;
  expiresAt?: string;
  targetRoles?: string[];
  targetCompanyTypes?: string[];
  author?: { id?: string; name: string; jobTitle?: string };
  company?: { id?: string; name: string; verified: boolean };
};

export function OpportunitiesScreen() {
  const { authenticated } = useAuthState();
  const unread = useUnreadMessageCount(authenticated);
  const router = useRouter();
  const [items, setItems] = useState<Opportunity[]>([]);
  const [selected, setSelected] = useState<Opportunity | null>(null);
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({ scope: 'RECOMMENDED' });
    if (type) params.set('type', type);
    fetch(`${apiUrl}/opportunities?${params}`, { credentials: 'include' })
      .then((response) => {
        if (!response.ok) throw new Error('failed');
        return response.json() as Promise<{ items: Opportunity[] }>;
      })
      .then(({ items: next }) => {
        setItems(next);
        setSelected(next[0] ?? null);
      })
      .catch(() => {
        setItems([]);
        setSelected(null);
      })
      .finally(() => setLoading(false));
  }, [type]);

  return (
    <div className="opportunity-page">
      <header className="opportunity-mobile-header">
        <h1>合作机会</h1>
        <div>
          <Link className="opportunity-mobile-publish" data-requires-auth href="/opportunities/new">＋ 发布</Link>
          <button aria-label="搜索" className="opportunity-mobile-icon" onClick={() => router.push('/discover')} type="button"><Search /></button>
          <button aria-label="通知" className="opportunity-mobile-notification" data-requires-auth type="button">
            <Bell />{unread > 0 && <em>{unread}</em>}
          </button>
        </div>
      </header>
      <section className="opportunity-banner">
        <div>
          <strong>行业合作机会</strong>
          <span>按合作类型浏览当前公开需求</span>
        </div>
        <BriefcaseBusiness />
      </section>
      <section className="opportunity-categories">
        {categories.map(({ type: key, label, icon: Icon }) => (
          <button
            className={type === key ? 'active' : ''}
            key={key}
            onClick={() => setType(type === key ? '' : key)}
          >
            <span>
              <Icon />
            </span>
            <strong>{label}</strong>
          </button>
        ))}
      </section>
      <header className="opportunity-pc-toolbar">
        <div>
          <button className="active">推荐机会</button>
          <button data-requires-auth>我发布的</button>
          <button data-requires-auth>我参与的</button>
          <button data-requires-auth>我的收藏</button>
          <button data-requires-auth>已归档</button>
        </div>
        <Link data-requires-auth href="/opportunities/new">
          ＋ 发布合作机会
        </Link>
      </header>
      <section className="opportunity-filter">
        <button>
          合作类型 <ChevronDown />
        </button>
        <button>
          所在地区 <ChevronDown />
        </button>
        <button>
          行业领域 <ChevronDown />
        </button>
        <button>
          发布时间 <ChevronDown />
        </button>
        <button>
          更多筛选 <Filter />
        </button>
        <span>共 {items.length} 个合作机会</span>
      </section>
      <nav className="opportunity-mobile-tabs">
        <button className={!type ? 'active' : ''} onClick={() => setType('')}>
          推荐
        </button>
        {categories.map(({ type: key, label }) => (
          <button
            className={type === key ? 'active' : ''}
            key={key}
            onClick={() => setType(key)}
          >
            {label}
          </button>
        ))}
        <button>
          <Filter />
          筛选
        </button>
      </nav>
      <div className="opportunity-columns">
        <section className="opportunity-list">
          {loading && <p className="opportunity-state">正在加载合作机会...</p>}
          {!loading && items.length === 0 && (
            <p className="opportunity-state">暂无符合条件的合作机会</p>
          )}
          {items.map((item) => (
            <OpportunityCard
              active={selected?.id === item.id}
              item={item}
              key={item.id}
              onSelect={() => setSelected(item)}
            />
          ))}
        </section>
        {selected && <OpportunityDetail opportunity={selected} />}
      </div>
      <nav aria-label="移动端导航" className="opportunity-mobile-nav">
        <Link href="/home">
          <Home /><span>首页</span>
        </Link>
        <Link href="/discover">
          <Compass /><span>发现</span>
        </Link>
        <Link aria-label="发布" className="primary" data-requires-auth href="/opportunities/new">
          <Plus /><span className="sr-only">发布</span>
        </Link>
        <Link data-requires-auth href="/messages">
          <MessageCircle /><span>消息</span>
        </Link>
        <Link data-requires-auth href="/me">
          <UserRound /><span>我的</span>
        </Link>
      </nav>
    </div>
  );
}

function OpportunityCard({
  item,
  active,
  onSelect,
}: {
  item: Opportunity;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <article
      className={`opportunity-card ${active ? 'active' : ''}`}
      onClick={onSelect}
    >
      <header>
        <em>{typeLabels[item.type] ?? '合作机会'}</em>
        <span>
          <Clock3 /> {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('zh-CN') : '草稿'}
        </span>
      </header>
      <Link href={`/opportunities/${item.id}`}>{item.title}</Link>
      <div className="opportunity-card-meta">
        <span>
          <Building2 />
          {item.company?.name ?? '个人发布'}
        </span>
        <span>
          <MapPin />
          {item.city ?? '不限地区'}
        </span>
        {item.budgetMin != null && (
          <span>
            <WalletCards />
            预算 {formatBudget(item.budgetMin)}-
            {formatBudget(item.budgetMax ?? item.budgetMin)}
          </span>
        )}
      </div>
      <p>{item.description}</p>
      <div className="opportunity-tags">
        {item.tags.slice(0, 4).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      <footer>
        <span className="small-avatar">
          {item.author?.name?.slice(0, 1) ?? '博'}
        </span>
        <span>
          <strong>{item.author?.name ?? '博派会用户'}</strong>
          <small>{item.author?.jobTitle ?? '行业从业者'}</small>
        </span>
          <button data-requires-auth aria-label="收藏">
          <Bookmark />
        </button>
      </footer>
    </article>
  );
}

function OpportunityDetail({ opportunity }: { opportunity: Opportunity }) {
  return (
    <aside className="opportunity-detail">
      <header>
        <div>
          <em>{typeLabels[opportunity.type] ?? '合作机会'}</em>
          <h1>{opportunity.title}</h1>
          <span>
            {opportunity.company?.name ?? '个人发布'} ·{' '}
            {opportunity.city ?? '不限地区'}
          </span>
        </div>
        <Bookmark />
      </header>
      <div className="opportunity-detail-actions">
        <button data-requires-auth>发起沟通</button>
        <Link href={`/opportunities/${opportunity.id}`}>查看完整详情</Link>
      </div>
      <section>
        <h2>机会详情</h2>
        <p>{opportunity.description}</p>
      </section>
      <section>
        <h2>合作要求</h2>
        {(opportunity.targetRoles ?? []).length || (opportunity.targetCompanyTypes ?? []).length ? <ul>{[...(opportunity.targetRoles ?? []), ...(opportunity.targetCompanyTypes ?? [])].map((requirement) => <li key={requirement}>{requirement}</li>)}</ul> : <p>暂无额外合作要求</p>}
      </section>
      <section>
        <h2>相关标签</h2>
        <div className="opportunity-tags">
          {opportunity.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </section>
    </aside>
  );
}

export function formatBudget(value: number) {
  return value >= 10000 ? `${value / 10000}万` : `${value}元`;
}
