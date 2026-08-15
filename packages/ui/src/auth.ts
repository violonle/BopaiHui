'use client';

import { createContext, useContext } from 'react';

export type AuthStatus = 'checking' | 'anonymous' | 'authenticated';

export type AuthUser = {
  id: string;
  phone?: string;
  roles?: string[];
  name?: string | null;
  avatarUrl?: string | null;
};

export type AuthState = {
  status: AuthStatus;
  authenticated: boolean;
  user: AuthUser | null;
};

export const anonymousAuthState: AuthState = {
  status: 'anonymous',
  authenticated: false,
  user: null,
};

export const AuthStateContext = createContext<AuthState>(anonymousAuthState);

export function useAuthState() {
  return useContext(AuthStateContext);
}
