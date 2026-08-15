import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, SlidersHorizontal } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '../components/app-shell';
import { DataTable } from '../components/data-table';
import { Button, Card, Dialog, DialogContent, DialogTrigger, Input, Select, Textarea } from '../components/ui';
import { get, patch, post } from '../lib/api';
import { formatDate, formatMoney, StatusBadge } from '../lib/presentation';
import type { Collection } from '../lib/types';

interface ProjectRow { id: string; code: string; name: string; description?: string; status: string; progress: number; budget?: number; risk: string; startsAt?: string; endsAt?: string; updatedAt: string; company?: { id: string; name: string }; opportunity?: { id: string; title: string }; owner?: { id: string; phone: string; profile?: { name?: string } } }
interface CompanyOption { id: string; name: string }
interface UserOption { id: string; name: string; phone: string }

export function ProjectsPage() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const projects = useQuery({ queryKey: ['admin', 'projects'], queryFn: () => get<Collection<ProjectRow>>('/admin/projects') });
  const companies = useQuery({ queryKey: ['admin', 'project-companies'], queryFn: () => get<Collection<CompanyOption>>('/admin/companies') });
  const users = useQuery({ queryKey: ['admin', 'project-users'], queryFn: () => get<Collection<UserOption>>('/admin/users') });
  const create = useMutation({ mutationFn: (body: Record<string, unknown>) => post('/admin/projects', body), onSuccess: async () => { toast.success('项目已创建'); setOpen(false); await client.invalidateQueries({ queryKey: ['admin', 'projects'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '创建失败') });
  const update = useMutation({ mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => patch(`/admin/projects/${id}`, body), onSuccess: async () => { toast.success('项目进度已更新'); await client.invalidateQueries({ queryKey: ['admin', 'projects'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '更新失败') });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    create.mutate({
      name: data.get('name'), description: data.get('description') || undefined,
      companyId: data.get('companyId') || undefined, ownerId: data.get('ownerId') || undefined,
      budget: data.get('budget') ? Number(data.get('budget')) : undefined,
      startsAt: data.get('startsAt') || undefined, endsAt: data.get('endsAt') || undefined,
    });
  }

  function advance(row: ProjectRow) {
    const progressInput = window.prompt('请输入新的项目进度（0-100）', String(row.progress));
    if (progressInput === null) return;
    const progress = Number(progressInput);
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) return toast.error('项目进度应为 0-100 的整数');
    const status = progress === 100 ? 'COMPLETED' : row.status === 'PLANNING' ? 'ACTIVE' : row.status;
    update.mutate({ id: row.id, body: { progress, status } });
  }

  const columns: ColumnDef<ProjectRow>[] = [
    { accessorKey: 'name', header: '项目', cell: ({ row }) => <div className="content-cell"><strong>{row.original.name}</strong><small><code>{row.original.code}</code> · {row.original.company?.name ?? '平台项目'}</small></div> },
    { accessorKey: 'status', header: '状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { accessorKey: 'progress', header: '进度', cell: ({ row }) => <div className="project-progress"><span>{row.original.progress}%</span><i><b style={{ width: `${row.original.progress}%` }} /></i></div> },
    { accessorKey: 'risk', header: '风险', cell: ({ row }) => <StatusBadge value={row.original.risk} /> },
    { accessorKey: 'budget', header: '项目预算', cell: ({ getValue }) => formatMoney(getValue() as number) },
    { id: 'owner', header: '负责人', cell: ({ row }) => row.original.owner?.profile?.name ?? row.original.owner?.phone ?? '待分配' },
    { id: 'period', header: '计划周期', cell: ({ row }) => <span>{formatDate(row.original.startsAt)} – {formatDate(row.original.endsAt)}</span> },
    { id: 'actions', header: '', cell: ({ row }) => <Button size="sm" variant="outline" onClick={() => advance(row.original)} disabled={update.isPending}><SlidersHorizontal size={14} />更新进度</Button> },
  ];

  return <div className="page-stack"><PageHeader eyebrow="PROJECT DELIVERY" title="项目管理" description="将高价值合作机会转成可执行项目，持续跟踪负责人、进度、预算与风险。" actions={<Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button><Plus size={16} />创建项目</Button></DialogTrigger><DialogContent title="创建平台项目" description="先建立最小可执行的项目档案，后续再逐步补充进度。"><form className="form-grid" onSubmit={submit}><label className="span-2"><span>项目名称</span><Input name="name" required minLength={2} placeholder="例如：智能座舱产业合作闭门会" /></label><label className="span-2"><span>项目说明</span><Textarea name="description" rows={3} placeholder="项目目标、交付边界和成功标准" /></label><label><span>关联公司</span><Select name="companyId"><option value="">平台项目</option>{companies.data?.items.map((company) => <option value={company.id} key={company.id}>{company.name}</option>)}</Select></label><label><span>负责人</span><Select name="ownerId"><option value="">暂不分配</option>{users.data?.items.map((user) => <option value={user.id} key={user.id}>{user.name} · {user.phone}</option>)}</Select></label><label><span>预算（元）</span><Input name="budget" type="number" min="0" placeholder="100000" /></label><label><span>开始日期</span><Input name="startsAt" type="date" /></label><label><span>计划结束</span><Input name="endsAt" type="date" /></label><div className="form-actions span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>取消</Button><Button type="submit" disabled={create.isPending}>{create.isPending ? '创建中…' : '创建项目'}</Button></div></form></DialogContent></Dialog>} /><Card><DataTable data={projects.data?.items ?? []} columns={columns} searchPlaceholder="搜索项目名称、编号、公司或负责人…" emptyTitle="暂无项目" emptyDescription="从创建第一个平台合作项目开始。" /></Card></div>;
}
