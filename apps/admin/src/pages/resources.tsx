import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, Check, EyeOff, FileText, MoreHorizontal, RefreshCw, RotateCcw, ShieldCheck, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '../components/data-table';
import { PageHeader } from '../components/app-shell';
import { Badge, Button, Card, Skeleton } from '../components/ui';
import { get, patch, post, put } from '../lib/api';
import { formatDate, formatMoney, label, StatusBadge } from '../lib/presentation';
import type { Collection } from '../lib/types';

interface UserRow { id: string; name: string; phone: string; email?: string; company?: string; jobTitle?: string; city?: string; status: string; roles: string[]; adminRoles: Array<{ name: string }>; profileCompleted: boolean; createdAt: string }
interface CompanyRow { id: string; name: string; city?: string; industryTags: string[]; status: string; website?: string; employeeRange?: string; updatedAt: string; _count: { profiles: number; opportunities: number; projects: number } }
interface DynamicRow { id: string; type: string; content: string; status: string; author: { name: string; phone: string }; company?: { name: string }; createdAt: string }
interface TopicRow { id: string; title: string; type: string; description: string; tags: string[]; status: string; creatorName: string; updatedAt: string; _count: { replies: number } }
interface OpportunityRow { id: string; title: string; type: string; status: string; tags: string[]; city?: string; company?: { name: string }; author: { profile?: { name?: string } }; removedAt?: string; updatedAt: string; _count: { crmRecords: number; projects: number } }
interface CooperationRow { id: string; title: string; stage: string; estimatedAmount?: number; priority: boolean; nextAction?: string; nextActionAt?: string; updatedAt: string; company?: { name: string }; owner: { name: string }; contact?: { name: string }; _count: { followUps: number } }
interface VerificationRow { id: string; type: string; status: string; statement: string; corporateEmail?: string; createdAt: string; applicant: { phone: string; profile?: { name?: string; company?: { name: string } } }; materials: unknown[] }
interface ReportRow { id: string; targetType: string; targetId: string; reason: string; description?: string; status: string; action: string; createdAt: string; reporter: { phone: string; profile?: { name?: string } } }
interface InvitationRow { id: string; code: string; source: string; uses: number; maxUses: number; expiresAt: string; createdAt: string; _count?: { attributions: number } }
interface AuditRow { id: string; actorName: string; action: string; resource: string; resourceId: string; metadata?: unknown; createdAt: string }

function useResource<T>(key: string, path: string) {
  return useQuery({ queryKey: ['admin', key], queryFn: () => get<Collection<T>>(path) });
}

function ResourceLayout({ title, eyebrow, description, actions, loading, children }: { title: string; eyebrow: string; description: string; actions?: React.ReactNode; loading?: boolean; children: React.ReactNode }) {
  return <div className="page-stack"><PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions} />{loading ? <Card><Skeleton className="h-96" /></Card> : children}</div>;
}

