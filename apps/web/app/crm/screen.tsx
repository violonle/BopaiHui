'use client';

import { CalendarDays, ChevronRight, Compass, Filter, Home, MessageCircle, Plus, Search, UserRound, UsersRound, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';

const apiUrl = '/api';

type Stage = 'INITIAL_CONTACT' | 'NEEDS_CONFIRMED' | 'SOLUTION_DISCUSSION' | 'COMMERCIAL_NEGOTIATION' | 'WON' | 'ARCHIVED';
type RecordItem = {
  id: string;
  createdAt?: string;
  updatedAt?: string;
  title: string;
  stage: Stage;
  estimatedAmount?: number;
  priority: boolean;
  nextAction?: string;
  nextActionAt?: string;
  company?: { id?: string; name: string };
  contact?: { id?: string; name: string; jobTitle?: string };
};
type FollowUp = { id: string; type: string; summary: string; createdAt?: string; authorName?: string };
type RecordDetail = RecordItem & { followUps?: FollowUp[]; auditTrail?: Array<{ id: string; action: string; createdAt?: string }> };
type FollowUpType = 'CALL' | 'MEETING' | 'PROPOSAL' | 'NOTE';

const stages: Array<[Stage, string]> = [
  ['INITIAL_CONTACT', '初步接触'],
  ['NEEDS_CONFIRMED', '需求确认'],
  ['SOLUTION_DISCUSSION', '方案沟通'],
  ['COMMERCIAL_NEGOTIATION', '商务谈判'],
  ['WON', '签约/成交'],
];
const nextStage: Partial<Record<Stage, Stage>> = {
  INITIAL_CONTACT: 'NEEDS_CONFIRMED',
  NEEDS_CONFIRMED: 'SOLUTION_DISCUSSION',
  SOLUTION_DISCUSSION: 'COMMERCIAL_NEGOTIATION',
  COMMERCIAL_NEGOTIATION: 'WON',
};

export function CrmScreen() {
  const [items, setItems] = useState<RecordItem[]>([]);
  const [selected, setSelected] = useState<RecordItem | null>(null);
  const [detail, setDetail] = useState<RecordDetail | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activeView, setActiveView] = useState<'BOARD' | 'ALL' | 'PRIORITY' | 'ARCHIVED'>('BOARD');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | Stage>('ALL');
  const [sort, setSort] = useState<'RECENT' | 'AMOUNT'>('RECENT');
  const [creating, setCreating] = useState(false);
  const [createStage, setCreateStage] = useState<Stage>('INITIAL_CONTACT');
  const [createError, setCreateError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [followUpRecord, setFollowUpRecord] = useState<RecordItem | null>(null);
  const [followUpType, setFollowUpType] = useState<FollowUpType>('CALL');
  const [followUpSummary, setFollowUpSummary] = useState('');
  const [followUpError, setFollowUpError] = useState('');
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);

  const visibleItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const next = items.filter((item) => {
      if (activeView === 'PRIORITY' && !item.priority) return false;
      if (activeView === 'ARCHIVED' && item.stage !== 'ARCHIVED') return false;
      if (activeView !== 'ALL' && activeView !== 'ARCHIVED' && item.stage === 'ARCHIVED') return false;
      if (stageFilter !== 'ALL' && item.stage !== stageFilter) return false;
      return !keyword || `${item.title}${item.company?.name ?? ''}${item.contact?.name ?? ''}`.toLowerCase().includes(keyword);
    });
    return sort === 'AMOUNT' ? next.toSorted((a, b) => (b.estimatedAmount ?? 0) - (a.estimatedAmount ?? 0)) : next;
  }, [activeView, items, search, sort, stageFilter]);

  const boardStages: Array<[Stage, string]> = activeView === 'ARCHIVED'
    ? [['ARCHIVED', '已归档']]
    : activeView === 'ALL'
      ? [...stages, ['ARCHIVED', '已归档']]
      : stages;

  useEffect(() => {
    fetch(`${apiUrl}/crm/records`, { credentials: 'include' })
      .then((response) => {
        if (response.status === 401 || response.status === 403) { setForbidden(true); throw new Error(); }
        if (!response.ok) throw new Error();
        return response.json() as Promise<{ items: RecordItem[] }>;
      })
      .then(({ items: next }) => {
        setItems(next ?? []);
        if (next?.[0]) void selectRecord(next[0]);
      })
      .catch(() => setForbidden(true));
  }, []);

  async function selectRecord(record: RecordItem) {
    setSelected(record);
    setLoadingDetail(true);
    try {
      const response = await fetch(`${apiUrl}/crm/records/${record.id}`, { credentials: 'include' });
      setDetail(response.ok ? await response.json() as RecordDetail : record);
    } catch {
      setDetail(record);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function move(record: RecordItem) {
    const stage = nextStage[record.stage];
    if (!stage) return;
    const response = await fetch(`${apiUrl}/crm/records/${record.id}`, {
      method: 'PATCH', credentials: 'include', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ stage }),
    });
    if (!response.ok) return;
    const next = await response.json() as RecordItem;
    setItems((list) => list.map((item) => item.id === next.id ? next : item));
    setSelected(next);
    setDetail((current) => current ? { ...current, ...next } : next);
  }

  function openCreate(stage: Stage = 'INITIAL_CONTACT') {
    setCreateStage(stage === 'ARCHIVED' ? 'INITIAL_CONTACT' : stage);
    setCreateError('');
    setCreating(true);
  }

  async function createRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setCreateError('');
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get('estimatedAmount') ?? 0);
    try {
      const response = await fetch(`${apiUrl}/crm/records`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: String(form.get('title') ?? '').trim(),
          stage: String(form.get('stage') ?? createStage),
          estimatedAmount: Number.isFinite(amount) && amount > 0 ? Math.round(amount * 10000) : undefined,
          priority: form.get('priority') === 'on',
          nextAction: String(form.get('nextAction') ?? '').trim() || undefined,
        }),
      });
      if (!response.ok) {
        setCreateError(response.status === 401 || response.status === 403 ? '登录状态已失效，请重新登录' : '保存失败，请检查填写内容');
        return;
      }
      const record = await response.json() as RecordItem;
      setItems((current) => [record, ...current]);
      setCreating(false);
      await selectRecord(record);
    } catch {
      setCreateError('暂时无法连接服务，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  }

  function openFollowUp(record: RecordItem) {
    setFollowUpRecord(record);
    setFollowUpType('CALL');
    setFollowUpSummary('');
    setFollowUpError('');
  }

  function closeFollowUp() {
    if (submittingFollowUp) return;
    setFollowUpRecord(null);
  }

  async function createFollowUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!followUpRecord || !followUpSummary.trim()) {
      setFollowUpError('请填写跟进摘要');
      return;
    }
    setSubmittingFollowUp(true);
    setFollowUpError('');
    try {
      const response = await fetch(`${apiUrl}/crm/records/${followUpRecord.id}/follow-ups`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: followUpType, summary: followUpSummary.trim() }),
      });
      if (!response.ok) {
        setFollowUpError(response.status === 401 || response.status === 403 ? '登录状态已失效，请重新登录' : '保存跟进失败，请稍后重试');
        return;
      }
      const record = followUpRecord;
      setFollowUpRecord(null);
      await selectRecord(record);
    } catch {
      setFollowUpError('暂时无法连接服务，请稍后重试');
    } finally {
      setSubmittingFollowUp(false);
    }
  }

  return <div className="crm-page">
    <div className="crm-mobile">
      <header><h1>合作进展</h1><button onClick={() => openCreate()}><Plus /> 新增</button></header>
      <section className="crm-mobile-summary"><div><b>{items.filter((item) => item.stage !== 'WON' && item.stage !== 'ARCHIVED').length}</b><span><i>◔</i>进行中</span></div><div><b>{items.filter((item) => item.nextAction).length}</b><span><i>◷</i>待跟进</span></div><div><b>{items.filter((item) => item.stage === 'WON').length}</b><span><i>✓</i>已成交</span></div></section>
      <nav className="crm-mobile-tabs"><button className={stageFilter === 'ALL' ? 'active' : ''} onClick={() => setStageFilter('ALL')}>全部</button>{stages.map(([key, label]) => <button className={stageFilter === key ? 'active' : ''} key={label} onClick={() => setStageFilter(key)}>{label}</button>)}</nav>
      <section className="crm-mobile-search"><label><Search /><input aria-label="搜索合作对象" onChange={(event) => setSearch(event.target.value)} placeholder="搜索公司或合作机会" value={search} /></label><button aria-label="仅看重点合作" onClick={() => setActiveView((value) => value === 'PRIORITY' ? 'BOARD' : 'PRIORITY')}><Filter />重点</button></section>
      <section className="crm-mobile-list">
        {forbidden ? <div className="mobile-private-state"><h2>登录后查看合作进展</h2><p>CRM 记录仅对登录后的协作成员开放。</p><button data-requires-auth>登录 / 注册</button></div> : visibleItems.length ? visibleItems.map((item) => <MobileCrmCard active={selected?.id === item.id} item={item} key={item.id} onSelect={() => void selectRecord(item)} />) : <div className="crm-mobile-empty"><UsersRound /><h2>还没有符合条件的合作记录</h2><p>新增合作对象，或调整筛选条件继续查看。</p><button onClick={() => openCreate()}><Plus />新增合作对象</button></div>}
        {selected && !forbidden && <MobileCrmDetail detail={detail ?? selected} loading={loadingDetail} onMove={() => void move(detail ?? selected)} onAddFollowUp={() => openFollowUp(detail ?? selected)} />}
      </section>
      <nav className="crm-mobile-nav"><Link href="/home"><Home /><span>首页</span></Link><Link href="/discover"><Compass /><span>发现</span></Link><Link aria-label="发布" className="primary" data-requires-auth href="/opportunities/new"><Plus /><span className="sr-only">发布</span></Link><Link data-requires-auth href="/messages"><MessageCircle /><span>消息</span></Link><Link className="active" data-requires-auth href="/me"><UserRound /><span>我的</span></Link></nav>
    </div>
    <div className="crm-mobile-freeze" />
    <header><div><h1>合作进展</h1><p>集中管理合作对象、推进阶段并安排下一步行动</p></div></header>
    <nav aria-label="合作记录视图">{([['BOARD', '合作看板'], ['ALL', '全部合作'], ['PRIORITY', '重点关注'], ['ARCHIVED', '已归档']] as const).map(([key, label]) => <button className={activeView === key ? 'active' : ''} key={key} onClick={() => setActiveView(key)}>{label}</button>)}</nav>
    <div className="crm-filters"><label><Search /><input aria-label="搜索合作对象或公司" onChange={(event) => setSearch(event.target.value)} placeholder="搜索合作对象或公司..." value={search} /></label><select aria-label="合作阶段" onChange={(event) => setStageFilter(event.target.value as 'ALL' | Stage)} value={stageFilter}><option value="ALL">全部阶段</option>{[...stages, ['ARCHIVED', '已归档'] as [Stage, string]].map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><select aria-label="排序" onChange={(event) => setSort(event.target.value as 'RECENT' | 'AMOUNT')} value={sort}><option value="RECENT">最近更新</option><option value="AMOUNT">按预计金额</option></select><button className={activeView === 'PRIORITY' ? 'active' : ''} onClick={() => setActiveView((value) => value === 'PRIORITY' ? 'BOARD' : 'PRIORITY')}><Filter />仅看重点</button><button className="crm-create-primary" onClick={() => openCreate()}><Plus />新增合作</button></div>
    <div className={`crm-layout ${selected ? 'has-detail' : ''}`}><main><section className="crm-board" style={{ '--crm-columns': boardStages.length } as React.CSSProperties}>{boardStages.map(([key, label]) => <div className="crm-stage" key={key}><header><strong>{label}</strong><span>{visibleItems.filter((item) => item.stage === key).length}</span></header>{visibleItems.filter((item) => item.stage === key).map((item) => <button className={selected?.id === item.id ? 'active' : ''} key={item.id} onClick={() => void selectRecord(item)}><div><i>◆</i><b>{item.company?.name ?? item.title}</b>{item.priority && <span>★</span>}</div><strong>{item.title}</strong><small>联系人：{item.contact?.name ?? '待补充'}</small><small>预计金额：￥{((item.estimatedAmount ?? 0) / 10000).toFixed(0)}万</small><em>{item.nextAction ?? '待安排下一步行动'}</em></button>)}<button className="crm-add" onClick={() => openCreate(key)}><Plus />添加合作对象</button></div>)}</section></main>{selected && <aside><section className="crm-detail"><header><h2>{(detail ?? selected).company?.name ?? (detail ?? selected).title}</h2></header><p>{(detail ?? selected).title}</p>{(detail ?? selected).priority && <em>重点合作</em>}<h3>预计金额</h3><strong>￥{(((detail ?? selected).estimatedAmount ?? 0) / 10000).toFixed(0)}<small>万</small></strong><button disabled={!nextStage[(detail ?? selected).stage]} onClick={() => void move(detail ?? selected)}>{nextStage[(detail ?? selected).stage] ? '推进至下一阶段' : '已完成当前阶段'}</button><button className="crm-detail-follow-up" onClick={() => openFollowUp(detail ?? selected)}>添加跟进</button></section><section className="crm-detail-section"><h2>备注信息</h2><p>{(detail ?? selected).nextAction ?? '暂无备注，补充下一步行动后持续跟进。'}</p></section><section className="crm-detail-section"><h2>下一步行动</h2><p>{(detail ?? selected).nextAction ?? '安排下一次合作沟通'}</p><small>{(detail ?? selected).nextActionAt ? new Date((detail ?? selected).nextActionAt as string).toLocaleDateString('zh-CN') : '待安排时间'}</small></section><section className="crm-detail-section"><h2>跟进记录</h2>{detail?.followUps?.length ? detail.followUps.map((followUp) => <p key={followUp.id}>{followUp.summary}</p>) : <p>暂无跟进记录</p>}</section></aside>}</div>
    {creating && <div className="crm-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreating(false); }}><section aria-labelledby="crm-create-title" aria-modal="true" className="crm-dialog" role="dialog"><header><div><span>NEW COLLABORATION</span><h2 id="crm-create-title">添加合作对象</h2><p>记录合作主题和下一步行动，后续可持续推进阶段。</p></div><button aria-label="关闭添加合作对象" onClick={() => setCreating(false)}><X /></button></header><form onSubmit={createRecord}><label><span>合作名称</span><input autoFocus name="title" maxLength={120} placeholder="例如：新能源汽车渠道合作" required /></label><div><label><span>当前阶段</span><select name="stage" onChange={(event) => setCreateStage(event.target.value as Stage)} value={createStage}>{stages.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label><span>预计金额（万元）</span><input min="0" name="estimatedAmount" placeholder="选填" step="0.01" type="number" /></label></div><label><span>下一步行动</span><textarea maxLength={200} name="nextAction" placeholder="例如：下周二确认项目范围和报价" /></label><label className="crm-priority-check"><input name="priority" type="checkbox" />标记为重点合作</label>{createError && <p className="crm-dialog-error" role="alert">{createError}</p>}<footer><button type="button" onClick={() => setCreating(false)}>取消</button><button disabled={submitting} type="submit">{submitting ? '保存中…' : '保存合作记录'}</button></footer></form></section></div>}
    {followUpRecord && <div className="crm-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeFollowUp(); }}><section aria-labelledby="crm-follow-up-title" aria-modal="true" className="crm-dialog" role="dialog"><header><div><span>FOLLOW-UP</span><h2 id="crm-follow-up-title">添加跟进</h2><p>记录本次沟通结果，持续推进合作进展。</p></div><button aria-label="关闭添加跟进" onClick={closeFollowUp}><X /></button></header><form onSubmit={createFollowUp}><label><span>跟进方式</span><select aria-label="跟进方式" name="type" onChange={(event) => setFollowUpType(event.target.value as FollowUpType)} value={followUpType}><option value="CALL">电话</option><option value="MEETING">会议</option><option value="PROPOSAL">方案/报价</option><option value="NOTE">备注</option></select></label><label><span>跟进摘要</span><textarea aria-label="跟进摘要" autoFocus maxLength={1000} name="summary" onChange={(event) => setFollowUpSummary(event.target.value)} placeholder="例如：已完成需求沟通，下一步确认方案和报价" required value={followUpSummary} /></label>{followUpError && <p className="crm-dialog-error" role="alert">{followUpError}</p>}<footer><button type="button" onClick={closeFollowUp}>取消</button><button disabled={submittingFollowUp} type="submit">{submittingFollowUp ? '保存中…' : '保存跟进'}</button></footer></form></section></div>}
  </div>;
}

function MobileCrmCard({ item, active, onSelect }: { item: RecordItem; active: boolean; onSelect: () => void }) {
  const updatedAt = item.updatedAt ?? item.createdAt;
  return <article aria-label={`${item.company?.name ?? item.title}合作记录`} className={`crm-mobile-card ${active ? 'active' : ''}`} onClick={onSelect} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onSelect(); }} role="button" tabIndex={0}><div className="crm-mobile-company-mark">{(item.company?.name ?? item.title).slice(0, 1)}</div><div><time>{updatedAt ? new Date(updatedAt).toLocaleDateString('zh-CN') : '未设置时间'}</time><h2>{item.company?.name ?? item.title}</h2><h3>{item.title}</h3><em>{stages.find(([key]) => key === item.stage)?.[1] ?? item.stage}</em><p>♙ {item.contact?.name ?? '联系人未设置'}</p><p>▤ 预计金额：{item.estimatedAmount != null ? `${(item.estimatedAmount / 10000).toFixed(0)}万` : '未设置'}</p><p><CalendarDays /> 下一次行动：{item.nextAction ?? '未安排'}</p></div><ChevronRight /></article>;
}

