import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Bot, CheckCircle2, KeyRound, Mail, Plus, ServerCog, Smartphone } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '../components/app-shell';
import { DataTable } from '../components/data-table';
import { Badge, Button, Card, Dialog, DialogContent, DialogTrigger, Input, Select, Switch } from '../components/ui';
import { get, patch, post, put } from '../lib/api';
import { formatDate, StatusBadge } from '../lib/presentation';
import type { Collection } from '../lib/types';

type IntegrationType = 'LLM' | 'SMS' | 'EMAIL';
interface Integration { id: string; type: IntegrationType; name: string; provider: string; enabled: boolean; config: Record<string, unknown>; secretHint?: string; hasSecret: boolean; health: string; lastCheckedAt?: string; updatedAt: string; _count: { models: number } }
interface AiModel { id: string; integrationId: string; modelKey: string; displayName: string; capabilities: string[]; contextWindow?: number; enabled: boolean; isDefault: boolean; updatedAt: string; integration: { name: string; provider: string; enabled: boolean } }

const copy = {
  LLM: { eyebrow: 'AI PLATFORM', title: '大模型管理', description: '统一管理大模型服务商、模型能力、上下文窗口与默认路由。', icon: Bot, providers: ['OpenAI', '阿里云百炼', '火山方舟', '智谱 AI', 'DeepSeek', '兼容 OpenAI 接口'], name: '默认大模型服务' },
  SMS: { eyebrow: 'MESSAGING INFRASTRUCTURE', title: '短信服务', description: '管理验证码与运营通知短信的服务商、签名、模板和启停状态。', icon: Smartphone, providers: ['阿里云短信', '腾讯云短信', '华为云短信', '容联云', '自定义 HTTP 网关'], name: '默认短信服务' },
  EMAIL: { eyebrow: 'EMAIL INFRASTRUCTURE', title: '邮件服务', description: '管理系统邮件、通知邮件的发送域、发件人和服务凭据。', icon: Mail, providers: ['Resend', 'Amazon SES', 'SendGrid', '阿里云邮件推送', 'SMTP'], name: '默认邮件服务' },
} as const;

