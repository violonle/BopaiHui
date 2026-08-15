import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, ArrowUpRight, Building2, CircleAlert, FolderKanban, RefreshCw, Users } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { get } from '../lib/api';
import type { Overview } from '../lib/types';
import { formatDate, label, StatusBadge } from '../lib/presentation';
import { Button, Card, Skeleton } from '../components/ui';
import { PageHeader } from '../components/app-shell';

const actionLabels: Record<string, string> = {
  USER_STATUS_UPDATED: '更新用户状态', COMPANY_STATUS_UPDATED: '更新公司认证',
  DYNAMIC_STATUS_UPDATED: '治理动态内容', TOPIC_STATUS_UPDATED: '治理话题内容',
  OPPORTUNITY_REMOVED: '下架合作机会', OPPORTUNITY_RESTORED: '恢复合作机会',
  PROJECT_CREATED: '创建运营项目', PROJECT_UPDATED: '更新项目进展',
  ADMIN_ROLE_CREATED: '创建管理员角色', ADMIN_ROLE_UPDATED: '更新角色权限',
  ADMIN_ROLES_ASSIGNED: '分配管理员角色', INTEGRATION_UPDATED: '更新平台服务',
};

export function DashboardPage() {
  const query = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => get<Overview>('/admin/overview'), refetchInterval: 60_000 });
  if (query.isLoading) return <DashboardSkeleton />;
  if (!query.data) throw query.error;
  const { metrics, pending, growth, integrations, recentAudits } = query.data;
  const metricCards = [
    { label: '平台用户', value: metrics.users, note: `近 7 日新增 ${metrics.newUsers}`, icon: Users, tone: 'blue' },
    { label: '入驻公司', value: metrics.companies, note: `${pending.companies} 家待认证`, icon: Building2, tone: 'cyan' },
    { label: '有效合作机会', value: metrics.activeOpportunities, note: `累计 ${metrics.opportunities} 条`, icon: Activity, tone: 'amber' },
    { label: '活跃项目', value: metrics.activeProjects, note: `项目总数 ${metrics.projects}`, icon: FolderKanban, tone: 'green' },
  ];
  return (
    <div className="page-stack dashboard-page">
      <PageHeader eyebrow="OPERATIONS COMMAND CENTER" title="运营总览" description="聚合平台增长、内容治理、合作履约与基础服务的实时状态。" actions={<><span className="live-indicator"><i /> 数据每分钟更新</span><Button variant="outline" onClick={() => query.refetch()}><RefreshCw size={16} />刷新数据</Button></>} />
      <section className="metric-grid">
        {metricCards.map((metric) => { const Icon = metric.icon; return <Card className="metric-card" key={metric.label}><div className={`metric-icon ${metric.tone}`}><Icon size={21} /></div><div><span>{metric.label}</span><strong>{metric.value.toLocaleString()}</strong><small>{metric.note}</small></div></Card>; })}
      </section>
      <section className="dashboard-grid">
        <Card className="chart-card">
          <div className="card-heading"><div><span>近 7 日平台增量</span><h2>用户与合作机会趋势</h2></div><StatusBadge value="HEALTHY" /></div>
          <div className="chart-legend"><span><i className="legend-users" />新增用户</span><span><i className="legend-opportunities" />新增合作机会</span></div>
          <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={growth} margin={{ top: 12, right: 4, left: -20, bottom: 0 }}><defs><linearGradient id="users" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2f6bff" stopOpacity={0.25}/><stop offset="95%" stopColor="#2f6bff" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="date" tickFormatter={(value) => value.slice(5)} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', background: 'var(--card)' }} /><Area type="monotone" dataKey="users" stroke="#2f6bff" strokeWidth={2.5} fill="url(#users)" /><Area type="monotone" dataKey="opportunities" stroke="#e99a14" strokeWidth={2.2} fill="transparent" /></AreaChart></ResponsiveContainer></div>
        </Card>
        <Card className="queue-card">
          <div className="card-heading"><div><span>运营队列</span><h2>需要处理的事项</h2></div><b>{pending.total}</b></div>
          <div className="queue-list">
            <Link to="/verifications"><span className="queue-icon purple"><CircleAlert size={18} /></span><div><strong>职业认证审核</strong><small>申请资料等待运营复核</small></div><em>{pending.verifications}</em><ArrowUpRight size={16} /></Link>
            <Link to="/companies"><span className="queue-icon blue"><Building2 size={18} /></span><div><strong>企业入驻认证</strong><small>公司主体信息待确认</small></div><em>{pending.companies}</em><ArrowUpRight size={16} /></Link>
            <Link to="/moderation"><span className="queue-icon red"><CircleAlert size={18} /></span><div><strong>举报与内容风控</strong><small>平台举报等待处理</small></div><em>{pending.reports}</em><ArrowUpRight size={16} /></Link>
          </div>
          <Link to="/workbench" className="queue-footer">进入运营待办中心 <ArrowUpRight size={15} /></Link>
        </Card>
      </section>
      <section className="dashboard-grid lower">
        <Card className="service-card">
          <div className="card-heading"><div><span>PLATFORM SERVICES</span><h2>基础能力状态</h2></div><Link to="/security/system">查看全部</Link></div>
          <div className="service-grid">
            {['LLM', 'SMS', 'EMAIL'].map((type) => { const item = integrations.find((integration) => integration.type === type); return <div key={type}><span className={`service-dot ${item?.health?.toLowerCase() ?? 'unconfigured'}`} /><div><strong>{label(type)}服务</strong><small>{item?.name ?? '尚未接入服务商'}</small></div><StatusBadge value={item?.health ?? 'UNCONFIGURED'} /></div>; })}
          </div>
        </Card>
        <Card className="audit-card">
          <div className="card-heading"><div><span>RECENT ACTIVITY</span><h2>最近运营动态</h2></div><Link to="/security/audit">审计日志</Link></div>
          <div className="mini-timeline">{recentAudits.length ? recentAudits.slice(0, 5).map((audit) => <div key={audit.id}><i /><div><strong>{actionLabels[audit.action] ?? audit.action}</strong><small>{audit.actorName} · {formatDate(audit.createdAt, true)}</small></div></div>) : <p className="subdued">暂无运营操作记录</p>}</div>
        </Card>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return <div className="page-stack"><Skeleton className="h-24" /><div className="metric-grid">{Array.from({ length: 4 }, (_, index) => <Skeleton className="h-32" key={index} />)}</div><div className="dashboard-grid"><Skeleton className="h-96" /><Skeleton className="h-96" /></div></div>;
}
