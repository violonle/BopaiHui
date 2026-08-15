'use client';

import { ArrowLeft, Compass, Home, MessageCircle, Plus, Search, Star, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const apiUrl = '/api';
type Entry = { id: string; targetType: 'PERSON' | 'COMPANY' | 'OPPORTUNITY'; targetId: string; title: string; description: string; meta: string; tags: string[]; createdAt: string };
type VisitEntry = Omit<Entry, 'createdAt'> & { visitedAt: string };
const typeLabels = { PERSON: '人物', COMPANY: '公司', OPPORTUNITY: '合作机会' } as const;
const typeColors = { PERSON: 'blue', COMPANY: 'cyan', OPPORTUNITY: 'green' } as const;

export function CollectionsScreen({ initialTab = '收藏' }: { initialTab?: '收藏' | '最近访问' }) {
  const [forbidden, setForbidden] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [recentEntries, setRecentEntries] = useState<VisitEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentLoaded, setRecentLoaded] = useState(false);
  const [tab, setTab] = useState<'收藏' | '最近访问'>(initialTab);
  const [filter, setFilter] = useState('全部');
  const [search, setSearch] = useState('');
  const filtered = entries.filter((entry) => (filter === '全部' || typeLabels[entry.targetType] === filter) && `${entry.title}${entry.description}${entry.meta}`.toLowerCase().includes(search.toLowerCase()));
  useEffect(() => {
    fetch(`${apiUrl}/saved-items`, { credentials: 'include' }).then((response) => {
      if (response.status === 401 || response.status === 403) { setForbidden(true); throw new Error(); }
      if (!response.ok) throw new Error();
      return response.json() as Promise<{ items: Entry[] }>;
    }).then((data) => setEntries(data.items)).catch(() => setForbidden(true)).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (tab !== '最近访问' || recentLoaded) return;
    fetch(`${apiUrl}/recent-visits`, { credentials: 'include' }).then((response) => {
      if (response.status === 401 || response.status === 403) { setForbidden(true); throw new Error(); }
      if (!response.ok) throw new Error();
      return response.json() as Promise<{ items: VisitEntry[] }>;
    }).then((data) => setRecentEntries(data.items)).catch(() => setForbidden(true)).finally(() => setRecentLoaded(true));
  }, [recentLoaded, tab]);
  async function remove(entry: Entry) {
    const response = await fetch(`${apiUrl}/saved-items/${entry.targetType}/${entry.targetId}`, { method: 'DELETE', credentials: 'include' });
    if (response.ok) setEntries((current) => current.filter((item) => item.id !== entry.id));
  }
  async function removeRecent(entry: VisitEntry) {
    const response = await fetch(`${apiUrl}/recent-visits/${entry.targetType}/${entry.targetId}`, { method: 'DELETE', credentials: 'include' });
    if (response.ok) setRecentEntries((current) => current.filter((item) => item.id !== entry.id));
  }
  function href(entry: Pick<Entry, 'targetType' | 'targetId'>) {
    return entry.targetType === 'PERSON' ? `/people/${entry.targetId}` : entry.targetType === 'COMPANY' ? `/companies/${entry.targetId}` : `/opportunities/${entry.targetId}`;
  }
  if (forbidden) return <div className="collections-page"><div className="mobile-private-state"><h1>登录后查看我的收藏</h1><p>收藏与最近访问仅对登录后的个人账号开放。</p><button data-requires-auth>登录 / 注册</button></div></div>;
  return <div className="collections-page"><header><Link href="/me" aria-label="返回"><ArrowLeft /></Link><div><span>PERSONAL LIBRARY</span><h1>我的收藏</h1><p>集中管理你关注的人物、公司和合作机会。</p></div><span /></header><nav className="collections-tabs"><button className={tab === '收藏' ? 'active' : ''} onClick={() => setTab('收藏')}>收藏</button><button className={tab === '最近访问' ? 'active' : ''} onClick={() => setTab('最近访问')}>最近访问</button></nav>{tab === '收藏' ? <><div className="collections-tools"><label className="collections-search"><Search /><input onChange={(event) => setSearch(event.target.value)} placeholder="搜索收藏的人物、公司或合作机会" value={search} /></label><div className="collections-filters">{['全部', '人物', '公司', '合作机会'].map((item) => <button className={filter === item ? 'active' : ''} key={item} onClick={() => setFilter(item)}>{item}</button>)}</div></div><h2 className="collections-count">收藏（{filtered.length}）</h2>{loading ? <div className="collections-empty">正在加载收藏...</div> : <section className="collection-list">{filtered.map((entry) => <article className="collection-card" data-testid="collection-card" key={entry.id}><span className={`collection-mark ${typeColors[entry.targetType]}`}>{entry.title.slice(0, 1)}</span><div><h3><Link href={href(entry)}>{entry.title}</Link><em>{typeLabels[entry.targetType]}</em></h3><p>{entry.description}</p><p>{entry.meta}</p>{entry.tags.length > 0 && <div>{entry.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}<small>收藏于 {new Date(entry.createdAt).toLocaleString('zh-CN')}</small></div><button data-requires-auth aria-label={`取消收藏${entry.title}`} onClick={() => remove(entry)}><Star />取消收藏</button></article>)}</section>}{!loading && filtered.length === 0 && <div className="collections-empty">暂无收藏内容，浏览人物、公司或合作机会后可收藏。</div>}</> : <section className="recent-visit-card"><h2>最近访问（{recentEntries.length}）</h2>{!recentLoaded ? <div className="collections-empty">正在加载最近访问...</div> : recentEntries.length === 0 ? <div className="collections-empty">暂无最近访问记录</div> : recentEntries.map((entry) => <p key={entry.id}><Link href={href(entry)}><strong>{entry.title}</strong><span>{typeLabels[entry.targetType]} · {new Date(entry.visitedAt).toLocaleString('zh-CN')}</span></Link><button data-requires-auth aria-label={`删除访问记录${entry.title}`} onClick={() => removeRecent(entry)}>×</button></p>)}</section>}<nav className="collections-mobile-nav"><Link href="/home"><Home /><span>首页</span></Link><Link href="/discover"><Compass /><span>发现</span></Link><Link aria-label="发布" className="primary" data-requires-auth href="/opportunities/new"><Plus /><span className="sr-only">发布</span></Link><Link data-requires-auth href="/messages"><MessageCircle /><span>消息</span></Link><Link className="active" data-requires-auth href="/me"><UserRound /><span>我的</span></Link></nav></div>;
}
