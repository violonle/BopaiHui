'use client';

import { BadgeCheck, Bell, Building2, ChevronRight, Clock3, Compass, FileText, Home, LockKeyhole, MessageCircle, Pencil, Plus, Settings, ShieldCheck, Star, UserRound, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const apiUrl = '/api';
type Me = { name?: string | null; jobTitle?: string | null; city?: string | null; company?: { id?: string; name: string } | null; industryTags?: string[]; bio?: string | null; identityType?: 'INDIVIDUAL' | 'BUSINESS' | 'ACADEMIC' | null; seniority?: string | null };
type Overview = {
  stats?: { connections: number; qualityConnections: number; opportunities: number; introductions: number; saved: number; recentVisits: number; influence: number };
  completeness?: number;
  topPeople?: Array<{ id: string; name: string; score: number }>;
  recentVisits?: Array<{ id: string; targetType: string; targetId: string; title: string; visitedAt: string }>;
  activities?: Array<{ id: string; title: string; description: string; createdAt: string; actionUrl: string }>;
};

export function MeScreen() {
  const [profile, setProfile] = useState<Me | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    Promise.all([
      fetch(`${apiUrl}/profile/me`, { credentials: 'include' }).then((response) => {
        if (response.status === 401 || response.status === 403) throw new Error('forbidden');
        if (!response.ok) throw new Error('profile');
        return response.json() as Promise<Me>;
      }),
      fetch(`${apiUrl}/profile/me/overview`, { credentials: 'include' }).then((response) => response.ok ? response.json() as Promise<Overview> : null).catch(() => null),
    ]).then(([nextProfile, nextOverview]) => { setProfile(nextProfile); setOverview(nextOverview); }).catch((error: Error) => { if (error.message === 'forbidden') setForbidden(true); });
  }, []);

  if (forbidden) return <div className="mobile-private-state me-access-state"><h1>登录后查看我的</h1><p>完善资料、管理连接与合作记录。</p><button data-requires-auth>登录 / 注册</button></div>;
  if (!profile) return <div className="profile-loading">正在加载个人资料...</div>;

  const currentProfile = profile;
  const name = currentProfile.name?.trim() || '未设置姓名';
  const stats = overview?.stats ?? { connections: 0, qualityConnections: 0, opportunities: 0, introductions: 0, saved: 0, recentVisits: 0, influence: 0 };
  const completeness = overview?.completeness ?? 0;
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage('');
    const form = new FormData(event.currentTarget);
    const response = await fetch(`${apiUrl}/profile/me/identity`, { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identityType: currentProfile.identityType ?? 'INDIVIDUAL', name: String(form.get('name') ?? ''), jobTitle: String(form.get('jobTitle') ?? ''), city: String(form.get('city') ?? ''), bio: String(form.get('bio') ?? ''), industryTags: currentProfile.industryTags ?? [] }) });
    if (response.ok) { setProfile(await response.json()); setEditing(false); setMessage('资料已保存'); } else setMessage('保存失败，请检查资料后重试');
    setSaving(false);
  }
  return <div className="me-page">
    <header className="me-mobile-header"><h1>我的</h1><button data-requires-auth aria-label="设置"><Settings /></button></header>
    <header className="me-desktop-title"><div><b>P22</b><h1>我的主页</h1><p>管理个人资料，查看人脉动态与合作机会</p></div><button onClick={() => setEditing((value) => !value)}><Pencil /> {editing ? '取消编辑' : '编辑资料'}</button></header>
    {editing && <form className="me-desktop-editor" onSubmit={save}><h2>编辑职业资料</h2><div><label>姓名<input name="name" defaultValue={currentProfile.name ?? ''} required /></label><label>职业头衔<input name="jobTitle" defaultValue={currentProfile.jobTitle ?? ''} required /></label><label>所在城市<input name="city" defaultValue={currentProfile.city ?? ''} /></label></div><textarea name="bio" defaultValue={currentProfile.bio ?? ''} placeholder="介绍你的行业经验、合作方向和专业能力" /><button type="submit" disabled={saving}>{saving ? '保存中…' : '保存资料'}</button>{message && <p>{message}</p>}</form>}
    <section className="me-desktop-profile" id="personal-information"><div className="me-desktop-avatar">{name.slice(0, 1)}<i><BadgeCheck /></i></div><div><h2>{name}<BadgeCheck /></h2><h3>{currentProfile.jobTitle || '未设置职业头衔'}　|　{currentProfile.company?.name || '未设置公司'}</h3><p>⌖ {currentProfile.city || '未设置城市'}　·　{currentProfile.industryTags?.join(' · ') || '未设置行业标签'}</p><p>{currentProfile.bio || '暂未填写个人简介。'}</p><div className="me-desktop-tags">{(currentProfile.industryTags ?? []).map((tag) => <span key={tag}>{tag}</span>)}{!currentProfile.industryTags?.length && <small>暂无行业标签</small>}</div></div></section>
    <section aria-label="个人数据概览" className="me-desktop-stats"><span data-testid="me-stat-item"><b>{stats.connections}</b><small>人脉总数</small></span><span data-testid="me-stat-item"><b>{stats.qualityConnections}</b><small>高质量人脉</small></span><span data-testid="me-stat-item"><b>{stats.opportunities}</b><small>合作机会</small></span><span data-testid="me-stat-item"><b>{stats.introductions}</b><small>引荐请求</small></span><span data-testid="me-stat-item"><b>{stats.influence}</b><small>个人影响力</small></span><Link href="/opportunities">查看机会</Link></section>
    <section aria-label="账户与设置" className="me-desktop-settings"><Link href="/settings/privacy"><span><LockKeyhole /></span><div><strong>账户设置</strong><small>账号安全、隐私与访问权限</small></div><ChevronRight /></Link><Link href="#personal-information"><span><UserRound /></span><div><strong>个人信息</strong><small>职业身份、公司与能力标签</small></div><ChevronRight /></Link><Link href="/companies/manage"><span><Building2 /></span><div><strong>公司管理</strong><small>公司认证、成员与邀请</small></div><ChevronRight /></Link><Link href="/settings/privacy"><span><Settings /></span><div><strong>系统设置</strong><small>通知偏好与平台使用设置</small></div><ChevronRight /></Link></section>
    <section className="me-desktop-activity"><nav><button className="active">动态</button><button>人脉互动</button><button>合作机会</button><button>引荐记录</button><button>收藏</button></nav>{overview?.activities?.map((activity) => <article key={activity.id}><span>◉</span><div><strong>{activity.title}</strong><p>{activity.description}</p></div><Link href={activity.actionUrl}>查看</Link></article>)}{!overview?.activities?.length && <p className="me-empty-state">暂无动态记录</p>}</section>
    <aside className="me-desktop-aside"><section><h2>个人资料完整度</h2><strong className="me-progress-ring">{completeness}%</strong><p>{completeness < 100 ? '完善资料，获得更多连接机会' : '资料已完整'}</p><Link href="#personal-information">完善资料</Link></section><section><h2>人脉影响力 TOP 5</h2>{overview?.topPeople?.map((person, index) => <p key={person.id}><b>{index + 1}</b>{person.name}<small>{person.score}</small></p>)}{!overview?.topPeople?.length && <p className="me-empty-state">暂无数据</p>}</section><section><h2>最近访问</h2>{overview?.recentVisits?.map((visit) => <p key={visit.id}><span>{visit.title.slice(0, 1)}</span>{visit.title}<small>{new Date(visit.visitedAt).toLocaleDateString('zh-CN')}</small></p>)}{!overview?.recentVisits?.length && <p className="me-empty-state">暂无访问记录</p>}</section></aside>
    <div className="me-mobile-only"><section className="me-profile-card"><div className="me-profile-main"><div className="me-avatar">{name.slice(0, 1)}<i><BadgeCheck /></i></div><div><h2>{name}<ChevronRight /></h2><p>{currentProfile.jobTitle || '未设置职业头衔'}</p><p>{currentProfile.company?.name || '未设置公司'}</p></div><div className="me-completeness"><strong>{completeness}%</strong><span>资料完整度</span></div></div><div className="me-chips"><span><ShieldCheck />{currentProfile.identityType ? '身份已设置' : '身份未设置'}</span><span><UserRound />{seniorityLabel(currentProfile.seniority)}</span><span>⌖ {currentProfile.city || '未设置城市'}</span><Link href="#personal-information">编辑资料 <ChevronRight /></Link></div><hr /><h3>关键数据</h3><div className="me-stats"><span><UsersRound /><b>{stats.connections}</b><small>连接</small></span><span><Star /><b>{stats.saved}</b><small>收藏</small></span><span><FileText /><b>{stats.opportunities}</b><small>需求</small></span><span><Clock3 /><b>{stats.recentVisits}</b><small>最近访问</small></span></div></section><section className="me-menu-card">{[[UserRound, '我的职业主页', '/me'], [Building2, '我的公司', '/companies/manage'], [FileText, '我的需求', '/opportunities'], [UsersRound, '我的连接', '/discover?type=PEOPLE']].map(([Icon, label, href]) => <Link href={href as string} key={label as string}><span><Icon /></span>{label as string}<ChevronRight /></Link>)}</section><section className="me-menu-card compact">{[[LockKeyhole, '账户设置', '/settings/privacy'], [UserRound, '个人信息', '#personal-information'], [Settings, '系统设置', '/settings/privacy']].map(([Icon, label, href]) => <Link data-requires-auth href={href as string} key={label as string}><span><Icon /></span>{label as string}<ChevronRight /></Link>)}</section><section className="me-menu-card compact">{[[Star, '收藏', '/collections'], [Clock3, '最近访问', '/collections?tab=recent']].map(([Icon, label, href]) => <Link href={href as string} key={label as string}><span><Icon /></span>{label as string}<ChevronRight /></Link>)}</section><section className="me-menu-card compact">{[[ShieldCheck, '职业认证', '/settings/verification'], [LockKeyhole, '隐私设置', '/settings/privacy'], [Bell, '账号与安全', '/settings/privacy'], [MessageCircle, '帮助反馈', '/messages']].map(([Icon, label, href]) => <Link data-requires-auth href={href as string} key={label as string}><span><Icon /></span>{label as string}<ChevronRight /></Link>)}</section></div>
    <nav className="me-mobile-nav"><Link href="/home"><Home /><span>首页</span></Link><Link href="/discover"><Compass /><span>发现</span></Link><Link aria-label="发布" className="primary" data-requires-auth href="/opportunities/new"><Plus /><span className="sr-only">发布</span></Link><Link data-requires-auth href="/messages"><MessageCircle /><span>消息</span></Link><Link className="active" data-requires-auth href="/me"><UserRound /><span>我的</span></Link></nav>
  </div>;
}

function seniorityLabel(value?: string | null) {
  const labels: Record<string, string> = { UNDER_ONE: '1年以内', ONE_TO_THREE: '1-3年经验', THREE_TO_FIVE: '3-5年经验', FIVE_TO_TEN: '5-10年经验', TEN_PLUS: '10年+经验' };
  return value ? labels[value] ?? value : '经验未设置';
}
