'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuthPrompt } from '../../../components/auth/auth-prompt';

const apiUrl = '/api';

type Reply = {
  id: string;
  authorId: string;
  name: string;
  jobTitle: string;
  company?: string;
  content: string;
  createdAt: string;
};

type Topic = {
  title: string;
  type: string;
  description: string;
  tags: string[];
  replyCount: number;
  actions: Array<{ label: string; actionUrl: string }>;
  replies: Reply[];
};

export function TopicScreen({ id }: { id: string }) {
  const { promptLogin } = useAuthPrompt();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch(`${apiUrl}/topics/${id}`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setTopic)
      .catch(() => setTopic(null));
  }, [id]);

  async function submitReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!replyContent.trim() || submitting) return;
    setSubmitting(true);
    setMessage('');
    const response = await fetch(`${apiUrl}/topics/${id}/replies`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: replyContent.trim() }),
    });
    if (response.ok) {
      const reply = (await response.json()) as Reply;
      setTopic((current) => current ? { ...current, replyCount: current.replyCount + 1, replies: [...current.replies, reply] } : current);
      setReplyContent('');
    } else if (response.status === 401 || response.status === 403) {
      promptLogin();
    } else {
      setMessage('回复发布失败，请稍后重试');
    }
    setSubmitting(false);
  }

  if (!topic) return <div className="home-loading">正在加载话题...</div>;

  return (
    <div className="topic-page">
      <Link href="/dynamics">← 返回</Link>
      <div className="topic-columns">
        <main>
          <section>
            <header><h1>{topic.title}</h1><em>{topic.type}</em></header>
            <p>{topic.description}</p>
            <div>{topic.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            <footer>{topic.actions.map((action) => <Link href={action.actionUrl} key={action.label}>{action.label}</Link>)}</footer>
          </section>
          <h2>全部回复（{topic.replyCount}）</h2>
          <form className="topic-reply-form" onSubmit={submitReply}>
            <textarea aria-label="回复内容" maxLength={500} onChange={(event) => setReplyContent(event.target.value)} placeholder="分享你的行业观点..." value={replyContent} />
            <div><small>{replyContent.length}/500</small><button data-requires-auth disabled={!replyContent.trim() || submitting} type="submit">{submitting ? '发布中...' : '发布回复'}</button></div>
            {message && <p>{message}</p>}
          </form>
          {topic.replies.map((reply) => <article key={reply.id}><span className="home-avatar">{reply.name.slice(0, 1)}</span><div><strong>{reply.name}</strong><small>{reply.company ? `${reply.company} · ` : ''}{reply.jobTitle}</small><p>{reply.content}</p></div></article>)}
          {!topic.replies.length && <div className="feed-empty">还没有回复，来发表第一条行业观点吧</div>}
        </main>
        <aside>
          <section><h2>话题概览</h2><p>浏览量 <b>—</b></p><p>回复数 <b>{topic.replyCount}</b></p><p>关注人数 <b>—</b></p></section>
          <section><h2>下一步行动</h2>{topic.actions.map((action) => <Link href={action.actionUrl} key={action.label}>{action.label}</Link>)}</section>
        </aside>
      </div>
    </div>
  );
}
