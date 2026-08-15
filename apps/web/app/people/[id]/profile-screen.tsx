'use client';

import {
  ArrowLeft,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Network,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ConnectionAction } from '../../../components/connections/connection-action';
import { SavedToggle } from '../../../components/saved/saved-toggle';
import { recordRecentVisit } from '../../../lib/recent-visits/client';

const apiUrl = '/api';
type Experience = {
  id: string;
  title: string;
  companyName: string;
  startedAt: string;
  endedAt?: string | null;
  description?: string | null;
};
type PublicProfile = {
  id: string;
  name: string;
  avatarUrl?: string;
  jobTitle?: string;
  city?: string;
  seniority?: string;
  tags: string[];
  bio?: string;
  company?: { id: string; name: string; verified: boolean } | null;
  experiences: Experience[];
  commonConnectionsCount: number;
  connectionCount?: number;
  experienceYears?: number | null;
  sharedTags?: string[];
  matchScore?: number | null;
  dynamicsCount?: number;
  cooperationCount?: number;
  connectionStatus: string;
  updatedAt?: string;
};

type ProfileTab = 'overview' | 'experience' | 'skills' | 'connections' | 'dynamics' | 'cooperations' | 'notes';

const profileTabDefinitions: Array<[ProfileTab, string]> = [
  ['overview', '个人概览'],
  ['experience', '工作经历'],
  ['skills', '技能标签'],
  ['connections', '共同人脉'],
  ['dynamics', '动态'],
  ['cooperations', '合作记录'],
  ['notes', '备注'],
];

