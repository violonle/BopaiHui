'use client';

import { ImageIcon, Link as LinkIcon, Paperclip, Phone, Send, Smile, Video } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { track } from '../../lib/analytics/client';

const apiUrl = '/api';
export type Conversation = { id: string; type: string; participants: Array<{ id: string; name: string; jobTitle?: string; companyName?: string }>; lastMessage?: { content: string; senderId: string; createdAt: string } | null; unreadCount: number };
type Message = { id: string; senderId: string; content: string; createdAt: string; sender: { id: string; name: string } };

export function ConversationPane({ conversation }: { conversation: Conversation }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState('');
  const other = conversation.participants.find(({ id }) => id !== 'me') ?? conversation.participants.at(-1);
  useEffect(() => { fetch(`${apiUrl}/messages/conversations/${conversation.id}`, { credentials: 'include' }).then((response) => response.json()).then((data) => setMessages(data.messages ?? [])); }, [conversation.id]);
  async function send(event: FormEvent) { event.preventDefault(); if (!content.trim()) return; const response = await fetch(`${apiUrl}/messages/conversations/${conversation.id}`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content }) }); if (response.ok) { const message = await response.json(); setMessages((current) => current.concat({ ...message, sender: { id: 'me', name: '我' } })); setContent(''); void track({ name: 'MESSAGE_SENT', page: 'P08', objectType: 'CONVERSATION', objectId: conversation.id, result: 'SUCCESS' }); } }
  return <section className="conversation-pane"><header><span className="message-avatar">{other?.name.slice(0, 1)}</span><div><strong>{other?.name ?? '会话'}<em>已连接</em></strong><small>{[other?.companyName, other?.jobTitle].filter(Boolean).join(' · ') || '资料未完善'}</small></div><button aria-label="拨打电话"><Phone /></button><button aria-label="发起视频"><Video /></button><button aria-label="更多">•••</button></header><div className="message-thread">{messages.map((message) => <article className={message.senderId === 'me' ? 'mine' : ''} key={message.id}><span className="message-avatar">{message.sender.name.slice(0, 1)}</span><p>{message.content}</p><small>{new Date(message.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</small></article>)}{!messages.length && <p className="conversation-empty">暂无消息，发送第一条消息开始交流</p>}</div><form onSubmit={send}><input aria-label="输入消息" onChange={(event) => setContent(event.target.value)} placeholder="输入消息..." value={content} /><div><button type="button" aria-label="表情"><Smile /></button><button type="button" aria-label="附件"><Paperclip /></button><button type="button" aria-label="图片"><ImageIcon /></button><button type="button" aria-label="链接"><LinkIcon /></button><button disabled={!content.trim()} type="submit"><Send />发送</button></div></form></section>;
}
