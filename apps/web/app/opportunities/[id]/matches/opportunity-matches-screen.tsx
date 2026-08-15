'use client';

import { BadgeCheck, CheckCircle2, Lightbulb, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ConnectionAction } from '../../../../components/connections/connection-action';
import type { Opportunity } from '../../opportunities-screen';

const apiUrl = '/api';
type CompanyMatch = { id: string; name: string; city?: string; description?: string; tags: string[]; verified: boolean; score: number; reasons: string[] };
type PersonMatch = { id: string; name: string; city?: string; jobTitle?: string; company?: string; tags: string[]; score: number; reasons: string[]; connected?: boolean };

export function OpportunityMatchesScreen({ id }: { id: string }) {
  const [data, setData] = useState<{ opportunity: Opportunity; companies: CompanyMatch[]; people: PersonMatch[] } | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [tab, setTab] = useState<'companies' | 'people'>('companies');
  const [mobileTab, setMobileTab] = useState<'people' | 'companies'>('people');
  useEffect(() => {
    fetch(`${apiUrl}/opportunities/${id}/matches?target=ALL`, { credentials: 'include' })
      .then((response) => { if (response.status === 401 || response.status === 403) { setForbidden(true); throw new Error('需要登录'); } if (!response.ok) throw new Error('匹配失败'); return response.json(); })
      .then(setData)
      .catch(() => setForbidden(true));
  }, [id]);
  if (forbidden) return <div className="opportunity-match-access"><h1>登录后查看匹配结果</h1><p>发布机会后的匹配联系人仅对发布者可见。</p><button data-requires-auth>登录 / 注册</button></div>;
  if (!data) return <div className="opportunity-detail-state">正在生成智能匹配结果...</div>;
  const companyItems = tab === 'companies' ? data.companies : [];
  const peopleItems = tab === 'people' ? data.people : [];
  return <div className="opportunity-match-page">
    <div className="opportunity-match-mobile">
      <header><Link aria-label="返回" href={`/opportunities/${id}`}><span>‹</span></Link><h1>已为你找到 <strong>{data.people.length}</strong> 位相关联系人</h1></header>
      <section className="mobile-match-demand"><small>需求摘要</small><div><h2>{data.opportunity.title}</h2><b><i />{data.opportunity.status === 'PUBLISHED' ? '匹配中' : data.opportunity.status}</b><span>›</span></div></section>
      <div className="mobile-match-stats"><span><b>{data.companies.length}</b><small>相关公司</small></span><span><b>{data.people.length}</b><small>相关联系人</small></span></div>
      <nav className="mobile-match-tabs"><button className={mobileTab === 'people' ? 'active' : ''} onClick={() => setMobileTab('people')}>推荐联系人</button><button className={mobileTab === 'companies' ? 'active' : ''} onClick={() => setMobileTab('companies')}>相关公司</button></nav>
      {mobileTab === 'people' && <section className="mobile-match-results"><h2>优先联系 <em>高匹配</em></h2><p>与你需求高度匹配，建议优先联系</p>{data.people.map((item) => <MobileMatchCard item={item} key={item.id} />)}{!data.people.length && <div className="mobile-match-empty">暂无联系人匹配结果</div>}</section>}
      {mobileTab === 'companies' && <section className="mobile-match-results"><h2>相关公司</h2><p>与你需求相关的合作企业</p>{data.companies.map((item) => <MobileCompanyMatchCard item={item} key={item.id} />)}{!data.companies.length && <div className="mobile-match-empty">暂无公司匹配结果</div>}</section>}
      <p className="mobile-match-end">已展示全部匹配结果</p>
    </div>
    <header><CheckCircle2 /><div><h1>合作机会已发布</h1><p>感谢您的发布！AI 已为您匹配到合适的公司和联系人</p></div></header>
    <section className="match-success"><CheckCircle2 /><div><strong>合作机会发布成功！</strong><span>我们已将您的需求推送给潜在合作伙伴</span></div><dl><div><dt>发布时间</dt><dd>{data.opportunity.publishedAt ? new Date(data.opportunity.publishedAt).toLocaleString('zh-CN') : '未设置'}</dd></div><div><dt>机会编号</dt><dd>{data.opportunity.id.slice(-12)}</dd></div></dl><Link href={`/opportunities/${id}`}>查看详情</Link></section>
    <div className="opportunity-match-columns"><main><section className="match-results"><header><Sparkles /><div><h2>AI 智能匹配结果</h2><p>基于您的需求，我们为您找到以下高匹配度的公司和联系人</p></div></header><nav><button className={tab === 'companies' ? 'active' : ''} onClick={() => setTab('companies')}>推荐公司 <small>{data.companies.length}</small></button><button className={tab === 'people' ? 'active' : ''} onClick={() => setTab('people')}>推荐联系人 <small>{data.people.length}</small></button></nav>{companyItems.map((item) => <MatchCard item={item} key={item.id} subtitle={item.description} verified={item.verified} />)}{peopleItems.map((item) => <MatchCard item={item} key={item.id} subtitle={`${item.jobTitle ?? ''} · ${item.company ?? ''}`} />)}</section></main><aside className="match-side"><section><header><h2>发布机会概览</h2><Link href={`/opportunities/${id}`}>查看机会 ›</Link></header><strong>{data.opportunity.title}</strong><dl><dt>合作类型</dt><dd>{data.opportunity.type}</dd><dt>发布时间</dt><dd>{data.opportunity.publishedAt ? new Date(data.opportunity.publishedAt).toLocaleString('zh-CN') : '未设置'}</dd><dt>状态</dt><dd className="published">● {data.opportunity.status}</dd></dl></section><section><h2>匹配结果</h2><div><span>相关公司<strong>{data.companies.length}</strong></span><span>相关联系人<strong>{data.people.length}</strong></span></div></section><section><h2><Lightbulb />提升匹配效果建议</h2><p>完善需求描述，增加更多细节 <Link href={`/opportunities/${id}`}>去完善 ›</Link></p><p>添加更多标签，扩大曝光 <Link href={`/opportunities/${id}`}>去添加 ›</Link></p></section></aside></div>
  </div>;
}