function useAction<TBody>(key: string, request: (body: TBody) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: request, onSuccess: async () => { toast.success('操作已保存'); await client.invalidateQueries({ queryKey: ['admin', key] }); await client.invalidateQueries({ queryKey: ['admin', 'overview'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '操作失败') });
}

export function UsersPage() {
  const query = useResource<UserRow>('users', '/admin/users');
  const action = useAction<{ id: string; status: string }>('users', ({ id, status }) => patch(`/admin/users/${id}/status`, { status }));
  const columns: ColumnDef<UserRow>[] = [
    { accessorKey: 'name', header: '用户', cell: ({ row }) => <div className="identity-cell"><span className="small-avatar">{row.original.name.slice(0, 1)}</span><div><strong>{row.original.name}</strong><small>{row.original.phone}{row.original.email ? ` · ${row.original.email}` : ''}</small></div></div> },
    { accessorKey: 'company', header: '公司 / 职位', cell: ({ row }) => <div className="stacked-cell"><strong>{row.original.company ?? '未关联公司'}</strong><small>{row.original.jobTitle ?? '未完善职位'}</small></div> },
    { accessorKey: 'city', header: '城市', cell: ({ getValue }) => String(getValue() ?? '—') },
    { accessorKey: 'status', header: '账号状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { id: 'identity', header: '身份', cell: ({ row }) => row.original.roles.includes('ADMIN') ? <Badge tone="info">超级管理员</Badge> : row.original.adminRoles.length ? <Badge tone="warning">{row.original.adminRoles[0].name}</Badge> : <Badge>{row.original.profileCompleted ? '已完善资料' : '资料未完善'}</Badge> },
    { accessorKey: 'createdAt', header: '注册时间', cell: ({ getValue }) => formatDate(getValue() as string) },
    { id: 'actions', header: '', cell: ({ row }) => <Button size="sm" variant={row.original.status === 'ACTIVE' ? 'outline' : 'primary'} disabled={action.isPending} onClick={() => action.mutate({ id: row.original.id, status: row.original.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}>{row.original.status === 'ACTIVE' ? '停用' : '恢复'}</Button> },
  ];
  return <ResourceLayout eyebrow="USER OPERATIONS" title="用户管理" description="管理平台用户身份、资料完整度与账号生命周期。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="搜索姓名、手机号、公司或职位…" /></Card></ResourceLayout>;
}

export function CompaniesPage() {
  const query = useResource<CompanyRow>('companies', '/admin/companies');
  const action = useAction<{ id: string; status: string }>('companies', ({ id, status }) => put(`/admin/companies/${id}`, { status }));
  const columns: ColumnDef<CompanyRow>[] = [
    { accessorKey: 'name', header: '公司', cell: ({ row }) => <div className="stacked-cell"><strong>{row.original.name}</strong><small>{row.original.city ?? '城市未填写'} · {row.original.employeeRange ?? '规模未知'}</small></div> },
    { id: 'tags', header: '行业方向', cell: ({ row }) => <div className="tag-list">{row.original.industryTags.slice(0, 3).map((tag) => <Badge key={tag}>{tag}</Badge>)}</div> },
    { accessorKey: 'status', header: '认证状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { id: 'members', header: '成员 / 合作', cell: ({ row }) => <span>{row.original._count.profiles} 人 · {row.original._count.opportunities} 个机会</span> },
    { id: 'projects', header: '项目', cell: ({ row }) => `${row.original._count.projects} 个` },
    { accessorKey: 'updatedAt', header: '最近更新', cell: ({ getValue }) => formatDate(getValue() as string) },
    { id: 'actions', header: '', cell: ({ row }) => <Button size="sm" variant={row.original.status === 'PENDING' ? 'primary' : 'outline'} disabled={action.isPending} onClick={() => action.mutate({ id: row.original.id, status: row.original.status === 'PENDING' ? 'VERIFIED' : 'PENDING' })}>{row.original.status === 'PENDING' ? '通过认证' : '撤销认证'}</Button> },
  ];
  return <ResourceLayout eyebrow="ORGANIZATION OPERATIONS" title="公司管理" description="维护企业主体、成员规模、合作活跃度与平台认证状态。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="搜索公司、城市或行业标签…" /></Card></ResourceLayout>;
}

export function DynamicsPage() {
  const query = useResource<DynamicRow>('dynamics', '/admin/dynamics');
  const action = useAction<{ id: string; status: string }>('dynamics', ({ id, status }) => patch(`/admin/dynamics/${id}/status`, { status }));
  const columns: ColumnDef<DynamicRow>[] = [
    { accessorKey: 'content', header: '动态内容', cell: ({ row }) => <div className="content-cell"><strong>{row.original.content}</strong><small>{label(row.original.type)} · {row.original.company?.name ?? '个人动态'}</small></div> },
    { id: 'author', header: '发布者', cell: ({ row }) => <div className="stacked-cell"><strong>{row.original.author.name}</strong><small>{row.original.author.phone}</small></div> },
    { accessorKey: 'status', header: '展示状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { accessorKey: 'createdAt', header: '发布时间', cell: ({ getValue }) => formatDate(getValue() as string, true) },
    { id: 'actions', header: '', cell: ({ row }) => <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate({ id: row.original.id, status: row.original.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE' })}>{row.original.status === 'VISIBLE' ? <><EyeOff size={14} />隐藏</> : <><RotateCcw size={14} />恢复</>}</Button> },
  ];
  return <ResourceLayout eyebrow="CONTENT GOVERNANCE" title="动态管理" description="统一治理用户动态、关联公司与合作机会的公开展示。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="搜索动态内容或发布者…" /></Card></ResourceLayout>;
}

export function TopicsPage() {
  const query = useResource<TopicRow>('topics', '/admin/topics');
  const action = useAction<{ id: string; status: string }>('topics', ({ id, status }) => patch(`/admin/topics/${id}/status`, { status }));
  const columns: ColumnDef<TopicRow>[] = [
    { accessorKey: 'title', header: '话题', cell: ({ row }) => <div className="content-cell"><strong>{row.original.title}</strong><small>{row.original.description}</small></div> },
    { accessorKey: 'type', header: '分类' },
    { id: 'tags', header: '标签', cell: ({ row }) => <div className="tag-list">{row.original.tags.slice(0, 3).map((tag) => <Badge key={tag}>{tag}</Badge>)}</div> },
    { id: 'replies', header: '讨论', cell: ({ row }) => `${row.original._count.replies} 条回复` },
    { accessorKey: 'status', header: '状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { accessorKey: 'updatedAt', header: '最近更新', cell: ({ getValue }) => formatDate(getValue() as string) },
    { id: 'actions', header: '', cell: ({ row }) => <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate({ id: row.original.id, status: row.original.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE' })}>{row.original.status === 'VISIBLE' ? '隐藏话题' : '恢复话题'}</Button> },
  ];
  return <ResourceLayout eyebrow="TOPIC OPERATIONS" title="话题管理" description="维护行业议题质量、讨论秩序与专题生命周期。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="搜索话题、标签或分类…" /></Card></ResourceLayout>;
}

export function OpportunitiesPage() {
  const query = useResource<OpportunityRow>('opportunities', '/admin/opportunities');
  const action = useAction<{ id: string; removed: boolean }>('opportunities', ({ id, removed }) => put(`/admin/opportunities/${id}`, { removed }));
  const columns: ColumnDef<OpportunityRow>[] = [
    { accessorKey: 'title', header: '合作机会', cell: ({ row }) => <div className="content-cell"><strong>{row.original.title || '未命名机会'}</strong><small>{row.original.company?.name ?? row.original.author.profile?.name ?? '个人发布'} · {label(row.original.type)}</small></div> },
    { id: 'tags', header: '方向', cell: ({ row }) => <div className="tag-list">{row.original.tags.slice(0, 3).map((tag) => <Badge key={tag}>{tag}</Badge>)}</div> },
    { accessorKey: 'status', header: '业务状态', cell: ({ row }) => <StatusBadge value={row.original.removedAt ? 'HIDDEN' : row.original.status} /> },
    { id: 'conversion', header: '转化', cell: ({ row }) => <span>{row.original._count.crmRecords} 条跟进 · {row.original._count.projects} 个项目</span> },
    { accessorKey: 'updatedAt', header: '最近更新', cell: ({ getValue }) => formatDate(getValue() as string) },
    { id: 'actions', header: '', cell: ({ row }) => <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate({ id: row.original.id, removed: !row.original.removedAt })}>{row.original.removedAt ? '恢复展示' : '下架内容'}</Button> },
  ];
  return <ResourceLayout eyebrow="COOPERATION MARKETPLACE" title="合作机会管理" description="管理合作需求供给、公开状态与从机会到项目的转化。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="搜索合作机会、公司或方向…" /></Card></ResourceLayout>;
}

export function CooperationProgressPage() {
  const query = useResource<CooperationRow>('cooperations', '/admin/cooperations');
  const columns: ColumnDef<CooperationRow>[] = [
    { accessorKey: 'title', header: '合作事项', cell: ({ row }) => <div className="content-cell"><strong>{row.original.title}</strong><small>{row.original.company?.name ?? '未关联公司'} · 负责人 {row.original.owner.name}</small></div> },
    { accessorKey: 'stage', header: '当前阶段', cell: ({ row }) => <StatusBadge value={row.original.stage} /> },
    { accessorKey: 'estimatedAmount', header: '预计金额', cell: ({ getValue }) => formatMoney(getValue() as number) },
    { id: 'contact', header: '联系人', cell: ({ row }) => row.original.contact?.name ?? '—' },
    { id: 'followups', header: '跟进', cell: ({ row }) => `${row.original._count.followUps} 次` },
    { accessorKey: 'nextActionAt', header: '下次行动', cell: ({ row }) => <div className="stacked-cell"><strong>{row.original.nextAction ?? '待安排'}</strong><small>{formatDate(row.original.nextActionAt)}</small></div> },
    { id: 'priority', header: '优先级', cell: ({ row }) => row.original.priority ? <Badge tone="danger">重点</Badge> : <Badge>常规</Badge> },
  ];
  return <ResourceLayout eyebrow="PIPELINE OPERATIONS" title="合作进度管理" description="跨用户查看平台合作跟进阶段、关键动作、金额和风险信号。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="搜索合作事项、公司或负责人…" /></Card></ResourceLayout>;
}

export function VerificationsPage() {
  const query = useResource<VerificationRow>('verifications', '/admin/verifications');
  const action = useAction<{ id: string; decision: string; reason?: string }>('verifications', ({ id, ...body }) => post(`/admin/verifications/${id}/review`, body));
  const decide = (row: VerificationRow, decision: 'APPROVED' | 'REJECTED') => {
    const reason = decision === 'REJECTED' ? window.prompt('请输入驳回原因')?.trim() : undefined;
    if (decision === 'REJECTED' && !reason) return;
    action.mutate({ id: row.id, decision, reason });
  };
  const columns: ColumnDef<VerificationRow>[] = [
    { id: 'applicant', header: '申请人', cell: ({ row }) => <div className="identity-cell"><span className="small-avatar"><UserRound size={16} /></span><div><strong>{row.original.applicant.profile?.name ?? '未完善用户'}</strong><small>{row.original.applicant.profile?.company?.name ?? row.original.applicant.phone}</small></div></div> },
    { accessorKey: 'type', header: '认证方式', cell: ({ getValue }) => label(getValue() as string) },
    { accessorKey: 'statement', header: '申请说明', cell: ({ getValue }) => <span className="clamped">{String(getValue())}</span> },
    { id: 'materials', header: '材料', cell: ({ row }) => `${row.original.materials.length} 份` },
    { accessorKey: 'status', header: '状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { accessorKey: 'createdAt', header: '提交时间', cell: ({ getValue }) => formatDate(getValue() as string, true) },
    { id: 'actions', header: '', cell: ({ row }) => row.original.status === 'PENDING' ? <div className="row-actions"><Button size="sm" onClick={() => decide(row.original, 'APPROVED')} disabled={action.isPending}><Check size={14} />通过</Button><Button size="sm" variant="outline" onClick={() => decide(row.original, 'REJECTED')} disabled={action.isPending}>驳回</Button></div> : null },
  ];
  return <ResourceLayout eyebrow="TRUST & VERIFICATION" title="认证审核" description="审核职业身份、名片工牌与企业邮箱认证材料。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} /></Card></ResourceLayout>;
}

export function ModerationPage() {
  const query = useResource<ReportRow>('reports', '/admin/reports');
  const action = useAction<{ id: string; status: string; action: string; note?: string }>('reports', ({ id, ...body }) => post(`/admin/reports/${id}/resolve`, body));
  const columns: ColumnDef<ReportRow>[] = [
    { accessorKey: 'reason', header: '举报原因', cell: ({ row }) => <div className="content-cell"><strong>{row.original.reason}</strong><small>{row.original.description ?? '无补充说明'}</small></div> },
    { accessorKey: 'targetType', header: '对象', cell: ({ row }) => <div className="stacked-cell"><strong>{label(row.original.targetType)}</strong><small>{row.original.targetId.slice(0, 10)}…</small></div> },
    { id: 'reporter', header: '举报人', cell: ({ row }) => row.original.reporter.profile?.name ?? row.original.reporter.phone },
    { accessorKey: 'status', header: '处理状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { accessorKey: 'createdAt', header: '举报时间', cell: ({ getValue }) => formatDate(getValue() as string, true) },
    { id: 'actions', header: '', cell: ({ row }) => row.original.status === 'PENDING' ? <div className="row-actions"><Button size="sm" variant="danger" onClick={() => action.mutate({ id: row.original.id, status: 'RESOLVED', action: 'CONTENT_REMOVED', note: '运营审核确认违规' })}>下架并结案</Button><Button size="sm" variant="outline" onClick={() => action.mutate({ id: row.original.id, status: 'DISMISSED', action: 'NONE', note: '运营审核未发现违规' })}>驳回举报</Button></div> : null },
  ];
  return <ResourceLayout eyebrow="TRUST & SAFETY" title="举报与审核" description="处理用户举报、内容下架与平台治理结论，所有动作进入审计日志。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} /></Card></ResourceLayout>;
}

export function InvitationsPage() {
  const query = useResource<InvitationRow>('invitations', '/admin/invitations');
  const create = useAction<{ source: string; maxUses: number; expiresInDays: number }>('invitations', (body) => post('/admin/invitations', body));
  const columns: ColumnDef<InvitationRow>[] = [
    { accessorKey: 'code', header: '邀请码', cell: ({ getValue }) => <code className="code-pill">{String(getValue())}</code> },
    { accessorKey: 'source', header: '渠道来源' },
    { id: 'usage', header: '使用进度', cell: ({ row }) => <div className="usage-cell"><span>{row.original.uses} / {row.original.maxUses}</span><i><b style={{ width: `${Math.min(row.original.uses / row.original.maxUses * 100, 100)}%` }} /></i></div> },
    { accessorKey: 'expiresAt', header: '有效期至', cell: ({ getValue }) => formatDate(getValue() as string) },
    { id: 'status', header: '状态', cell: ({ row }) => <StatusBadge value={new Date(row.original.expiresAt) > new Date() && row.original.uses < row.original.maxUses ? 'ACTIVE' : 'EXPIRED'} /> },
  ];
  const add = () => { const source = window.prompt('请输入邀请渠道名称')?.trim(); if (source) create.mutate({ source, maxUses: 100, expiresInDays: 30 }); };
  return <ResourceLayout eyebrow="GROWTH CHANNELS" title="邀请渠道" description="追踪活动、社群与合作伙伴渠道的邀请码使用与归因。" actions={<Button onClick={add}>创建邀请渠道</Button>} loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} /></Card></ResourceLayout>;
}

export function AuditPage() {
  const query = useResource<AuditRow>('audit', '/admin/audit-logs?limit=100');
  const columns: ColumnDef<AuditRow>[] = [
    { accessorKey: 'action', header: '操作', cell: ({ row }) => <div className="stacked-cell"><strong>{row.original.action}</strong><small>{row.original.resource} · {row.original.resourceId.slice(0, 14)}</small></div> },
    { accessorKey: 'actorName', header: '操作人' },
    { accessorKey: 'resource', header: '资源类型', cell: ({ getValue }) => <Badge>{String(getValue())}</Badge> },
    { accessorKey: 'metadata', header: '变更摘要', cell: ({ getValue }) => <code className="metadata-cell">{getValue() ? JSON.stringify(getValue()).slice(0, 80) : '—'}</code> },
    { accessorKey: 'createdAt', header: '发生时间', cell: ({ getValue }) => formatDate(getValue() as string, true) },
  ];
  return <ResourceLayout eyebrow="SECURITY AUDIT" title="审计日志" description="追踪所有高风险管理动作、责任人、资源对象与变更摘要。" loading={query.isLoading}><Card><DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="搜索操作、资源或管理员…" /></Card></ResourceLayout>;
}

export function SystemPage() {
  const health = useQuery({ queryKey: ['system', 'health'], queryFn: () => get<{ service: string; status: string; dependencies: Record<string, string>; uptimeSeconds: number }>('/health') });
  const metrics = useQuery({ queryKey: ['system', 'metrics'], queryFn: () => get<Record<string, unknown>>('/health/metrics') });
  return <div className="page-stack"><PageHeader eyebrow="SYSTEM CONTROL" title="系统健康" description="观察 API、数据库与平台依赖的实时健康状态。" actions={<Button variant="outline" onClick={() => { health.refetch(); metrics.refetch(); }}><RefreshCw size={16} />立即检查</Button>} /><div className="health-grid"><Card><span className="health-icon success"><ShieldCheck /></span><div><span>核心 API</span><strong>博派会平台服务</strong><StatusBadge value={health.data?.status === 'ok' ? 'HEALTHY' : 'ERROR'} /></div></Card><Card><span className="health-icon success"><FileText /></span><div><span>主数据库</span><strong>PostgreSQL</strong><StatusBadge value={health.data?.dependencies.database === 'ok' ? 'HEALTHY' : 'ERROR'} /></div></Card><Card><span className="health-icon info"><AlertTriangle /></span><div><span>服务运行时长</span><strong>{health.data ? `${Math.floor(health.data.uptimeSeconds / 3600)} 小时` : '—'}</strong><Badge>实时</Badge></div></Card></div><Card className="metrics-card"><div className="card-heading"><div><span>OBSERVABILITY</span><h2>请求指标快照</h2></div></div><pre>{JSON.stringify(metrics.data ?? {}, null, 2)}</pre></Card></div>;
}
