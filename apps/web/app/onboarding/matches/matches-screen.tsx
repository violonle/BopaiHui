'use client';

import { ArrowLeft, CheckCircle2, RefreshCw, UsersRound } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

const apiUrl = '/api';
const categories = [{ key: 'ALL', label: '全部推荐' }, { key: 'COOPERATION', label: '可能合作' }, { key: 'INTRODUCTION', label: '人脉引荐' }, { key: 'PEER', label: '同域同行' }] as const;
type Candidate = { userId: string; name: string; avatarUrl?: string; jobTitle?: string; company?: string; tags: string[]; score: number; reasons: string[]; commonConnectionsCount: number; category: string };

export function MatchesScreen() {
  const router = useRouter();
  const [category, setCategory] = useState('ALL');
  const [batch, setBatch] = useState(0);
  const [result, setResult] = useState<{ total: number; items: Candidate[] } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    try {
      const response = await fetch(`${apiUrl}/matching/initial?category=${category}&batch=${batch}`, { credentials: 'include' });
      if (!response.ok) throw new Error('load failed');
      setResult(await response.json() as { total: number; items: Candidate[] });
    } catch { setError('网络异常，暂时无法获取推荐'); } finally { setLoading(false); }
  }
  useEffect(() => {
    fetch(`${apiUrl}/matching/initial?category=${category}&batch=${batch}`, { credentials: 'include' })
      .then((response) => { if (!response.ok) throw new Error('load failed'); return response.json() as Promise<{ total: number; items: Candidate[] }>; })
      .then((data) => setResult(data))
      .catch(() => setError('网络异常，暂时无法获取推荐'))
      .finally(() => setLoading(false));
  }, [batch, category]);

  function switchCategory(next: string) { setLoading(true); setError(''); setCategory(next); setBatch(0); }
  function refresh() { setLoading(true); setError(''); setBatch((value) => value + 1); }
  function retry() { setLoading(true); setError(''); void load(); }
  return <main className="onboarding-page onboarding-p03">
    <section className="matches-desktop" aria-label="首次匹配 PC">
      <header className="matches-desktop-heading">
        <div>
          <span className="matches-desktop-kicker"><CheckCircle2 />职业资料已完善 · 推荐已生成</span>
          <h1>为你找到 <strong>{result?.total ?? 0}</strong> 位值得认识的行业伙伴</h1>
          <p>推荐基于你的公司、职位与技能标签生成，可通过分类快速找到更合适的连接。</p>
        </div>
        <button className="matches-skip" onClick={() => router.push('/home')}>稍后再看，进入首页</button>
      </header>
      <div className="matches-desktop-toolbar">
        <nav className="match-categories" aria-label="推荐分类">{categories.map(({ key, label }) => <button className={category === key ? 'active' : ''} key={key} onClick={() => switchCategory(key)}>{label}</button>)}</nav>
        <button className="matches-refresh-link" disabled={loading} onClick={refresh}><RefreshCw size={15} />换一批</button>
      </div>
      {loading && <div className="match-grid" aria-label="正在生成推荐">{Array.from({ length: 6 }).map((_, index) => <div className="match-skeleton" key={index} />)}</div>}
      {error && <div className="onboarding-state match-state"><p>{error}</p><button onClick={retry}>重新加载</button></div>}
      {!loading && !error && result?.items.length === 0 && <div className="onboarding-state match-state"><UsersRound size={32} /><p>暂时没有新的推荐</p><span>完善更多职业信息后再来看看</span></div>}
      {!loading && !error && <div className="match-grid">{result?.items.map((candidate) => <CandidateCard candidate={candidate} key={candidate.userId} />)}</div>}
      <footer className="matches-desktop-actions">
        <span>你可以稍后在「发现」中继续查看和调整推荐。</span>
        <button className="onboarding-primary" onClick={() => router.push('/home')}>完成，进入博派会</button>
      </footer>
    </section>

    <section className="onboarding-mobile matches-screen matches-mobile" aria-label="首次匹配 H5">
    <header className="matches-heading"><button aria-label="返回" onClick={() => router.back()}><ArrowLeft /></button><div><h1>为你推荐 <strong>{result?.total ?? 0}</strong> 位值得认识的人</h1><p>基于你的供需画像与行业关系图谱</p></div></header>
    <nav className="match-categories" aria-label="推荐分类">{categories.map(({ key, label }) => <button className={category === key ? 'active' : ''} key={key} onClick={() => switchCategory(key)}>{label}</button>)}</nav>
    {loading && <div className="match-grid" aria-label="正在生成推荐">{Array.from({ length: 6 }).map((_, index) => <div className="match-skeleton" key={index} />)}</div>}
    {error && <div className="onboarding-state match-state"><p>{error}</p><button onClick={retry}>重新加载</button></div>}
    {!loading && !error && result?.items.length === 0 && <div className="onboarding-state match-state"><UsersRound size={32} /><p>暂时没有新的推荐</p><span>完善更多职业信息后再来看看</span></div>}
    {!loading && !error && <div className="match-grid">{result?.items.map((candidate) => <CandidateCard candidate={candidate} key={candidate.userId} />)}</div>}
    <button className="refresh-matches" disabled={loading} onClick={refresh}><span>换一批</span><RefreshCw size={15} /></button>
    <button className="onboarding-primary" onClick={() => router.push('/home')}>查看全部推荐</button>
  </section></main>;
}

function CandidateCard({ candidate }: { candidate: Candidate }) {
  const badge = candidate.category === 'INTRODUCTION' ? '人脉引荐' : candidate.category === 'COOPERATION' ? '可能合作' : '高匹配';
  return <Link className="candidate-card" href={`/connections/new/${candidate.userId}`} aria-label={`${candidate.name}，${candidate.reasons.join('；')}，发起连接`}>
    <span className={`match-badge ${candidate.category.toLowerCase()}`}>{badge}</span>
    <div className="candidate-avatar">{candidate.avatarUrl ? <Image alt="" height={64} src={candidate.avatarUrl} unoptimized width={64} /> : <span>{candidate.name.slice(-1)}</span>}<i /></div>
    <h2>{candidate.name}</h2><p>{candidate.jobTitle ?? '未设置职业头衔'}<br />{candidate.company ?? '未设置公司'}</p>
    <div className="candidate-tags">{candidate.tags.slice(0, 2).map((tag) => <span key={tag}>{tag}</span>)}</div>
    <small>{candidate.commonConnectionsCount > 0 ? <><span className="mini-avatars">●●</span>{candidate.category === 'INTRODUCTION' ? '可通过 ' : '与您有 '}<strong>{candidate.commonConnectionsCount}</strong> 位共同联系人{candidate.category === 'INTRODUCTION' ? '引荐' : ''}</> : '暂无共同联系人'}</small>
  </Link>;
}