export function ProfileScreen({ id }: { id: string }) {
  const router = useRouter();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  useEffect(() => {
    fetch(`${apiUrl}/profiles/${id}`, { credentials: 'include' })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json() as Promise<PublicProfile>;
      })
      .then(setProfile)
      .catch(() => setError('人物资料加载失败'));
    void recordRecentVisit('PERSON', id);
  }, [id]);
  if (error)
    return (
      <div className="profile-state">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>重新加载</button>
      </div>
    );
  if (!profile)
    return <div className="profile-loading" aria-label="正在加载人物资料" />;
  return (
    <div className="profile-page">
      <header className="profile-local-header">
        <button onClick={() => router.back()}>
          <ArrowLeft /> <span>返回</span>
        </button>
        <h1>人脉详情</h1>
        <div>
          <SavedToggle compact targetType="PERSON" targetId={id} label="收藏" />
          <button aria-label="更多">
            <MoreHorizontal />
          </button>
        </div>
      </header>
      <section className="profile-hero">
        <div className="profile-avatar">
          <span>{profile.name.slice(-1)}</span>
          <i />
        </div>
        <div className="profile-summary">
          <div className="profile-name">
            <h2>{profile.name}</h2>
            <BadgeCheck />
            <em>人脉更新</em>
            <small>{formatRelativeTime(profile.updatedAt)}</small>
          </div>
          <h3>{profile.jobTitle}</h3>
          <p>{profile.company?.name}</p>
          <div className="profile-meta">
            <span>
              <MapPin />
              {profile.city}
            </span>
            <span>· {profile.experienceYears ? `${profile.experienceYears}年经验` : '暂无工作经历'}</span>
            <span>♙ {profile.connectionCount ? `${profile.connectionCount}位人脉` : '暂无人脉'}</span>
          </div>
          <div className="profile-tags">
            {profile.tags.slice(0, 5).map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </div>
        <div className="profile-desktop-actions">
          <button data-requires-auth>发消息</button>
          <ConnectionAction userId={id} />
          <button>
            更多 <ChevronDown />
          </button>
        </div>
      </section>
      {typeof profile.matchScore === 'number' && (
        <section className="profile-match">
          <div>
            <strong>匹配度 {profile.matchScore}%</strong>
            <em>{profile.matchScore >= 80 ? '高度匹配' : '匹配度分析'}</em>
            <small>{profile.sharedTags?.length ? `共同关注：${profile.sharedTags.join('、')}` : '暂无共同标签'}</small>
          </div>
          <button>
            查看匹配详情 <ChevronRight />
          </button>
        </section>
      )}
      <nav className="profile-quick-actions">
        <button data-requires-auth>
          <MessageCircle />
          <span>发消息</span>
        </button>
        <ConnectionAction compact userId={id} />
        <Link data-requires-auth href={`/introductions/new/${id}`}>
          <Network />
          <span>请求引荐</span>
        </Link>
        <button>
          <MoreHorizontal />
          <span>更多</span>
        </button>
      </nav>
      <nav aria-label="人物资料" className="profile-tabs" role="tablist">
        {profileTabDefinitions.map(([tab, label]) => {
          const selected = activeTab === tab;
          const tabLabel = tab === 'connections'
            ? `${label} (${profile.commonConnectionsCount})`
            : tab === 'dynamics'
              ? formatCountLabel(label, profile.dynamicsCount)
              : tab === 'cooperations'
                ? formatCountLabel(label, profile.cooperationCount)
                : label;
          return (
            <button
              aria-selected={selected}
              className={selected ? 'active' : ''}
              key={tab}
              onClick={() => setActiveTab(tab)}
              role="tab"
              type="button"
            >
              {tabLabel}
            </button>
          );
        })}
      </nav>
      {activeTab === 'overview' ? (
        <div className="profile-columns">
          <div className="profile-main">
            <section className="profile-block about">
              <h2>关于他</h2>
              <p>{profile.bio}</p>
              <button>
                更多 <ChevronDown />
              </button>
            </section>
            <section className="profile-block experience">
              <h2>工作经历</h2>
              {profile.experiences.map((experience) => (
                <article key={experience.id}>
                  <i />
                  <div>
                    <strong>{experience.title}</strong>
                    <small>{formatPeriod(experience)}</small>
                    <p>{experience.companyName}</p>
                    <span>{experience.description}</span>
                  </div>
                </article>
              ))}
              <button>
                查看全部经历 ({profile.experiences.length}) <ChevronRight />
              </button>
            </section>
            <section className="profile-block profile-mobile-skills">
              <header>
                <h2>他的技能标签</h2>
                <button>
                  更多 <ChevronRight />
                </button>
              </header>
              <div className="profile-tags">
                {profile.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </section>
            <section className="profile-block common">
              <h2>
                共同点 <small>（匹配依据）</small>
              </h2>
              <div>
                {(profile.sharedTags ?? []).map((tag) => <span key={tag}>共同关注{tag}</span>)}
                <span>{profile.commonConnectionsCount} 位共同联系人</span>
              </div>
            </section>
          </div>
          <aside className="profile-aside">
            <section>
              <header>
                <h2>技能标签</h2>
                <button>编辑</button>
              </header>
              <div className="profile-tags">
                {profile.tags.length ? profile.tags.map((tag) => <span key={tag}>{tag}</span>) : <span>暂无公开技能标签</span>}
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <ProfileTabPanel profile={profile} tab={activeTab} />
      )}
      <footer aria-label="人物固定操作" className="profile-fixed-actions">
        <ConnectionAction userId={id} />
        <Link data-requires-auth href={`/introductions/new/${id}`}>
          请求引荐
        </Link>
      </footer>
    </div>
  );
}

function ProfileTabPanel({ profile, tab }: { profile: PublicProfile; tab: Exclude<ProfileTab, 'overview'> }) {
  if (tab === 'experience') {
    return (
      <section aria-label="工作经历" className="profile-block profile-tab-panel experience" role="tabpanel">
        <h2>工作经历</h2>
        {profile.experiences.length ? profile.experiences.map((experience) => (
          <article key={experience.id}>
            <i />
            <div>
              <strong>{experience.title}</strong>
              <small>{formatPeriod(experience)}</small>
              <p>{experience.companyName}</p>
              <span>{experience.description}</span>
            </div>
          </article>
        )) : <p className="profile-tab-empty">暂未公开工作经历</p>}
      </section>
    );
  }

  if (tab === 'skills') {
    return (
      <section aria-label="技能标签" className="profile-block profile-tab-panel" role="tabpanel">
        <h2>技能标签</h2>
        <div className="profile-tags">
          {profile.tags.length ? profile.tags.map((tag) => <span key={tag}>{tag}</span>) : <span>暂无公开技能标签</span>}
        </div>
      </section>
    );
  }

  if (tab === 'connections') {
    return (
      <section aria-label="共同人脉" className="profile-block profile-tab-panel" role="tabpanel">
        <h2>共同人脉 ({profile.commonConnectionsCount})</h2>
        <p className="profile-tab-empty">
          {profile.commonConnectionsCount ? `已找到 ${profile.commonConnectionsCount} 位共同联系人。` : '暂未发现共同人脉。'}
        </p>
      </section>
    );
  }

  if (tab === 'dynamics') {
    return (
      <section aria-label="动态" className="profile-block profile-tab-panel" role="tabpanel">
        <h2>{formatCountLabel('动态', profile.dynamicsCount)}</h2>
        <p className="profile-tab-empty">该用户的公开动态将在这里展示。</p>
      </section>
    );
  }

  if (tab === 'cooperations') {
    return (
      <section aria-label="合作记录" className="profile-block profile-tab-panel" role="tabpanel">
        <h2>{formatCountLabel('合作记录', profile.cooperationCount)}</h2>
        <p className="profile-tab-empty">该用户的合作记录将在这里展示。</p>
      </section>
    );
  }

  return (
    <section aria-label="备注" className="profile-block profile-tab-panel" role="tabpanel">
      <h2>备注</h2>
      <p className="profile-tab-empty">暂未添加备注。</p>
    </section>
  );
}

function formatCountLabel(label: string, count?: number) {
  return typeof count === 'number' && count > 0 ? `${label} (${count})` : label;
}

function formatPeriod(experience: Experience) {
  const start = experience.startedAt.slice(0, 7).replace('-', '.');
  const end = experience.endedAt
    ? experience.endedAt.slice(0, 7).replace('-', '.')
    : '至今';
  return `${start} – ${end}`;
}

function formatRelativeTime(value?: string) {
  if (!value) return '资料时间未设置';
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  if (!Number.isFinite(elapsed)) return '资料时间未设置';
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return '刚刚更新';
  if (minutes < 60) return `${minutes}分钟前更新`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前更新`;
  return `${Math.floor(hours / 24)}天前更新`;
}
