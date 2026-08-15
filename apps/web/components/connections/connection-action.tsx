'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const apiUrl = '/api';

export function ConnectionAction({
  userId,
  compact = false,
}: {
  userId: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState('LOADING');
  const [direction, setDirection] = useState<string>();
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    fetch(`${apiUrl}/connections/${userId}/status`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data: { status: string; direction?: string }) => {
        setStatus(data.status);
        setDirection(data.direction);
      })
      .catch(() => setStatus('NONE'));
  }, [userId]);
  async function openConversation() {
    setOpening(true);
    const response = await fetch(`${apiUrl}/messages/conversations/direct`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    if (response.ok) router.push('/messages');
    else setOpening(false);
  }
  if (status === 'PENDING')
    return (
      <button className={compact ? 'connection-compact' : ''} disabled>
        {direction === 'RECEIVED' ? '待处理' : '已发送'}
      </button>
    );
  if (status === 'ACCEPTED' || status === 'EXCHANGED')
    return (
      <button
        className={compact ? 'connection-compact' : ''}
        disabled={opening}
        onClick={openConversation}
      >
        {opening ? '正在打开' : '发消息'}
      </button>
    );
  if (status === 'BLOCKED')
    return (
      <button className={compact ? 'connection-compact' : ''} disabled>
        不可连接
      </button>
    );
  return (
    <Link
      data-requires-auth
      className={compact ? 'connection-compact' : 'connection-primary'}
      href={`/connections/new/${userId}`}
    >
      发起连接
    </Link>
  );
}