function MobileCrmDetail({ detail, loading, onMove, onAddFollowUp }: { detail: RecordDetail; loading: boolean; onMove: () => void; onAddFollowUp: () => void }) {
  return <section aria-label="合作记录详情" className="crm-mobile-detail"><header><div><span>合作记录详情</span><h2>{detail.company?.name ?? detail.title}</h2><p>{detail.title}</p></div><em>{stages.find(([key]) => key === detail.stage)?.[1] ?? detail.stage}</em></header><dl><dt>负责人</dt><dd>{detail.contact?.name ?? '联系人未设置'}</dd><dt>预计金额</dt><dd>{detail.estimatedAmount != null ? `￥${(detail.estimatedAmount / 10000).toFixed(0)}万` : '未设置'}</dd><dt>下一步</dt><dd>{detail.nextAction ?? '未安排'}</dd></dl>{loading ? <p className="crm-mobile-detail-state">正在加载详情...</p> : <><div className="crm-mobile-detail-actions"><button disabled={!nextStage[detail.stage]} onClick={onMove}>{nextStage[detail.stage] ? '推进至下一阶段' : '已完成当前阶段'}</button><button onClick={onAddFollowUp} type="button">添加跟进</button></div><div className="crm-mobile-followups"><h3>跟进记录</h3>{detail.followUps?.length ? detail.followUps.map((item) => <p key={item.id}>{item.summary}</p>) : <p>暂无跟进记录</p>}</div></>}</section>;
}
