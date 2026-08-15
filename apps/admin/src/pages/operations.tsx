import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Building2, CircleAlert, FileCheck2, Gauge, Inbox, UserRoundCheck } from 'lucide-react';
import { get } from '../lib/api';
import type { Overview } from '../lib/types';
import { PageHeader } from '../components/app-shell';
import { Card, EmptyState } from '../components/ui';
import { StatusBadge } from '../lib/presentation';

export function WorkbenchPage() {
  const { data } = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => get<Overview>('/admin/overview') });
  const tasks = [
    { title: '职业身份认证', description: '核验名片、工牌与企业邮箱材料', count: data?.pending.verifications ?? 0, path: '/verifications', icon: UserRoundCheck, color: 'purple' },
    { title: '公司主体认证', description: '审核企业入驻与主体归属', count: data?.pending.companies ?? 0, path: '/companies', icon: Building2, color: 'blue' },
    { title: '举报与内容风控', description: '处理违规举报和内容下架', count: data?.pending.reports ?? 0, path: '/moderation', icon: CircleAlert, color: 'red' },
  ];
  return <div className="page-stack"><PageHeader eyebrow="OPERATIONS INBOX" title="运营待办" description="按优先级聚合跨团队审核与异常处置事项，避免任务散落。" /><div className="workbench-summary"><Card><Inbox size={22} /><div><span>全部待办</span><strong>{data?.pending.total ?? '—'}</strong></div></Card><Card><Gauge size={22} /><div><span>今日处理目标</span><strong>90%</strong></div></Card><Card><FileCheck2 size={22} /><div><span>当前服务水平</span><strong>正常</strong></div></Card></div><div className="workbench-list">{tasks.map((task) => { const Icon = task.icon; return <Card key={task.path} className="workbench-task"><span className={`queue-icon ${task.color}`}><Icon size={19} /></span><div><strong>{task.title}</strong><p>{task.description}</p><StatusBadge value={task.count > 0 ? 'PENDING' : 'COMPLETED'} /></div><em>{task.count}</em><Link to={task.path}>立即处理 <ArrowUpRight size={15} /></Link></Card>; })}</div></div>;
}

export function AnalyticsPage() {
  const query = useQuery({ queryKey: ['analytics', 'funnels'], queryFn: () => get<Record<string, { started: number; completed: number; conversionRate: number }>>('/analytics/funnels') });
  const names: Record<string, [string, string]> = { registrationToMatch: ['注册 → 首次匹配', '衡量新用户是否快速发现平台价值'], searchToConnection: ['搜索 → 建立联系', '衡量人脉发现到关系转化效率'], publishToCommunication: ['发布机会 → 产生沟通', '衡量合作需求的有效响应'] };
  return <div className="page-stack"><PageHeader eyebrow="GROWTH INTELLIGENCE" title="增长与分析" description="关注真正推动产业协作发生的核心漏斗，而不是孤立的流量指标。" /><div className="funnel-grid">{Object.entries(query.data ?? {}).map(([key, value]) => <Card key={key} className="funnel-card"><div><span>{names[key]?.[0] ?? key}</span><strong>{Math.round(value.conversionRate * 100)}%</strong><p>{names[key]?.[1]}</p></div><div className="funnel-rail"><i style={{ width: `${Math.max(value.conversionRate * 100, 3)}%` }} /></div><footer><span>进入漏斗 <b>{value.started}</b></span><span>完成转化 <b>{value.completed}</b></span></footer></Card>)}</div>{!query.isLoading && !Object.keys(query.data ?? {}).length && <Card><EmptyState icon={<Gauge size={28} />} title="暂无漏斗数据" description="用户产生关键行为后，这里将展示转化表现。" /></Card>}</div>;
}
