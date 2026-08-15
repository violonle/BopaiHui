'use client';

import {
  ArrowLeft,
  Bookmark,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock3,
  MapPin,
  Share2,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { formatBudget, type Opportunity } from '../opportunities-screen';
import { SavedToggle } from '../../../components/saved/saved-toggle';
import { recordRecentVisit } from '../../../lib/recent-visits/client';

const apiUrl = '/api';
export function OpportunityDetailScreen({ id }: { id: string }) {
  const [item, setItem] = useState<Opportunity | null>(null);
  useEffect(() => {
    fetch(`${apiUrl}/opportunities/${id}`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setItem)
      .catch(() => setItem(null));
    void recordRecentVisit('OPPORTUNITY', id);
  }, [id]);
  if (!item)
    return <div className="opportunity-detail-state">正在加载合作机会...</div>;
  return (
    <div className="opportunity-full">
      <div className="opportunity-detail-mobile">
        <header>
          <Link aria-label="返回" href="/opportunities"><ArrowLeft /></Link>
          <h1>合作机会详情</h1>
          <div><SavedToggle compact icon="bookmark" targetType="OPPORTUNITY" targetId={id} label="收藏" /><button aria-label="分享"><Share2 /></button></div>
        </header>
        <main>
          <em>{typeLabel(item.type)}</em>
          <h2>{item.title}</h2>
          <a className="opportunity-mobile-company" href="#publisher"><Building2 /><strong>{item.company?.name ?? item.author?.name ?? '个人发布'}</strong>{item.company?.verified && <span>认证企业</span>}<ChevronRight /></a>
          <div className="opportunity-mobile-meta"><span><MapPin />{item.city ?? '不限地区'}</span><span><WalletCards />预算 {item.budgetMin != null ? `${formatBudget(item.budgetMin)}+` : '面议'}</span><span><Clock3 />{formatPublishedAt(item.publishedAt)}</span></div>
          <p className="opportunity-mobile-status"><Clock3 /><strong>{item.status === 'PUBLISHED' ? '进行中' : item.status}</strong> · 合作机会状态以接口返回为准</p>
          <button className="opportunity-mobile-contact" data-requires-auth>发起沟通</button>
          <MobileSection title="需求描述"><p>{item.description || '暂无需求描述。'}</p></MobileSection>
          <MobileSection title="相关标签"><div className="opportunity-mobile-tags">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}{!item.tags.length && <small>暂无标签</small>}</div></MobileSection>
          <section className="opportunity-mobile-section" id="publisher"><h3>发布方信息</h3><a href={item.company ? `/companies/${item.company.id}` : item.author?.id ? `/people/${item.author.id}` : '#'}><span className="opportunity-publisher-logo"><Building2 /></span><div><strong>{item.company?.name ?? item.author?.name ?? '个人发布'}</strong><small>{item.company?.verified ? '认证企业' : item.author?.jobTitle || '个人发布'}</small></div><ChevronRight /></a></section>
        </main>
        <footer><SavedToggle icon="bookmark" targetType="OPPORTUNITY" targetId={id}><><Bookmark /><span>收藏</span></></SavedToggle><button data-requires-auth>发起沟通</button></footer>
      </div>
      <header className="opportunity-full-back">
        <Link href="/opportunities">
          <ArrowLeft />
          返回合作机会
        </Link>
      </header>
      <section className="opportunity-full-hero">
        <div>
          <em>采购需求</em>
          <h1>{item.title}</h1>
          <p>
            {item.company?.name ?? '个人发布'} · {item.city ?? '不限地区'} ·
            发布于{formatPublishedAt(item.publishedAt)}
          </p>
        </div>
        <div>
          <SavedToggle icon="bookmark" targetType="OPPORTUNITY" targetId={id}><><Bookmark /><span>收藏</span></></SavedToggle>
          <button>
            <Share2 />
            分享
          </button>
        </div>
      </section>
      <nav className="opportunity-full-tabs">
        <button className="active">机会详情</button>
        <button>公司信息</button>
        <button>相关讨论</button>
      </nav>
      <div className="opportunity-full-columns">
        <main>
          <section>
            <h2>需求背景</h2>
            <p>{item.description}</p>
          </section>
          <section>
          </section>
        </main>
        <aside>
          <section>
            <h2>机会概要</h2>
            <p>
              <WalletCards />
              合作预算{' '}
              <strong>
                {item.budgetMin != null
                  ? `${formatBudget(item.budgetMin)} - ${formatBudget(item.budgetMax ?? item.budgetMin)}`
                  : '面议'}
              </strong>
            </p>
            <p>
              <MapPin />
              合作地点 <strong>{item.city ?? '不限地区'}</strong>
            </p>
            <p>
              <CalendarDays />
              有效期至{' '}
              <strong>
                {item.expiresAt
                  ? new Date(item.expiresAt).toLocaleDateString('zh-CN')
                  : '长期有效'}
              </strong>
            </p>
          </section>
          <section>
            <h2>
              <Building2 />
              发布方
            </h2>
            <strong>{item.company?.name ?? item.author?.name}</strong>
            <p>{item.author?.jobTitle}</p>
            <button data-requires-auth>发起沟通</button>
          </section>
        </aside>
      </div>
    </div>
  );
}

function typeLabel(type: string) {
  return type === 'SUPPLY' ? '采购需求' : type === 'TALENT' ? '技术合作' : type === 'INVESTMENT' ? '资金/投资' : '项目合作';
}

function formatPublishedAt(value?: string) {
  if (!value) return '时间未设置';
  return new Date(value).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function MobileSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="opportunity-mobile-section"><h3>{title}</h3>{children}</section>;
}
