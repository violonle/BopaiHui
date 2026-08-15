'use client';

import { ArrowLeft, CalendarDays, Check, ChevronRight, Eye, Flag, MapPin, Sparkles, UserRound, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import type { ReactNode } from 'react';
import { track } from '../../../lib/analytics/client';

const apiUrl = '/api';
const types = [{ key: 'SUPPLY', label: '找供应商' }, { key: 'COOPERATION', label: '找项目' }, { key: 'TALENT', label: '技术合作' }, { key: 'INVESTMENT', label: '资金/投资' }, { key: 'TALENT', label: '找人才' }, { key: 'COOPERATION', label: '找渠道/资源' }, { key: 'SUPPLY', label: '找解决方案' }, { key: 'COOPERATION', label: '找市场' }, { key: 'COOPERATION', label: '其他' }];

export function NewOpportunityForm() {
  const router = useRouter();
  const [type, setType] = useState('SUPPLY');
  const [selectedType, setSelectedType] = useState('找供应商');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [tags, setTags] = useState('');
  const [budget, setBudget] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent, publish: boolean) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const created = await fetch(`${apiUrl}/opportunities`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type }) });
      if (!created.ok) throw new Error('创建失败');
      const item = await created.json() as { id: string };
      const updated = await fetch(`${apiUrl}/opportunities/${item.id}`, { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, description, city: city || null, tags: tags.split(/[，,]/).map((tag) => tag.trim()).filter(Boolean).slice(0, 5), budgetMin: budget ? Number(budget) * 10000 : null, budgetMax: budget ? Number(budget) * 20000 : null, targetRoles: [], targetCompanyTypes: [], visibility: 'PUBLIC' }) });
      if (!updated.ok) throw new Error('保存失败');
      if (!publish) { setMessage('草稿已保存'); return; }
      const published = await fetch(`${apiUrl}/opportunities/${item.id}/publish`, { method: 'POST', credentials: 'include' });
      if (!published.ok) { const result = await published.json() as { message?: string }; throw new Error(result.message ?? '发布失败'); }
      void track({ name: 'OPPORTUNITY_PUBLISHED', page: 'P07', objectType: 'OPPORTUNITY', objectId: item.id, result: 'SUCCESS' });
      router.push(`/opportunities/${item.id}/matches`);
    } catch (error) { setMessage(error instanceof Error ? error.message : '操作失败'); } finally { setBusy(false); }
  }

  return <div className="publish-opportunity"><header className="publish-title"><Link href="/opportunities"><ArrowLeft /></Link><h1>发布合作机会</h1></header><div className="publish-columns"><form className="publish-form" onSubmit={(event) => submit(event, true)}>
    <section><h2>1. 基本信息</h2><label>合作类型 <b>*</b></label><div className="publish-type-grid">{types.slice(0, 6).map((item) => <button className={selectedType === item.label ? 'active' : ''} key={item.label} onClick={() => { setType(item.key); setSelectedType(item.label); }} type="button">{item.label}</button>)}</div><label htmlFor="opportunity-title">机会标题 <b>*</b></label><div className="input-count"><input id="opportunity-title" maxLength={60} onChange={(event) => setTitle(event.target.value)} placeholder="请用一句话清晰描述你正在寻找的合作机会（不超过60字）" value={title} /><small>{title.length}/60</small></div><div className="publish-two"><label>合作领域<select><option>请选择合作领域</option><option>人工智能</option></select></label><label>细分领域（可选）<select><option>请选择细分领域</option><option>自动驾驶</option></select></label></div></section>
    <section><h2>2. 需求详情</h2><label htmlFor="opportunity-description">详细描述 <b>*</b></label><div className="input-count textarea"><textarea id="opportunity-description" maxLength={2000} onChange={(event) => setDescription(event.target.value)} placeholder="请详细描述您的需求背景、目标、合作内容、期望的合作方式等，越详细越容易获得精准匹配" value={description} /><small>{description.length}/2000</small></div><div className="publish-two"><label>我们能提供<textarea placeholder="请描述您的团队/公司能提供的资源、能力或优势（可选）" /></label><label>期望的合作方<textarea placeholder="请描述您期望的合作方类型、规模、区域、能力要求等（可选）" /></label></div></section>
    <section><h2>3. 其他信息</h2><div className="publish-three"><label>合作预算（万元）<input inputMode="numeric" onChange={(event) => setBudget(event.target.value)} placeholder="请选择预算范围" value={budget} /></label><label>合作阶段<select><option>请选择阶段</option><option>产品研发期</option></select></label><label>期望开始时间<input type="date" /></label></div><label>合作地点</label><div className="publish-location"><label><input defaultChecked name="location" type="radio" />不限</label><label><input name="location" type="radio" />线上合作</label><label><input name="location" type="radio" />线下合作</label><input onChange={(event) => setCity(event.target.value)} placeholder="特定地区" value={city} /></div><label htmlFor="opportunity-tags">标签（最多5个）</label><input id="opportunity-tags" onChange={(event) => setTags(event.target.value)} placeholder="输入标签，用逗号分隔" value={tags} /></section>
    {message && <p className="publish-message">{message}</p>}<footer><button disabled={busy} onClick={(event) => submit(event, false)} type="button">存为草稿</button><span /><button type="button"><Eye />预览</button><button disabled={busy} type="submit">{busy ? '提交中...' : '发布机会'}</button></footer>
  </form><aside className="publish-aside"><section className="publish-ai"><h2><Sparkles /> AI 智能建议</h2><p>完善以下信息可获得更精准的匹配推荐</p>{['清晰描述您的核心需求和合作目标', '说明您能提供的资源或优势', '设置合理的预算范围', '添加相关标签，提高曝光度'].map((text) => <span key={text}><Check />{text}</span>)}</section><section><h2><Eye /> 机会预览</h2><article className="publish-preview"><em>{selectedType}</em><h3>{title || '填写机会标题后预览'}</h3><strong>{type}</strong><p>{description || '填写需求详情后，这里会显示公开机会预览。'}</p><div>{(tags ? tags.split(/[，,]/).map((tag) => tag.trim()).filter(Boolean) : []).slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}</div></article></section></aside></div>
  <form className="publish-mobile" onSubmit={(event) => submit(event, true)}>
    <header><Link aria-label="返回" href="/opportunities"><ArrowLeft /></Link><h1>发布合作机会</h1><span /></header>
    <ol className="publish-mobile-steps"><li className="active"><b>1</b><span>需求描述</span></li><li><b>2</b><span>补充条件</span></li><li><b>3</b><span>可见范围</span></li><li><b>4</b><span>发布确认</span></li></ol>
    <main>
      <section><h2>需求类型 <b>·</b></h2><div className="publish-mobile-types">{types.map((item, index) => <button className={selectedType === item.label ? 'active' : ''} key={item.label} onClick={() => { setType(item.key); setSelectedType(item.label); }} type="button"><span>{index === 0 ? '◆' : index === 1 ? '▣' : index === 2 ? '♢' : index === 3 ? '♟' : index === 4 ? '♙' : index === 8 ? '▪' : '▰'}</span>{item.label}</button>)}</div><p className="publish-mobile-help">请选择最符合您需求的类型（单选）</p></section>
    <section><div className="publish-mobile-label"><h2>一句话描述 <b>·</b></h2><button type="button">如何写得更好 <ChevronRight /></button></div><div className="publish-mobile-title"><textarea maxLength={60} onChange={(event) => setTitle(event.target.value)} placeholder="寻找车规级4D毫米波雷达供应商" value={title} /><small>{title.length}/60</small></div><div className="publish-mobile-ai"><header><strong><Sparkles />AI 解析</strong><span>正确 <Check />　修改</span></header><p>基于您的描述，为您识别出以下关键信息</p><div><span>4D毫米波雷达</span><span>智能驾驶</span><span>供应商</span></div></div></section>
      <section><h2>补充条件 <small>（选填）</small></h2><MobileRow icon={<UsersRound />} label="希望联系的对象" value="填写后显示" /><MobileRow icon={<Flag />} label="项目阶段" value="填写后显示" /><MobileRow icon={<MapPin />} label="地区" value={city || '未设置'} /><MobileRow icon={<CalendarDays />} label="有效期" value="未设置" /></section>
      <section><h2>可见范围 <small>（选填）</small></h2><MobileRow icon={<Eye />} label="谁可以看到" value="所有用户可见" /></section>
      <section><h2>发布身份</h2><MobileRow icon={<UserRound />} label="选择身份" value="企业用户（代表企业发布）" /></section>
    </main>
    {message && <p className="publish-mobile-message">{message}</p>}
    <footer><div><UsersRound /><span>发布后生成匹配结果</span></div><button data-requires-auth disabled={busy} type="submit">{busy ? '发布中...' : '发布并开始匹配'}</button></footer>
  </form></div>;
}

function MobileRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <button className="publish-mobile-row" type="button"><span>{icon}{label}</span><b>{value}</b><ChevronRight /></button>;
}
