'use client';

import { Bell, BriefcaseBusiness, ChevronRight, Compass, Home, MessageCircle, Plus, Search, Settings, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { ConversationPane, type Conversation } from './conversation-pane';

const apiUrl = '/api';
const categoryIcons = { ALL: Bell, INTERACTIONS: MessageCircle, CONTACTS: UserRound, OPPORTUNITIES: BriefcaseBusiness, SYSTEM: Bell } as const;

export function MessagesScreen() {
  const [category, setCategory] = useState('ALL');
  const [categories, setCategories] = useState<Array<{ key: string; label: string; unread: number }>>([]);
  const [items, setItems] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState('');
  const [realtime, setRealtime] = useState<'connecting' | 'connected' | 'offline'>('connecting');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [forbidden, setForbidden] = useState(false);

  function reload(selectedCategory = category) {
    fetch(`${apiUrl}/messages/center?category=${selectedCategory}`, { credentials: 'include' })
      .then((response) => { if (response.status === 401 || response.status === 403) { setForbidden(true); throw new Error(); } if (!response.ok) throw new Error(); return response.json(); })
      .then((data) => { setCategories(data.categories); setItems(data.items); setActiveId((current) => current || data.items[0]?.id || ''); })
      .catch(() => { setItems([]); setForbidden(true); });
  }
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const socket: Socket = io('/messages', { addTrailingSlash: false, path: `${apiUrl}/socket.io`, withCredentials: true, reconnection: true });
    socket.on('connect', () => setRealtime('connected'));
    socket.on('disconnect', () => setRealtime('offline'));
    socket.on('message:new', () => reload());
    return () => { socket.disconnect(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function choose(next: string) { setCategory(next); reload(next); }
  async function markAllRead() { await fetch(`${apiUrl}/messages/center/read-all`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(category === 'ALL' ? {} : { category }) }); reload(); }
  const selected = items.find(({ id }) => id === activeId) ?? items[0];

  if (forbidden) return <div className="messages-page"><div className="mobile-private-state messages-access-state"><h1>登录后查看消息</h1><p>连接后即可安全地沟通合作细节。</p><button data-requires-auth>登录 / 注册</button></div><nav className="messages-mobile-nav"><Link href="/home"><Home /><span>首页</span></Link><Link href="/discover"><Compass /><span>发现</span></Link><Link aria-label="发布" className="primary" data-requires-auth href="/opportunities/new"><Plus /><span className="sr-only">发布</span></Link><Link className="active" data-requires-auth href="/messages"><MessageCircle /><span>消息</span></Link><Link data-requires-auth href="/me"><UserRound /><span>我的</span></Link></nav></div>;
  return <div className="messages-page">
    <header className="messages-mobile-header"><h1>消息</h1><button aria-label="消息设置" onClick={() => setSettingsOpen(true)}><Settings /></button></header>
    <section className="messages-mobile-categories">{categories.map((item) => { const Icon = categoryIcons[item.key as keyof typeof categoryIcons] ?? Bell; return <button className={category === item.key ? 'active' : ''} key={item.key} onClick={() => choose(item.key)}><span><Icon />{item.unread > 0 && <em>{item.unread}</em>}</span><strong>{item.label}</strong></button>; })}</section>
    <header className="messages-pc-header"><h1>消息中心</h1><label><Search /><input placeholder="搜索联系人、公司、消息内容..." /></label><span className={`realtime-state ${realtime}`}>{realtime === 'connected' ? '实时连接' : realtime === 'offline' ? '连接中断，正在重连' : '正在连接'}</span></header>
    <nav className="messages-pc-tabs">{categories.map((item) => <button className={category === item.key ? 'active' : ''} key={item.key} onClick={() => choose(item.key)}>{item.label}{item.unread > 0 && <em>{item.unread}</em>}</button>)}</nav>
    <section className="important-messages"><header><h2>重要消息</h2><button data-requires-auth onClick={markAllRead}>全部已读</button></header>{items.slice(0, 4).map((item) => <MobileMessage item={item} key={item.id} />)}{items.length === 0 && <p>暂无重要消息</p>}<h2 className="earlier-title">更早</h2></section>
    <div className="messages-pc-columns"><section className="conversation-list"><button className="conversation-sort">按时间排序⌄</button>{items.map((item) => <button className={activeId === item.id ? 'active' : ''} key={item.id} onClick={() => setActiveId(item.id)}><span className="message-avatar">{other(item)?.name.slice(0, 1) ?? '消'}</span><span><strong>{other(item)?.name ?? '系统通知'}<em>{other(item)?.jobTitle}</em></strong><small>{item.lastMessage?.content ?? '开始新的会话'}</small></span><time>{item.lastMessage?.createdAt ? new Date(item.lastMessage.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '—'}</time>{item.unreadCount > 0 && <b>{item.unreadCount}</b>}</button>)}</section>{selected ? <ConversationPane conversation={selected} /> : <div className="conversation-empty">暂无会话</div>}</div>
    {settingsOpen && <MessageSettings onClose={() => setSettingsOpen(false)} />}
    <nav className="messages-mobile-nav"><Link href="/home"><Home /><span>首页</span></Link><Link href="/discover"><Compass /><span>发现</span></Link><Link aria-label="发布" className="primary" data-requires-auth href="/opportunities/new"><Plus /><span className="sr-only">发布</span></Link><Link className="active" data-requires-auth href="/messages"><MessageCircle /><span>消息</span></Link><Link data-requires-auth href="/me"><UserRound /><span>我的</span></Link></nav>
  </div>;
}

function MessageSettings({ onClose }: { onClose: () => void }) {
  const [values, setValues] = useState({ interactions: true, contacts: true, opportunities: true, system: true });
  async function save() { await fetch(`${apiUrl}/messages/preferences`, { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(values) }); onClose(); }
  return <aside className="message-settings"><header><h2>消息设置</h2><button onClick={onClose}>×</button></header>{([['互动消息', 'interactions'], ['联系人消息', 'contacts'], ['合作机会', 'opportunities'], ['系统通知', 'system']] as const).map(([label, key]) => <label key={key}><span>{label}</span><input checked={values[key]} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.checked }))} type="checkbox" /></label>)}<button onClick={save}>保存设置</button></aside>;
}

function MobileMessage({ item }: { item: Conversation }) { const person = other(item); return <Link className="mobile-message" href={`/messages/${item.id}`}><i />{item.unreadCount > 0 && <b>{item.unreadCount}</b>}<span className="message-avatar">{person?.name.slice(0, 1) ?? '系'}</span><span><strong>{person?.name ?? '系统通知'}<em>{person?.jobTitle ?? '联系人'}</em></strong><small>{item.lastMessage?.content ?? '新的消息'}</small></span><time>{item.lastMessage?.createdAt ? new Date(item.lastMessage.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '—'}</time><ChevronRight /></Link>; }
function other(item: Conversation) { return item.participants?.find(({ id }) => id !== 'me') ?? item.participants?.at(-1); }
