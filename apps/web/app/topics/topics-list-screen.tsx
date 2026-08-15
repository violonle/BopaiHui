'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const apiUrl = '/api';
type TopicSummary = { slug: string; title: string; type: string; description: string; tags: string[]; replyCount: number; actionUrl: string };

export function TopicsListScreen() {
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  useEffect(() => {
    fetch(`${apiUrl}/topics`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => setTopics(data.items ?? []))
      .catch(() => setTopics([]));
  }, []);

  return <div className="topics-index"><header><div><h1>行业话题</h1><p>围绕新能源汽车产业，交流观点、发现合作机会</p></div></header><main>{topics.map((topic) => <Link className="topics-index-card" href={topic.actionUrl} key={topic.slug}><div><header><h2>{topic.title}</h2><em>{topic.type}</em></header><p>{topic.description}</p><div>{topic.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></div><small>{topic.replyCount} 条回复　→</small></Link>)}{!topics.length && <div className="feed-empty">正在加载行业话题...</div>}</main></div>;
}