export function IntegrationsPage({ type }: { type: IntegrationType }) {
  const client = useQueryClient();
  const meta = copy[type];
  const Icon = meta.icon;
  const query = useQuery({ queryKey: ['admin', 'integrations', type], queryFn: () => get<Collection<Integration>>(`/admin/integrations?type=${type}`) });
  const models = useQuery({ queryKey: ['admin', 'ai-models'], queryFn: () => get<Collection<AiModel>>('/admin/ai-models'), enabled: type === 'LLM' });
  const current = query.data?.items[0];
  const [enabled, setEnabled] = useState(false);
  const [provider, setProvider] = useState<string>(meta.providers[0]);
  const [modelOpen, setModelOpen] = useState(false);
  useEffect(() => { if (current) { setEnabled(current.enabled); setProvider(current.provider); } }, [current]);
  const save = useMutation({ mutationFn: (body: Record<string, unknown>) => put('/admin/integrations', body), onSuccess: async () => { toast.success('服务配置已安全保存'); await client.invalidateQueries({ queryKey: ['admin', 'integrations', type] }); await client.invalidateQueries({ queryKey: ['admin', 'overview'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '保存失败') });
  const createModel = useMutation({ mutationFn: (body: Record<string, unknown>) => post('/admin/ai-models', body), onSuccess: async () => { toast.success('模型已添加'); setModelOpen(false); await client.invalidateQueries({ queryKey: ['admin', 'ai-models'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '添加失败') });
  const updateModel = useMutation({ mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => patch(`/admin/ai-models/${id}`, body), onSuccess: async () => { toast.success('模型状态已更新'); await client.invalidateQueries({ queryKey: ['admin', 'ai-models'] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : '更新失败') });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const config = type === 'LLM'
      ? { baseUrl: data.get('baseUrl'), organization: data.get('organization') }
      : type === 'SMS'
        ? { signName: data.get('signName'), templateCode: data.get('templateCode'), region: data.get('region') }
        : { fromName: data.get('fromName'), fromEmail: data.get('fromEmail'), replyTo: data.get('replyTo') };
    save.mutate({ type, name: current?.name ?? meta.name, provider, enabled, config, secret: data.get('secret') || undefined });
  }
  function submitModel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current) return;
    const data = new FormData(event.currentTarget);
    createModel.mutate({ integrationId: current.id, modelKey: data.get('modelKey'), displayName: data.get('displayName'), contextWindow: data.get('contextWindow') ? Number(data.get('contextWindow')) : undefined, capabilities: data.getAll('capabilities'), enabled: true, isDefault: Boolean(data.get('isDefault')) });
  }

  const modelColumns: ColumnDef<AiModel>[] = [
    { accessorKey: 'displayName', header: '模型', cell: ({ row }) => <div className="stacked-cell"><strong>{row.original.displayName}</strong><small><code>{row.original.modelKey}</code></small></div> },
    { id: 'provider', header: '服务商', cell: ({ row }) => row.original.integration.provider },
    { id: 'capabilities', header: '能力', cell: ({ row }) => <div className="tag-list">{row.original.capabilities.map((capability) => <Badge key={capability}>{capability}</Badge>)}</div> },
    { accessorKey: 'contextWindow', header: '上下文', cell: ({ getValue }) => getValue() ? `${Number(getValue()).toLocaleString()} tokens` : '—' },
    { accessorKey: 'isDefault', header: '路由', cell: ({ row }) => row.original.isDefault ? <Badge tone="info">默认模型</Badge> : <Badge>备用</Badge> },
    { accessorKey: 'enabled', header: '状态', cell: ({ row }) => <Switch checked={row.original.enabled} onCheckedChange={(enabled) => updateModel.mutate({ id: row.original.id, body: { enabled } })} /> },
  ];

  return <div className="page-stack"><PageHeader eyebrow={meta.eyebrow} title={meta.title} description={meta.description} actions={type === 'LLM' && <Dialog open={modelOpen} onOpenChange={setModelOpen}><DialogTrigger asChild><Button disabled={!current}><Plus size={16} />添加模型</Button></DialogTrigger><DialogContent title="添加模型" description="模型标识必须与服务商接口中的 model 字段一致。"><form className="form-grid" onSubmit={submitModel}><label><span>模型标识</span><Input name="modelKey" required placeholder="gpt-5.2" /></label><label><span>显示名称</span><Input name="displayName" required placeholder="GPT-5.2" /></label><label><span>上下文窗口</span><Input name="contextWindow" type="number" min="1" placeholder="128000" /></label><label className="checkbox-field"><input type="checkbox" name="isDefault" /><span>设为当前服务的默认模型</span></label><fieldset className="capability-picker span-2"><legend>模型能力</legend>{['文本生成', '结构化输出', '工具调用', '视觉理解', '深度推理'].map((item) => <label key={item}><input name="capabilities" value={item} type="checkbox" /><span>{item}</span></label>)}</fieldset><div className="form-actions span-2"><Button variant="outline" type="button" onClick={() => setModelOpen(false)}>取消</Button><Button type="submit" disabled={createModel.isPending}>添加模型</Button></div></form></DialogContent></Dialog>} /><div className="integration-layout"><Card className="integration-status"><div className="integration-logo"><Icon size={25} /></div><div><span>{meta.title}状态</span><strong>{current?.provider ?? '尚未接入服务商'}</strong><div>{current ? <StatusBadge value={current.health} /> : <StatusBadge value="UNCONFIGURED" />}{current?.lastCheckedAt && <small>配置检查于 {formatDate(current.lastCheckedAt, true)}</small>}</div></div><Switch checked={enabled} onCheckedChange={setEnabled} /></Card><Card className="integration-form-card"><div className="card-heading"><div><span>SERVICE CONFIGURATION</span><h2>服务接入配置</h2></div><Badge tone={current?.hasSecret ? 'success' : 'warning'}><KeyRound size={12} /> {current?.hasSecret ? `凭据 ${current.secretHint}` : '未配置凭据'}</Badge></div><form className="form-grid integration-form" onSubmit={submit}><label><span>服务提供商</span><Select value={provider} onChange={(event) => setProvider(event.target.value)}>{meta.providers.map((item) => <option key={item}>{item}</option>)}</Select></label><label><span>配置名称</span><Input value={current?.name ?? meta.name} disabled /></label>{type === 'LLM' && <><label className="span-2"><span>API Base URL</span><Input name="baseUrl" defaultValue={String(current?.config.baseUrl ?? '')} placeholder="https://api.openai.com/v1" /></label><label className="span-2"><span>组织标识（可选）</span><Input name="organization" defaultValue={String(current?.config.organization ?? '')} placeholder="org_..." /></label></>}{type === 'SMS' && <><label><span>短信签名</span><Input name="signName" defaultValue={String(current?.config.signName ?? '')} placeholder="博派会" /></label><label><span>验证码模板</span><Input name="templateCode" defaultValue={String(current?.config.templateCode ?? '')} placeholder="SMS_123456" /></label><label className="span-2"><span>服务区域</span><Input name="region" defaultValue={String(current?.config.region ?? '')} placeholder="cn-hangzhou" /></label></>}{type === 'EMAIL' && <><label><span>发件人名称</span><Input name="fromName" defaultValue={String(current?.config.fromName ?? '')} placeholder="博派会" /></label><label><span>发件邮箱</span><Input name="fromEmail" type="email" defaultValue={String(current?.config.fromEmail ?? '')} placeholder="notice@bopaihui.com" /></label><label className="span-2"><span>回复邮箱</span><Input name="replyTo" type="email" defaultValue={String(current?.config.replyTo ?? '')} placeholder="support@bopaihui.com" /></label></>}<label className="span-2"><span>{type === 'EMAIL' && provider === 'SMTP' ? 'SMTP 密码' : 'API 密钥 / Secret'}</span><Input name="secret" type="password" placeholder={current?.hasSecret ? '留空则保留现有凭据' : '输入服务凭据'} autoComplete="new-password" /></label><div className="secret-note span-2"><ServerCog size={17} /><p><strong>凭据将加密保存</strong><span>后台不会再次返回明文，仅显示末四位用于辨识。</span></p></div><div className="form-actions span-2"><Button type="submit" disabled={save.isPending}>{save.isPending ? '保存中…' : '保存服务配置'}</Button></div></form></Card></div>{type === 'LLM' && <Card><div className="section-heading"><div><h2>模型目录</h2><p>控制业务可使用的模型和默认路由。</p></div><span><CheckCircle2 size={16} /> {models.data?.items.filter((model) => model.enabled).length ?? 0} 个模型可用</span></div><DataTable data={models.data?.items ?? []} columns={modelColumns} searchPlaceholder="搜索模型名称、标识或能力…" emptyTitle="尚未配置模型" emptyDescription="保存大模型服务后，添加第一个可用模型。" /></Card>}</div>;
}