function MobileMatchCard({ item }: { item: PersonMatch }) {
  return <article className="mobile-match-card"><div className="mobile-match-person"><span>{item.name.slice(0, 1)}</span><div><h3>{item.name} <em>{item.score}% 匹配</em></h3><strong>{item.jobTitle ?? '行业从业者'}　|　{item.company ?? '未设置公司'}</strong><small><BadgeCheck />{item.connected ? '已建立人脉' : '行业用户'}</small></div></div><p className="mobile-match-reason"><b>✓　匹配理由：</b>{item.reasons[0] || '暂无匹配说明'}</p><div className="mobile-match-tags">{item.tags.slice(0, 4).map((tag, tagIndex) => <span key={`${tag}-${tagIndex}`}>{tag}</span>)}</div><footer><span>{item.connected ? '已建立人脉' : '可发起连接'}</span><Link data-requires-auth href={`/connections/new/${item.id}`}>认识一下</Link></footer></article>;
}

function MobileCompanyMatchCard({ item }: { item: CompanyMatch }) {
  return <article className="mobile-match-card company-match-card"><div className="mobile-match-person"><span>{item.name.slice(0, 1)}</span><div><h3>{item.name} <em>{item.score}% 匹配</em></h3><strong>{item.verified ? '已认证企业' : '企业资料'}　|　{item.city ?? '城市未设置'}</strong><small><BadgeCheck />{item.verified ? '已认证' : '未认证'}</small></div></div><p className="mobile-match-reason"><b>✓　匹配理由：</b>{item.reasons[0] || '暂无匹配说明'}</p><div className="mobile-match-tags">{item.tags.slice(0, 4).map((tag, tagIndex) => <span key={`${tag}-${tagIndex}`}>{tag}</span>)}</div><footer><span>{item.city ?? '城市未设置'}</span><Link data-requires-auth href={`/companies/${item.id}`}>查看公司</Link></footer></article>;
}

function MatchCard({ item, subtitle, verified = false }: { item: CompanyMatch | PersonMatch; subtitle?: string; verified?: boolean }) {
  const isPerson = 'jobTitle' in item;
  return <article className="match-result-card"><span className="match-logo">{item.name.slice(0, 1)}</span><div><h3>{item.name}{verified && <BadgeCheck />}</h3><strong>{subtitle}</strong><p>{item.reasons[0] || '暂无匹配说明'}</p><div>{item.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}</div></div><aside><em>匹配度 {item.score}%</em><small>{item.city ?? '城市未设置'}</small><button>查看详情</button>{isPerson ? <ConnectionAction compact userId={item.id} /> : <button>发起联系</button>}</aside></article>;
}
