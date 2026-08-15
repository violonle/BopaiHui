'use client';

import { Bookmark, Star } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

const apiUrl = '/api';
type SavedItemType = 'PERSON' | 'COMPANY' | 'OPPORTUNITY';

type SavedToggleProps = {
  targetType: SavedItemType;
  targetId: string;
  className?: string;
  label?: string;
  icon?: 'star' | 'bookmark';
  children?: ReactNode;
  compact?: boolean;
};

type SavedItem = { targetType: SavedItemType; targetId: string };

export function SavedToggle({ targetType, targetId, className, label, icon = 'star', children, compact = false }: SavedToggleProps) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${apiUrl}/saved-items`, { credentials: 'include' })
      .then((response) => response.ok ? response.json() as Promise<{ items: SavedItem[] }> : null)
      .then((data) => {
        if (active && data) setSaved(data.items.some((item) => item.targetType === targetType && item.targetId === targetId));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [targetId, targetType]);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const response = saved
        ? await fetch(`${apiUrl}/saved-items/${targetType}/${targetId}`, { method: 'DELETE', credentials: 'include' })
        : await fetch(`${apiUrl}/saved-items`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ targetType, targetId }) });
      if (response.ok) setSaved(!saved);
    } finally {
      setBusy(false);
    }
  }

  const Icon = icon === 'bookmark' ? Bookmark : Star;
  return (
    <button aria-label={label ?? (saved ? '取消收藏' : '收藏')} className={className} data-requires-auth disabled={busy} onClick={toggle} type="button">
      {children ?? <><Icon className={saved ? 'is-saved' : undefined} fill={saved ? 'currentColor' : 'none'} />{!compact && <span>{saved ? '已收藏' : label ?? '收藏'}</span>}</>}
    </button>
  );
}
