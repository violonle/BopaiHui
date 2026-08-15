'use client';

const apiUrl = '/api';
export type RecentVisitType = 'PERSON' | 'COMPANY' | 'OPPORTUNITY';

export function recordRecentVisit(targetType: RecentVisitType, targetId: string) {
  return fetch(`${apiUrl}/recent-visits`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ targetType, targetId }),
  }).catch(() => undefined);
}
