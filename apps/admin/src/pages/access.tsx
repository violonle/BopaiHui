import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, KeyRound, Plus, Shield, ShieldCheck, UserCog } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '../components/app-shell';
import { DataTable } from '../components/data-table';
import { Badge, Button, Card, Dialog, DialogContent, DialogTrigger, Input, Switch, Textarea } from '../components/ui';
import { get, patch, post, put } from '../lib/api';
import { formatDate, StatusBadge } from '../lib/presentation';

interface PermissionGroup { group: string; items: Array<[string, string]> }
interface AdminRole { id: string; code: string; name: string; description?: string; permissions: string[]; active: boolean; updatedAt: string; _count: { assignments: number } }
interface RolesResponse { roles: AdminRole[]; permissionGroups: PermissionGroup[] }
interface Administrator { id: string; name: string; phone: string; email?: string; status: string; superAdmin: boolean; roles: Array<{ id: string; name: string; code: string; active: boolean; assignedBy: string; createdAt: string }>; lastActiveAt: string }

export function RolesPage() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const query = useQuery({ queryKey: ['admin', 'roles'], queryFn: () => get<RolesResponse>('/admin/roles') });
  const create = useMutation({ mutationFn: (body: Record<string, unknown>) => post('/admin/roles', body), onSuccess: async () => { toast.success('运营角色已创建'); setOpen(false); await client.invalidateQueries({ queryKey: ['admin', 'roles'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '创建失败') });
  const update = useMutation({ mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => patch(`/admin/roles/${id}`, body), onSuccess: async () => { toast.success('角色权限已更新'); await client.invalidateQueries({ queryKey: ['admin', 'roles'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '更新失败') });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    create.mutate({ code: data.get('code'), name: data.get('name'), description: data.get('description'), permissions: data.getAll('permissions') });
  }
  function togglePermission(role: AdminRole, permission: string) {
    const permissions = role.permissions.includes(permission) ? role.permissions.filter((item) => item !== permission) : [...role.permissions, permission];
    update.mutate({ id: role.id, body: { permissions } });
  }

  return <div className="page-stack"><PageHeader eyebrow="ROLE-BASED ACCESS CONTROL" title="角色与权限" description="按运营职责建立管理员分类，权限默认最小化并可随岗位调整。" actions={<Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button><Plus size={16} />创建运营角色</Button></DialogTrigger><DialogContent title="创建运营角色" description="角色编码创建后保持稳定，用于审计与权限判断。" className="wide-dialog"><form onSubmit={submit} className="role-form"><div className="form-grid"><label><span>角色名称</span><Input name="name" required placeholder="内容治理管理员" /></label><label><span>角色编码</span><Input name="code" required placeholder="CONTENT_OPERATOR" /></label><label className="span-2"><span>职责说明</span><Textarea name="description" rows={2} placeholder="负责动态、话题与举报的日常治理" /></label></div><div className="permission-picker">{query.data?.permissionGroups.map((group) => <fieldset key={group.group}><legend>{group.group}</legend>{group.items.map(([key, name]) => <label key={key}><input type="checkbox" name="permissions" value={key} /><span><b>{name}</b><small>{key}</small></span></label>)}</fieldset>)}</div><div className="form-actions"><Button type="button" variant="outline" onClick={() => setOpen(false)}>取消</Button><Button type="submit" disabled={create.isPending}>创建角色</Button></div></form></DialogContent></Dialog>} /><Card className="super-admin-card"><span><ShieldCheck size={22} /></span><div><strong>超级管理员</strong><p>拥有平台全部权限，不受运营角色配置影响。仅建议分配给平台负责人和安全负责人。</p></div><Badge tone="danger">不可降权</Badge></Card><div className="roles-grid">{query.data?.roles.map((role) => <Card className={`role-card ${!role.active ? 'disabled' : ''}`} key={role.id}><header><span><Shield size={19} /></span><div><strong>{role.name}</strong><code>{role.code}</code></div><Switch checked={role.active} onCheckedChange={(active) => update.mutate({ id: role.id, body: { active } })} /></header><p>{role.description || '暂无职责说明'}</p><div className="role-meta"><span>{role._count.assignments} 位管理员</span><span>{role.permissions.length} 项权限</span></div><div className="compact-permissions">{query.data.permissionGroups.map((group) => <section key={group.group}><h4>{group.group}</h4>{group.items.map(([key, name]) => <button className={role.permissions.includes(key) ? 'selected' : ''} key={key} onClick={() => togglePermission(role, key)} disabled={update.isPending}><i>{role.permissions.includes(key) && <Check size={11} />}</i><span>{name}</span></button>)}</section>)}</div></Card>)}</div></div>;
}

export function AdministratorsPage() {
  const client = useQueryClient();
  const [editing, setEditing] = useState<Administrator | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const admins = useQuery({ queryKey: ['admin', 'administrators'], queryFn: () => get<{ items: Administrator[] }>('/admin/administrators') });
  const roles = useQuery({ queryKey: ['admin', 'roles'], queryFn: () => get<RolesResponse>('/admin/roles') });
  const assign = useMutation({ mutationFn: ({ id, roleIds }: { id: string; roleIds: string[] }) => put(`/admin/administrators/${id}/roles`, { roleIds }), onSuccess: async () => { toast.success('管理员角色已更新'); setEditing(null); await client.invalidateQueries({ queryKey: ['admin', 'administrators'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '分配失败') });
  function edit(admin: Administrator) { setEditing(admin); setSelected(admin.roles.filter((role) => role.active).map((role) => role.id)); }
  const columns: ColumnDef<Administrator>[] = [
    { accessorKey: 'name', header: '管理员', cell: ({ row }) => <div className="identity-cell"><span className="small-avatar"><UserCog size={16} /></span><div><strong>{row.original.name}</strong><small>{row.original.email ?? row.original.phone}</small></div></div> },
    { id: 'type', header: '管理员类型', cell: ({ row }) => row.original.superAdmin ? <Badge tone="danger">超级管理员</Badge> : <Badge tone="info">运营管理员</Badge> },
    { id: 'roles', header: '运营角色', cell: ({ row }) => <div className="tag-list">{row.original.roles.length ? row.original.roles.map((role) => <Badge key={role.id} tone={role.active ? 'neutral' : 'warning'}>{role.name}</Badge>) : <span>—</span>}</div> },
    { accessorKey: 'status', header: '账号状态', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
    { accessorKey: 'lastActiveAt', header: '最近活跃', cell: ({ getValue }) => formatDate(getValue() as string, true) },
    { id: 'actions', header: '', cell: ({ row }) => row.original.superAdmin ? <span className="subdued">根权限</span> : <Button size="sm" variant="outline" onClick={() => edit(row.original)}><KeyRound size={14} />分配角色</Button> },
  ];
  return <div className="page-stack"><PageHeader eyebrow="ADMINISTRATOR MANAGEMENT" title="管理员" description="管理平台运营人员的岗位分类、有效角色与后台访问范围。" /><div className="admin-summary"><Card><span><ShieldCheck /></span><div><strong>{admins.data?.items.filter((item) => item.superAdmin).length ?? 0}</strong><small>超级管理员</small></div></Card><Card><span><UserCog /></span><div><strong>{admins.data?.items.filter((item) => !item.superAdmin).length ?? 0}</strong><small>运营管理员</small></div></Card><Card><span><Shield /></span><div><strong>{roles.data?.roles.filter((role) => role.active).length ?? 0}</strong><small>有效运营角色</small></div></Card></div><Card><DataTable data={admins.data?.items ?? []} columns={columns} searchPlaceholder="搜索管理员姓名、账号或角色…" /></Card><Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}><DialogContent title={`分配运营角色 · ${editing?.name ?? ''}`} description="一个管理员可承担多个岗位，最终权限为所有有效角色权限的并集。"><div className="assignment-list">{roles.data?.roles.filter((role) => role.active).map((role) => <button key={role.id} className={selected.includes(role.id) ? 'selected' : ''} onClick={() => setSelected((value) => value.includes(role.id) ? value.filter((id) => id !== role.id) : [...value, role.id])}><i>{selected.includes(role.id) && <Check size={13} />}</i><div><strong>{role.name}</strong><small>{role.description ?? `${role.permissions.length} 项权限`}</small></div></button>)}</div><div className="form-actions"><Button variant="outline" onClick={() => setEditing(null)}>取消</Button><Button disabled={assign.isPending || !editing} onClick={() => editing && assign.mutate({ id: editing.id, roleIds: selected })}>保存分配</Button></div></DialogContent></Dialog></div>;
}
