'use client';

import { ArrowLeft, CheckCheck, MoreHorizontal, Paperclip, Plus, Send, Smile } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';

const apiUrl = '/api';
type Message = { id: string; senderId: string; content: string; createdAt: string; sender: { id: string; name: string } };
type ConversationData = { participants: Array<{ id: string; name: string; jobTitle?: string; companyName?: string }>; messages: Message[] };

export function MobileConversationScreen({ id }: { id: string }) {
  const router = useRouter();
  const [data, setData] = useState<ConversationData | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [content, setContent] = useState('');
  useEffect(() => { fetch(`${apiUrl}/messages/conversations/${id}`, { credentials: 'include' }).then((response) => { if (response.status === 401 || response.status === 403) { setForbidden(true); throw new Error(); } if (!response.ok) throw new Error(); return response.json(); }).then(setData).catch(() => setForbidden(true)); }, [id]);
  if (forbidden) return <div className="mobile-private-state"><h1>登录后查看会话</h1><p>建立连接后，才能查看和发送私信。</p><button data-requires-auth>登录 / 注册</button></div>;
  if (!data) return <div className="mobile-private-loading">正在打开会话…</div>;
  const other = data.participants.find(({ id: participantId }) => participantId !== 'me') ?? data.participants.at(-1);
  async function send(event: FormEvent) { event.preventDefault(); if (!content.trim()) return; const response = await fetch(`${apiUrl}/messages/conversations/${id}`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content }) }); if (!response.ok) return; const message = await response.json(); setData((current) => current ? { ...current, messages: current.messages.concat({ ...message, sender: { id: 'me', name: '我' } }) } : current); setContent(''); }
  return <div className="mobile-conversation-page"><header><button aria-label="返回" onClick={() => router.back()}><ArrowLeft /></button><div><span className="mobile-conversation-avatar">{other?.name.slice(0, 1) ?? '系'}</span><section><h1>{other?.name ?? '会话'} <em>已连接</em></h1><p>{[other?.companyName, other?.jobTitle].filter(Boolean).join('　|　') || '资料未完善'}</p></section><i /></div><button aria-label="更多"><MoreHorizontal /></button></header><main>{data.messages.map((message) => <article className={message.senderId === 'me' ? 'mine' : ''} key={message.id}><span className="mobile-conversation-avatar">{message.sender?.name?.slice(0, 1) ?? '系'}</span><div><p>{message.content}</p><small>{new Date(message.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}{message.senderId === 'me' && <CheckCheck />}</small></div></article>)}{data.messages.length === 0 && <div className="conversation-empty-mobile">还没有消息，发一句问候开始交流吧</div>}</main><form className="mobile-message-composer" onSubmit={send}><button type="button" aria-label="添加"><Plus /></button><label><input aria-label="输入消息" onChange={(event) => setContent(event.target.value)} placeholder="输入消息..." value={content} /></label><button type="button" aria-label="表情"><Smile /></button><button type="button" aria-label="附件"><Paperclip /></button><button className="send" disabled={!content.trim()} type="submit"><Send />发送</button></form></div>;
}
