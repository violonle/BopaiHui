'use client';

import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  ChevronRight,
  Cloud,
  Ellipsis,
  HeartHandshake,
  Mail,
  MapPin,
  Star,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SavedToggle } from '../../../components/saved/saved-toggle';
import { recordRecentVisit } from '../../../lib/recent-visits/client';

const apiUrl = '/api';
type Company = {
  id: string;
  name: string;
  city?: string;
  industryTags: string[];
  status: string;
  description?: string;
  employeeRange?: string;
  website?: string;
  foundedAt?: string;
  members: Array<{ id: string; name: string; jobTitle?: string }>;
  opportunities: Array<{ id: string; title: string; tags: string[] }>;
  dynamics?: Array<{ id: string; content: string; createdAt: string; author: string; actionUrl: string }>;
};

export function CompanyScreen({ id }: { id: string }) {
  const router = useRouter();
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState('');
  const [joinMessage, setJoinMessage] = useState('');
  useEffect(() => {
    fetch(`${apiUrl}/companies/${id}`, { credentials: 'include' })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json() as Promise<Company>;
      })
      .then(setCompany)
      .catch(() => setError('公司资料加载失败'));
    void recordRecentVisit('COMPANY', id);
  }, [id]);
  async function requestJoin() {
    const response = await fetch(`${apiUrl}/companies/${id}/join`, { method: 'POST', credentials: 'include' });
    const data = await response.json().catch(() => null);
    setJoinMessage(response.ok ? '加入申请已提交，等待公司管理员审批' : data?.message ?? '申请加入失败');
  }
  if (error)
    return (
      <div className="profile-state">
        <p>{error}</p>
      </div>
    );
  if (!company) return <div className="profile-loading" />;
  return (
    <div className="company-page">
      <div className="company-mobile">
        <header className="company-mobile-header">
          <button aria-label="返回" onClick={() => router.back()}><ArrowLeft /></button>
          <div>
            <SavedToggle compact targetType="COMPANY" targetId={id} label="收藏公司" />
            <button aria-label="更多操作"><Ellipsis /></button>
          </div>
        </header>
        <section className="company-mobile-summary">
          <div className="company-mobile-logo"><Cloud /></div>
          <div>
            <div className="company-mobile-name"><h1>{company.name}</h1>{company.status === 'VERIFIED' && <em>已认证</em>}</div>
            <p>{company.industryTags.join(' · ') || '行业标签未设置'}</p>
            <span><MapPin />{company.city ?? '城市未设置'}　 |　 <UsersRound />{company.employeeRange ?? '规模未设置'}</span>
          </div>
        </section>
        <div className="company-mobile-actions">
          <SavedToggle targetType="COMPANY" targetId={id} label="关注公司"><><Star />{`关注公司`}</></SavedToggle>
          {company.status === 'VERIFIED' && <button data-requires-auth onClick={() => void requestJoin()}><UsersRound />申请加入</button>}
          <button data-requires-auth><HeartHandshake />联系合作</button>
        </div>
        {joinMessage && <p className="company-join-message">{joinMessage}</p>}
        <section className="company-mobile-section company-mobile-intro">
          <h2>公司简介</h2>
          <p>{company.description ?? '暂无公司简介。'}</p>
        </section>
        <section className="company-mobile-section">
          <h2>核心产品与能力</h2>
          <div className="company-mobile-tags">
            {company.industryTags.map((tag) => <span key={tag}>{tag}</span>)}
            {!company.industryTags.length && <small>暂无能力标签</small>}
          </div>
        </section>
        <Link className="company-mobile-opening" href="/opportunities">
          <span><BriefcaseBusiness /></span>
          <div><strong>合作机会</strong><b>{company.opportunities.length} 个公开机会</b><small>{company.opportunities.length ? '查看该企业当前公开合作需求' : '该企业暂未发布公开合作机会'}</small></div>
          <ChevronRight />
        </Link>
        <section className="company-mobile-section company-mobile-contacts">
          <header><h2>推荐联系人（{company.members.length}）</h2><button>查看全部 <ChevronRight /></button></header>
          <div>
            {company.members.slice(0, 3).map((member, index) => (
              <article key={member.id}>
                <span className={`company-mobile-avatar avatar-${index}`}>{member.name.slice(-1)}</span>
                <strong>{member.name}</strong><small>{member.jobTitle}</small>
                <button data-requires-auth>可直接联系</button>
              </article>
            ))}
          </div>
        </section>
        <section className="company-mobile-section company-mobile-news">
          <header><h2>公司动态</h2><button>查看全部 <ChevronRight /></button></header>
          {(company.dynamics ?? []).map((dynamic) => <article key={dynamic.id}><span>{dynamic.author.slice(0, 1)}</span><div><strong>{dynamic.author}</strong><p>{dynamic.content}</p><small>{new Date(dynamic.createdAt).toLocaleString('zh-CN')}</small></div><ChevronRight /></article>)}
          {!company.dynamics?.length && <p>暂无公司动态</p>}
        </section>
      </div>
      <header className="company-local-header">
        <button onClick={() => router.back()}>
          <ArrowLeft />
          返回
        </button>
        <h1>公司详情</h1>
      </header>
      <section className="company-hero">
        <div className="company-logo">云</div>
        <div>
          <div className="company-name">
            <h2>{company.name}</h2>
            {company.status === 'VERIFIED' && <BadgeCheck />}
          </div>
          <p>{company.industryTags.join(' · ') || '行业标签未设置'}</p>
          <strong>{company.description || '暂无公司简介。'}</strong>
          <div className="company-meta">
            <span>
              <MapPin />
              {company.city || '城市未设置'}
            </span>
            {company.foundedAt && <span>成立时间 {new Date(company.foundedAt).getFullYear()}年</span>}
            <span>
              <UsersRound />
              员工规模 {company.employeeRange || '未设置'}
            </span>
            <span>官网 {company.website}</span>
          </div>
        </div>
        <div className="company-actions">
          <button data-requires-auth>发起联系</button>
          {company.status === 'VERIFIED' && <button data-requires-auth onClick={() => void requestJoin()}>申请加入公司</button>}
          <SavedToggle targetType="COMPANY" targetId={id} label="关注公司" />
          <button aria-label="更多">
            <Ellipsis />
          </button>
        </div>
      </section>
      <nav className="company-tabs">
        <button className="active">公司概览</button>
        <button>产品与服务</button>
        <button>
          团队成员 <small>{company.members.length}</small>
        </button>
        <button>
          合作机会 <small>{company.opportunities.length}</small>
        </button>
        <button>公司动态</button>
        <button>融资信息</button>
      </nav>
      <div className="company-columns">
        <main>
          <section className="company-card company-intro">
            <h2>公司简介</h2>
            <p>{company.description || '暂无公司简介。'}</p>
          </section>
          <section className="company-card">
            <header>
              <h2>产品与服务</h2>
              <button>
                查看全部 <ChevronRight />
              </button>
            </header>
            <p>{company.industryTags.length ? company.industryTags.join(' · ') : '暂无产品与服务数据。'}</p>
          </section>
          <section className="company-card">
            <header>
              <h2>合作机会（{company.opportunities.length}）</h2>
              <button>
                查看全部 <ChevronRight />
              </button>
            </header>
            {company.opportunities.map((opportunity) => (
              <article className="company-opportunity" key={opportunity.id}>
                <em>{opportunity.tags[0]}</em>
                <div>
                  <strong>{opportunity.title}</strong>
                  <span>{opportunity.tags.join(' · ') || '暂无标签'}</span>
                </div>
                <div>
                  <button>查看详情</button>
                </div>
              </article>
            ))}
          </section>
        </main>
        <aside>
          <section className="company-card contact-card">
            <h2>联系方式</h2>
            <p><Mail /> {company.website || '官网未设置'}</p>
            <p><MapPin /> {company.city || '城市未设置'}</p>
          </section>
          <section className="company-card">
            <header>
              <h2>推荐联系人（{company.members.length}）</h2>
              <button>
                查看全部 <ChevronRight />
              </button>
            </header>
            {company.members.map((member) => (
              <article className="company-member" key={member.id}>
                <span>{member.name.slice(-1)}</span>
                <div>
                  <strong>{member.name}</strong>
                  <small>{member.jobTitle}</small>
                </div>
                <button data-requires-auth>联系</button>
              </article>
            ))}
          </section>
          <section className="company-card company-tags">
            <h2>公司标签</h2>
            <div>
              {company.industryTags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
