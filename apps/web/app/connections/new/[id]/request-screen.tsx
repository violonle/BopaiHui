'use client';

import { ArrowLeft, BriefcaseBusiness, Check, GraduationCap, Handshake, MoreHorizontal, Search, TrendingUp, UserRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { track } from '../../../../lib/analytics/client';

const apiUrl = '/api';
const reasons = [{ label: '商务合作', copy: '寻求业务合作、项目合作或资源互补', icon: Handshake }, { label: '行业交流', copy: '交流行业见解、趋势洞察或经验分享', icon: UserRound }, { label: '寻求合作伙伴', copy: '寻找技术、产品或市场方面的合作伙伴', icon: Search }, { label: '投资/融资', copy: '寻求融资、投资或并购相关合作', icon: TrendingUp }, { label: '求职咨询', copy: '寻求职业建议、内推或求职机会', icon: GraduationCap }, { label: '其他原因', copy: '其他自定义的联系目的', icon: MoreHorizontal }];

export function ConnectionRequestScreen({ id }: { id: string }) {
  const router = useRouter();
  const [profile, setProfile] = useState<{ name: string; jobTitle?: string; company?: { name: string }; city?: string; seniority?: string; commonConnectionsCount?: number } | null>(null);
  const [viewer, setViewer] = useState<{ name?: string; jobTitle?: string; company?: { name: string }; city?: string } | null>(null);
  const [reason, setReason] = useState(reasons[0].label);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => { Promise.all([fetch(`${apiUrl}/profiles/${id}`, { credentials: 'include' }).then((response) => response.json()), fetch(`${apiUrl}/profile/me`, { credentials: 'include' }).then((response) => response.ok ? response.json() : null)]).then(([target, current]) => { setProfile(target); setViewer(current); }); }, [id]);
  async function submit(event: FormEvent | ReactMouseEvent) { event.preventDefault(); const introduction = `${viewer?.name ?? '博派会用户'}希望就${reason}与您建立联系。${note}`; const response = await fetch(`${apiUrl}/connections/${id}`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reason: `${reason}：${note || '希望进一步交流相关合作。'}`, introduction }) }); if (response.ok) { void track({ name: 'CONNECTION_REQUESTED', page: 'P06', objectType: 'PERSON', objectId: id, result: 'SUCCESS' }); router.push(`/people/${id}`); } else setMessage('连接请求发送失败，请检查是否已有待处理请求。'); }
  return <div className="connection-request"><div className="connection-mobile">
    <header><button aria-label="返回" onClick={() => router.back()}><ArrowLeft /></button><h1>认识一下</h1><span /></header>
    <ol className="connection-mobile-steps"><li className="active"><b>1</b><span>选择原因</span></li><li><b>2</b><span>生成介绍</span></li><li><b>3</b><span>确认发送</span></li></ol>
    <section className="connection-mobile-target"><span>{profile?.name?.slice(0, 1) ?? '—'}</span><div><h2>{profile?.name ?? '加载中'}</h2><p>{profile?.jobTitle ?? '未设置职业头衔'}　|　{profile?.company?.name ?? '未设置公司'}</p><b>⌖ {profile?.city ?? '城市未设置'} · {profile?.seniority ? seniorityLabel(profile.seniority) : '经验未设置'}　♙ {profile?.commonConnectionsCount ?? 0} 位共同联系人</b></div><i>✓</i></section>
    <main>
      <h2>联系原因 <b>·</b></h2><p>请选择你与对方建立联系的原因</p>
      <div className="connection-mobile-reasons">{[{ label: '交流行业问题', icon: '•••' }, { label: '有合作机会', icon: '♢' }, { label: '有招聘机会', icon: '♙' }, { label: '了解产品', icon: '◆' }, { label: '希望请教', icon: '◆' }, { label: '其他', icon: '•••' }].map((item) => <button className={reason === (item.label === '有合作机会' ? reasons[0].label : item.label) ? 'active' : ''} key={item.label} onClick={() => setReason(item.label === '有合作机会' ? reasons[0].label : item.label)} type="button"><strong>{item.icon}</strong>{item.label}</button>)}</div>
      <div className="connection-mobile-note"><h2>补充说明 <small>（选填）</small></h2><p>补充更多信息，有助于 AI 生成更贴合的介绍语</p><textarea maxLength={200} onChange={(event) => setNote(event.target.value)} placeholder="请补充你的合作方向、需求或相关背景（选填）" value={note} /><small>{note.length}/200</small><span><Check /> AI将根据你的资料与原因生成介绍语</span></div>
    </main>
    {message && <p className="connection-error">{message}</p>}
    <footer><button data-requires-auth onClick={(event) => { void submit(event); }} type="button">下一步：生成介绍语</button></footer>
  </div><div className="stage5-mobile-freeze"><strong>移动端连接流程设计已冻结</strong><span>当前目录未提供该页面高保真稿，暂不自行扩展。</span></div><header><b>P03</b><h1>发起连接</h1></header><div className="connection-stepper">{['选择联系原因', 'AI 生成介绍语', '预览并发送', '发送成功'].map((label, index) => <span className={index === 0 ? 'active' : ''} key={label}><i>{index + 1}</i>{label}</span>)}</div><div className="connection-columns"><form onSubmit={submit}><h2>选择联系原因</h2><p>请选择您与对方建立联系的目的，AI 将为您生成更合适的介绍语</p><div className="connection-reasons">{reasons.map(({ label, copy, icon: Icon }) => <button className={reason === label ? 'active' : ''} key={label} onClick={() => setReason(label)} type="button"><Icon /><strong>{label}</strong><span>{copy}</span></button>)}</div><label>补充说明 <small>（可选）</small><textarea maxLength={200} onChange={(event) => setNote(event.target.value)} placeholder="请简要描述您希望与对方建立联系的背景或期待..." value={note} /></label>{message && <p className="connection-error">{message}</p>}<footer><button onClick={() => router.back()} type="button">取消</button><button data-requires-auth type="submit">下一步：AI 生成介绍语</button></footer></form><aside><section><h2>联系对象</h2><div className="connection-person"><span>{profile?.name?.slice(0, 1) ?? '—'}</span><div><strong>{profile?.name ?? '加载中'}</strong><small>{[profile?.company?.name, profile?.jobTitle].filter(Boolean).join(' · ') || '未设置职业信息'}</small></div></div><hr /><h3>你的个人信息（对方可见）</h3><div className="connection-person small"><span>{viewer?.name?.slice(0, 1) ?? '—'}</span><div><strong>{viewer?.name ?? '加载中'}</strong><small>{[viewer?.company?.name, viewer?.jobTitle].filter(Boolean).join(' · ') || '未设置职业信息'}</small></div></div></section><section><h2><BriefcaseBusiness /> 小贴士</h2><p>真诚清晰的沟通更容易获得回复</p><p>介绍语将展示您的姓名、职位和公司</p><p>您可以在消息中心查看连接进度</p></section></aside></div></div>;
    }

function seniorityLabel(value: string) { const labels: Record<string, string> = { UNDER_ONE: '1年以内', ONE_TO_THREE: '1-3年', THREE_TO_FIVE: '3-5年', FIVE_TO_TEN: '5-10年', TEN_PLUS: '10年+' }; return labels[value] ?? value; }
