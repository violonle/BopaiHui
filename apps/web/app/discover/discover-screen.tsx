'use client';

import {
  BadgeCheck,
  Bell,
  ChevronDown,
  ChevronRight,
  Filter,
  Focus,
  Search,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { ConnectionAction } from '../../components/connections/connection-action';
import { track } from '../../lib/analytics/client';
import { useAuthState } from '@bopaihui/ui/auth';
import { useUnreadMessageCount } from '@bopaihui/ui/layouts';

const apiUrl = '/api';
const categories = [
  { key: 'ALL', label: '综合' },
  { key: 'PEOPLE', label: '人物' },
  { key: 'COMPANIES', label: '公司' },
  { key: 'OPPORTUNITIES', label: '需求' },
  { key: 'PROJECTS', label: '项目' },
  { key: 'ARTICLES', label: '文章' },
];
type DiscoverCategory = (typeof categories)[number]['key'];
const hotSearches = [
  '智能驾驶感知算法',
  '4D毫米波雷达',
  '车载芯片',
  'BEV算法',
  '智能座舱产品经理',
  '功能安全ISO26262',
  '域控制器',
  '自动驾驶仿真测试',
];
const seniorityLabels: Record<string, string> = {
  UNDER_ONE: '1年以下',
  ONE_TO_THREE: '1-3年',
  THREE_TO_FIVE: '3-5年',
  FIVE_TO_TEN: '5-10年',
  TEN_PLUS: '10年以上',
};
type SearchItem = {
  type: string;
  id: string;
  title: string;
  subtitle?: string;
  city?: string;
  tags: string[];
  verified?: boolean;
  commonConnectionsCount?: number;
  connectionCount?: number;
  experienceYears?: number | null;
  memberCount?: number;
  opportunityCount?: number;
  matchScore?: number;
};

export function DiscoverScreen({
  initialCategory,
  initialQuery,
}: {
  initialCategory?: string;
  initialQuery?: string;
}) {
  const { authenticated } = useAuthState();
  const unread = useUnreadMessageCount(authenticated);
  const [category, setCategory] = useState<DiscoverCategory>(() =>
    categories.some(({ key }) => key === initialCategory)
      ? (initialCategory as DiscoverCategory)
      : 'ALL',
  );
  const [query, setQuery] = useState(initialQuery ?? '');
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery ?? '');
  const [items, setItems] = useState<SearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    industry: '',
    seniority: '',
    city: '',
  });

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ type: category, q: submittedQuery });
    if (filters.industry) params.set('industry', filters.industry);
    if (filters.seniority) params.set('seniority', filters.seniority);
    if (filters.city) params.set('city', filters.city);
    fetch(`${apiUrl}/search?${params}`, { credentials: 'include' })
      .then((response) => {
        if (!response.ok) throw new Error('search failed');
        return response.json() as Promise<{
          total: number;
          items: SearchItem[];
        }>;
      })
      .then((data) => {
        if (!active) return;
        setItems(data.items);
        setTotal(data.total);
        setError('');
      })
      .catch(() => {
        if (active) setError('网络异常，暂时无法搜索');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, filters, submittedQuery]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setSubmittedQuery(query.trim());
    void track({
      name: 'SEARCH_SUBMITTED',
      page: 'P05',
      source: 'search_box',
      result: 'SUCCESS',
    });
  }
  function chooseHot(value: string) {
    setQuery(value);
    setLoading(true);
    setSubmittedQuery(value);
  }
  function clearFilters() {
    setFilters({ industry: '', seniority: '', city: '' });
  }

  return (
    <div className="discover-page">
      <header className="discover-mobile-heading">
        <h1>发现</h1>
        <button aria-label="通知" className="discover-bell" data-requires-auth type="button">
          <Bell />{unread > 0 && <em>{unread}</em>}
        </button>
      </header>
      <form className="discover-search" onSubmit={submit}>
        <Search size={18} />
        <input
          aria-label="搜索"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索人、公司、技能、项目、需求..."
          value={query}
        />
        <button aria-label="搜索" type="submit">
          <Focus />
        </button>
      </form>
      <nav className="discover-tabs" aria-label="搜索分类">
        {categories.map(({ key, label }) => (
          <button
            className={category === key ? 'active' : ''}
            key={key}
            onClick={() => {
              setLoading(true);
              setCategory(key);
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <section className="natural-search">
        <Sparkles size={19} />
        <span>
          <strong>自然语言搜索</strong>
          <small>示例：寻找车载AI语音方向算法负责人</small>
        </span>
        <ChevronRight />
      </section>
      <section className="hot-searches">
        <header>
          <h2>热门搜索</h2>
          <ChevronRight size={16} />
        </header>
        <div>
          {hotSearches.map((value) => (
            <button key={value} onClick={() => chooseHot(value)}>
              {value}
            </button>
          ))}
        </div>
      </section>
      <section className="desktop-filter-panel">
        <div className="filter-form">
          <h2>筛选条件</h2>
          <div className="filter-grid">
            <FilterSelect
              label="所在行业"
              value={filters.industry}
              onChange={(industry) =>
                setFilters((current) => ({ ...current, industry }))
              }
              options={['', '智能驾驶', '智能座舱', '三电系统', '汽车芯片']}
            />
            <FilterSelect
              label="职位职能"
              value=""
              options={['', '算法研发', '产品经理', '项目管理']}
            />
            <FilterSelect
              label="工作经验"
              value={filters.seniority}
              onChange={(seniority) =>
                setFilters((current) => ({ ...current, seniority }))
              }
              options={['', 'THREE_TO_FIVE', 'FIVE_TO_TEN', 'TEN_PLUS']}
            />
            <FilterSelect
              label="所在地区"
              value={filters.city}
              onChange={(city) =>
                setFilters((current) => ({ ...current, city }))
              }
              options={['', '上海', '北京', '深圳', '杭州']}
            />
            <FilterSelect
              label="所在规模"
              value=""
              options={['', '50-150人', '150-500人', '500人以上']}
            />
            <FilterSelect
              label="融资阶段"
              value=""
              options={['', 'A轮', 'B轮', '上市公司']}
            />
          </div>
          <button className="more-filter">
            更多筛选条件 <ChevronDown size={15} />
          </button>
        </div>
        <aside>
          <header>
            <strong>
              已选条件（{Object.values(filters).filter(Boolean).length}）
            </strong>
            <button onClick={clearFilters}>清空</button>
          </header>
          {filters.industry && <span>所在行业：{filters.industry} ×</span>}
          {filters.seniority && <span>工作经验：{seniorityLabels[filters.seniority] ?? filters.seniority} ×</span>}
          {filters.city && <span>所在地区：{filters.city} ×</span>}
          <div>
            <button>重置</button>
            <button onClick={() => setSubmittedQuery(query)}>搜索</button>
          </div>
        </aside>
      </section>
      <section className="mobile-filters">
        <header>
          <h2>筛选条件</h2>
          <button onClick={clearFilters}>清空</button>
        </header>
        <div>
          <button>行业⌄</button>
          <button>职位职能</button>
          <button>所在公司</button>
          <button>地区⌄</button>
          <button>
            更多筛选 <Filter size={12} />
          </button>
        </div>
      </section>
      <section className="search-results">
        <header>
          <h2>
            {loading
              ? '正在搜索...'
              : `找到 ${total.toLocaleString('zh-CN')} 位相关结果`}
          </h2>
          <button>
            相关度 <ChevronDown size={13} />
          </button>
        </header>
        {error && (
          <div className="search-state">
            <p>{error}</p>
            <button
              onClick={() => setSubmittedQuery((value) => `${value} `.trim())}
            >
              重试
            </button>
          </div>
        )}
        {!loading && !error && items.length === 0 && (
          <div className="search-state">
            <Search size={30} />
            <p>没有找到相关结果</p>
            <span>换个关键词或清空筛选条件试试</span>
          </div>
        )}
        {!error &&
          items.map((item) => (
            <SearchResult item={item} key={`${item.type}-${item.id}`} />
          ))}
        {items.length > 0 && (
          <button className="view-all-results">
            查看全部 {total.toLocaleString('zh-CN')} 位结果{' '}
            <ChevronRight size={14} />
          </button>
        )}
      </section>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange = () => undefined,
}: {
  label: string;
  value: string;
  options: string[];
  onChange?: (value: string) => void;
}) {
  return (
    <label>
      <strong>{label}</strong>
      <select
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option || `选择${label.replace('所在', '')}`}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchResult({ item }: { item: SearchItem }) {
  const href =
    item.type === 'PEOPLE'
      ? `/people/${item.id}`
      : item.type === 'COMPANIES'
        ? `/companies/${item.id}`
        : '#';
  return (
    <article className="search-result">
      <div className="result-avatar">
        <span>{item.title.slice(-1)}</span>
        <i />
      </div>
      <div className="result-copy">
        <div className="result-title">
          <Link href={href}>{item.title}</Link>
          {typeof item.matchScore === 'number' && item.matchScore >= 80 && (
            <em>
              {item.matchScore >= 88 ? '高匹配' : '匹配'} {item.matchScore}%
            </em>
          )}
          {item.verified && <BadgeCheck size={15} />}
        </div>
        <p>{item.subtitle}</p>
        <small>{item.type === 'PEOPLE'
          ? [item.city && `⌖ ${item.city}`, item.experienceYears ? `${item.experienceYears}年经验` : null, item.connectionCount ? `${item.connectionCount}位人脉` : null].filter(Boolean).join(' · ') || '暂无公开资料'
          : item.type === 'COMPANIES'
            ? [item.city && `⌖ ${item.city}`, item.memberCount != null ? `${item.memberCount}位成员` : null, item.opportunityCount != null ? `${item.opportunityCount}个合作机会` : null].filter(Boolean).join(' · ') || '暂无公司资料'
            : [item.city && `⌖ ${item.city}`, item.tags.length ? `${item.tags.length}个相关标签` : null].filter(Boolean).join(' · ') || '暂无需求资料'}</small>
        <div className="result-tags">
          {item.tags.slice(0, 4).map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        {item.type === 'PEOPLE' && (
          <div className="result-common">
            <span>●●</span> 与您有{' '}
            <strong>{item.commonConnectionsCount ?? 0}</strong> 位共同联系人
          </div>
        )}
      </div>
      {item.type === 'PEOPLE' ? (
        <ConnectionAction compact userId={item.id} />
      ) : (
        <button data-requires-auth className="result-follow">
          <UserPlus size={14} />
          关注
        </button>
      )}
      <Link className="result-detail" href={href}>
        查看详情
      </Link>
    </article>
  );
}
