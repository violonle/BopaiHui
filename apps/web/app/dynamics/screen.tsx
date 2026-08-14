'use client';

import { BriefcaseBusiness, Building2, HeartHandshake, MessageSquareText } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const apiUrl = '/api';
type ViewType = 'ALL' | 'PERSONAL' | 'TOPIC' | 'COMPANY' | 'OPPORTUNITY';
type FeedItem = { id: string; type: string; title: string; subtitle: string; label: string; content: string; createdAt: string; actionUrl: string };
type TopicSummary = { slug: string; title: string; replyCount: number; actionUrl: string };
type ActivePerson = { id: string; name: string; activityCount: number };

export function DynamicsScreen() {
  const [type, setType] = useState<ViewType>('ALL');
  const [items, setItems] = useState<FeedItem[]>([]);
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [activePeople, setActivePeople] = useState<ActivePerson[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [publishType, setPublishType] = useState<'PERSONAL' | 'TOPIC' | 'OPPORTUNITY'>('PERSONAL');
  const [content, setContent] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicDescription, setTopicDescription] = useState('');
  const [topicTags, setTopicTags] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch(`${apiUrl}/dynamics${type === 'ALL' ? '' : `?type=${type}`}`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => { setItems(data.items ?? []); setActivePeople(data.activePeople ?? []); })
      .catch(() => setItems([]));
  }, [type]);
  useEffect(() => {
    fetch(`${apiUrl}/topics`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => setTopics(data.items ?? []))
      .catch(() => setTopics([]));
  }, []);

  async function publish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (publishing) return;
    setPublishing(true);
    setMessage('');
    if (publishType === 'OPPORTUNITY') {
      setPublishing(false);
      return;
    }
    const response = publishType === 'TOPIC'
      ? await fetch(`${apiUrl}/topics`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: topicTitle.trim(), description: topicDescription.trim(), tags: topicTags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean) }) })
      : await fetch(`${apiUrl}/dynamics`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: content.trim(), type: 'TEXT' }) });
    if (response.ok) {
      const item = await response.json() as FeedItem;
      if (publishType === 'TOPIC') {
        const topic = item as FeedItem & { slug: string; title: string; replyCount?: number; actionUrl?: string };
        setTopics((current) => [{ slug: topic.slug, title: topic.title, replyCount: 0, actionUrl: `/topics/${topic.slug}` }, ...current]);
        setType('TOPIC');
      } else setItems((current) => [item, ...current]);
      setContent(''); setTopicTitle(''); setTopicDescription(''); setTopicTags(''); setComposerOpen(false);
    } else setMessage(response.status === 401 ? '登录后才能发布内容' : response.status === 403 ? '当前账号暂无该发布权限' : '发布失败，请检查内容后重试');
    setPublishing(false);
  }

  const filters: Array<[ViewType, string]> = [['ALL', '全部动态'], ['PERSONAL', '个人动态'], ['TOPIC', '行业话题'], ['COMPANY', '公司动态'], ['OPPORTUNITY', '合作发布']];
  return <div className="dynamics-page"><header><div><h1>话题 &amp; 动态</h1><p>围绕行业话题与产业人脉，交流观点，发现合作机会</p></div><button className="dynamics-publish-trigger" data-requires-auth onClick={() => setComposerOpen((open) => !open)} type="button">发布动态</button></header>
    {composerOpen && <form className="dynamics-composer" onSubmit={publish}>
      <div className="dynamics-publish-types">{[['PERSONAL', '个人动态'], ['TOPIC', '行业话题'], ['OPPORTUNITY', '合作发布']].map(([key, label]) => <button className={publishType === key ? 'active' : ''} key={key} onClick={() => setPublishType(key as typeof publishType)} type="button">{label}</button>)}</div>
      <div hidden={publishType !== 'TOPIC'}>
        <input aria-label="话题标题" maxLength={80} onChange={(event) => setTopicTitle(event.target.value)} placeholder="话题标题" value={topicTitle} />
        <textarea aria-label="话题描述" maxLength={500} onChange={(event) => setTopicDescription(event.target.value)} placeholder="描述这个行业话题，希望和大家讨论什么？" value={topicDescription} />
        <input aria-label="话题标签" onChange={(event) => setTopicTags(event.target.value)} placeholder="标签，用逗号分隔" value={topicTags} />
      </div>
      <textarea aria-label="动态内容" hidden={publishType === 'TOPIC'} maxLength={500} onChange={(event) => setContent(event.target.value)} placeholder={publishType === 'OPPORTUNITY' ? '合作发布请前往合作机会页面创建...' : '分享你的行业观察、合作进展或专业想法...'} value={content} />
      {publishType === 'OPPORTUNITY' ? <Link className="dynamics-opportunity-link" href="/opportunities/new">前往发布合作机会</Link> : <div><small>{publishType === 'TOPIC' ? topicDescription.length : content.length}/500</small><button disabled={publishing || (publishType === 'TOPIC' ? !topicTitle.trim() || !topicDescription.trim() : !content.trim())} type="submit">{publishing ? '发布中...' : '发布'}</button></div>}
      {message && <p>{message}</p>}
    </form>}
    <nav>{filters.map(([key, label]) => <button className={type === key ? 'active' : ''} key={key} onClick={() => setType(key)}>{label}</button>)}</nav>
    <div className="dynamics-columns"><main>{items.map((item) => <Link className="feed-card" href={item.actionUrl} key={item.id}><span className="home-avatar">{item.title.slice(0, 1)}</span><div><header><strong>{item.title}</strong><em>{item.label}</em><time>{new Date(item.createdAt).toLocaleString('zh-CN')}</time></header><p>{item.subtitle}</p><section>{item.type === 'TOPIC' ? <MessageSquareText /> : item.type === 'COMPANY' ? <Building2 /> : item.type === 'OPPORTUNITY' ? <HeartHandshake /> : <BriefcaseBusiness />}<span><b>{item.content}</b><small>点击查看对象详情并采取下一步行动</small></span></section></div></Link>)}{!items.length && <div className="feed-empty">暂无内容，去发布一条行业动态吧</div>}</main><aside><section><h2>热门话题</h2>{topics.map((topic) => <Link href={topic.actionUrl} key={topic.slug}>🔥 # {topic.title}<span>{topic.replyCount} 条回复</span></Link>)}{!topics.length && <p>暂无可展示内容</p>}</section><section><h2>人脉活跃榜</h2>{activePeople.map((person, index) => <p key={person.id}><b>{index + 1}</b><span className="home-avatar">{person.name[0]}</span>{person.name}<small>互动数 {person.activityCount}</small></p>)}{!activePeople.length && <p>暂无动态活跃数据</p>}</section></aside></div>
  </div>;
}
