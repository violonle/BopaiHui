'use client';

import {
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  ContactRound,
  HeartHandshake,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { track } from '../../../lib/analytics/client';

const apiUrl = '/api';
type HomeData = {
  onboarding: { incomplete: boolean; actionUrl: string };
  radar: { peopleCount: number; opportunityCount: number; actionUrl: string };
  recommendedPeople: Array<{
    id: string;
    name: string;
    jobTitle?: string;
    companyName?: string;
    mutualCount: number;
    actionUrl: string;
  }>;
  peopleDynamics: Array<{
    id: string;
    actorName: string;
    actorTitle: string;
    label: string;
    content: string;
    mutualCount: number;
    createdAt: string;
    actionUrl: string;
  }>;
  opportunities: Array<{
    id: string;
    title: string;
    type: string;
    companyName: string;
    tags: string[];
    actionUrl: string;
  }>;
  topics?: Array<{ id: string; title: string; type: string; actionUrl: string }>;
  emptyActions: Array<{ label: string; actionUrl: string }>;
};

export function HomeScreen() {
  const [data, setData] = useState<HomeData | null>(null);
  useEffect(() => {
    fetch(`${apiUrl}/home`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setData)
      .catch(() => setData(null));
  }, []);
  if (!data)
    return <div className="home-loading">正在加载今日行业关系雷达...</div>;
  return (
    <div className="home-page">
      <div className="home-grid">
        <main>
          <section className="radar-card">
            <div>
              <h2>行业关系雷达</h2>
              <p>洞察人脉动态 · 发现合作机会</p>
              <strong>
                {data.radar.peopleCount} <small>位人脉动态</small>　·　
                {data.radar.opportunityCount} <small>条合作机会</small>
              </strong>
              <Link
                href={data.radar.actionUrl}
                onClick={() =>
                  void track({
                    name: 'RADAR_OPENED',
                    page: 'P04',
                    source: 'home',
                    position: 'hero',
                  })
                }
              >
                进入雷达
              </Link>
            </div>
            <Radar />
          </section>
          <nav className="home-shortcuts">
            {[
              ['找人', '/discover', ContactRound],
              ['找供应商', '/discover?type=COMPANIES', BriefcaseBusiness],
              ['找合作', '/opportunities', HeartHandshake],
              ['找项目', '/opportunities?type=COOPERATION', TrendingUp],
              ['找投资', '/opportunities?type=INVESTMENT', Building2],
            ].map(([label, href, Icon]) => (
              <Link
                href={href as string}
                key={label as string}
                onClick={() =>
                  void track({
                    name: 'SHORTCUT_CLICKED',
                    page: 'P04',
                    source: 'home',
                    objectType: label as string,
                    position: 'shortcut',
                  })
                }
              >
                <span>
                  <Icon />
                </span>
                {label as string}
              </Link>
            ))}
          </nav>
          {data.onboarding.incomplete && (
            <section className="home-empty">
              <strong>先完善职业身份，关系雷达才能给出更准确的结果</strong>
              <div>
                {data.emptyActions.map((action) => (
                  <Link
                    data-requires-auth
                    href={action.actionUrl}
                    key={action.label}
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            </section>
          )}
          <section className="home-panel">
            <header>
              <h2>话题 &amp; 动态</h2>
              <Link href="/dynamics">
                全部动态 <ChevronRight />
              </Link>
            </header>
            {data.peopleDynamics.map((item) => (
              <Link
                className="home-dynamic"
                href={item.actionUrl}
                key={item.id}
                onClick={() =>
                  void track({
                    name: 'DYNAMIC_OPENED',
                    page: 'P04',
                    objectType: 'PERSON',
                    objectId: item.id,
                    position: 'people_feed',
                  })
                }
              >
                <span className="home-avatar">
                  {item.actorName.slice(0, 1)}
                </span>
                <div>
                  <strong>
                    {item.actorName} <em>{item.label}</em>
                  </strong>
                  <p>{item.content}</p>
                  <small>
                    {item.actorTitle}
                    {item.mutualCount
                      ? ` · ${item.mutualCount} 位共同联系人`
                      : ''}
                  </small>
                </div>
                <time>{new Date(item.createdAt).toLocaleString('zh-CN')}</time>
              </Link>
            ))}
          </section>
          <section className="home-panel home-opportunities">
            <header>
              <h2>合作机会（{data.opportunities.length}）</h2>
              <Link href="/opportunities">
                全部机会 <ChevronRight />
              </Link>
            </header>
            <div>
              {data.opportunities.slice(0, 2).map((item) => (
                <Link
                  href={item.actionUrl}
                  key={item.id}
                  onClick={() =>
                    void track({
                      name: 'OPPORTUNITY_OPENED',
                      page: 'P04',
                      objectType: 'OPPORTUNITY',
                      objectId: item.id,
                      position: 'opportunity_feed',
                    })
                  }
                >
                  <em>{item.type === 'SUPPLY' ? '采购需求' : '技术合作'}</em>
                  <strong>{item.title}</strong>
                  <p>{item.companyName}</p>
                  <span>{item.tags.slice(0, 3).join('　')}</span>
                </Link>
              ))}
            </div>
          </section>
        </main>
        <aside>
          <section className="home-stats">
            <h2>今日行业关系雷达</h2>
            <div>
              <span>
                <b>{data.radar.peopleCount}</b>人脉动态
              </span>
              <span>
                <b>{data.radar.opportunityCount}</b>合作机会
              </span>
              <span>
                <b>{data.recommendedPeople.length}</b>新加入人脉
              </span>
              <span>
                <Link href="/collections?tab=recent"><b>查看</b>访问记录</Link>
              </span>
            </div>
          </section>
          <section className="home-panel home-recommend">
            <header>
              <h2>智能推荐</h2>
              <button data-requires-auth>换一批</button>
            </header>
            {data.recommendedPeople.map((person) => (
              <Link href={person.actionUrl} key={person.id}>
                <span className="home-avatar">{person.name.slice(0, 1)}</span>
                <div>
                  <strong>{person.name}</strong>
                  <p>
                    {person.companyName} · {person.jobTitle}
                  </p>
                  <small>{person.mutualCount} 位共同联系人</small>
                </div>
                <button data-requires-auth>关注</button>
              </Link>
            ))}
          </section>
          <section className="home-panel home-side-list">
            <header>
              <h2>最新行业话题</h2>
              <Link href="/topics">全部话题</Link>
            </header>
            {(data.topics ?? []).slice(0, 3).map((topic) => <Link href={topic.actionUrl} key={topic.id}>{topic.title}<small>{topic.type}</small></Link>)}
            {!(data.topics ?? []).length && <p className="home-side-empty">暂无可展示内容</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}

function Radar() {
  return (
    <div className="radar-art">
      <i />
      <i />
      <i />
      <i />
      <b />
    </div>
  );
}
