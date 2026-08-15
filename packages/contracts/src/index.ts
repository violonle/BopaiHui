export interface HealthResponse {
  service: 'bopaihui-api';
  status: 'ok';
  dependencies: { database: 'ok' };
  uptimeSeconds: number;
}

export interface AuthSessionResponse {
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
  user: {
    id: string;
    phone: string;
    email?: string | null;
    roles: Array<'USER' | 'ADMIN'>;
  };
  needsProfileSetup?: boolean;
  needsAccountSetup?: boolean;
}

export interface RequestCodeResponse {
  expiresAt: string;
  retryAfterSeconds: number;
}

export type IdentityType = 'INDIVIDUAL' | 'BUSINESS' | 'ACADEMIC';

export interface PreferenceItem {
  key: string;
  label?: string;
  isCustom?: boolean;
}

export interface OnboardingPreferences {
  supplies: PreferenceItem[];
  demands: PreferenceItem[];
  interests: PreferenceItem[];
  skipped?: boolean;
}

export interface InitialMatch {
  userId: string;
  name: string;
  avatarUrl?: string;
  jobTitle?: string;
  company?: string;
  city?: string;
  tags: string[];
  score: number;
  reasons: string[];
  commonConnectionsCount: number;
  category: 'COOPERATION' | 'INTRODUCTION' | 'PEER';
}
export * from './analytics/events.js';
