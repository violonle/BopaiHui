'use client';

import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { X } from 'lucide-react';
import { AuthStateContext, type AuthState, type AuthUser } from '@bopaihui/ui/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

const apiUrl = '/api';
type AuthPromptContextValue = { authenticated: boolean; promptLogin: () => void };
const AuthPromptContext = createContext<AuthPromptContextValue>({ authenticated: false, promptLogin: () => undefined });
const checkingAuthState: AuthState = { status: 'checking', authenticated: false, user: null };
const anonymousAuthState: AuthState = { status: 'anonymous', authenticated: false, user: null };

type SessionResponse = { id: string; phone?: string; roles?: string[] };
type ProfileResponse = { name?: string | null; avatarUrl?: string | null };

export function useAuthPrompt() { return useContext(AuthPromptContext); }

export function AuthPromptProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [auth, setAuth] = useState<AuthState>(checkingAuthState);
  const [open, setOpen] = useState(false);
  const authRef = useRef<AuthState>(checkingAuthState);
  const refreshPromiseRef = useRef<Promise<AuthUser | null> | null>(null);
  const refreshRequestIdRef = useRef(0);

  const applyAuth = useCallback((next: AuthState) => {
    authRef.current = next;
    setAuth(next);
  }, []);

  const refreshSession = useCallback((force = false) => {
    if (!force && refreshPromiseRef.current) return refreshPromiseRef.current;

    const requestId = refreshRequestIdRef.current + 1;
    refreshRequestIdRef.current = requestId;
    const applyCurrentAuth = (next: AuthState) => {
      if (refreshRequestIdRef.current === requestId) applyAuth(next);
    };
    applyAuth(checkingAuthState);
    const request = (async () => {
      try {
        const response = await fetch(`${apiUrl}/auth/me`, { credentials: 'include' });
        if (!response.ok) {
          applyCurrentAuth(anonymousAuthState);
          return null;
        }

        const session = await response.json() as SessionResponse;
        let profile: ProfileResponse | null = null;
        try {
          const profileResponse = await fetch(`${apiUrl}/profile/me`, { credentials: 'include' });
          if (profileResponse.ok) profile = await profileResponse.json() as ProfileResponse;
        } catch {
          profile = null;
        }

        const user: AuthUser = {
          ...session,
          name: profile?.name,
          avatarUrl: profile?.avatarUrl,
        };
        applyCurrentAuth({ status: 'authenticated', authenticated: true, user });
        return user;
      } catch {
        applyCurrentAuth(anonymousAuthState);
        return null;
      }
    })();

    refreshPromiseRef.current = request;
    void request.finally(() => {
      if (refreshPromiseRef.current === request) refreshPromiseRef.current = null;
    });
    return request;
  }, [applyAuth]);

  useEffect(() => {
    void refreshSession();
  }, [pathname, refreshSession]);

  useEffect(() => {
    const handleAuthChanged = () => { void refreshSession(true); };
    window.addEventListener('bopaihui:auth-changed', handleAuthChanged);
    return () => window.removeEventListener('bopaihui:auth-changed', handleAuthChanged);
  }, [refreshSession]);

  useEffect(() => {
    function handleProtectedClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-requires-auth]') : null;
      if (!target || authRef.current.authenticated) return;

      event.preventDefault();
      event.stopPropagation();

      if (authRef.current.status === 'checking') {
        void refreshSession().then((user) => {
          if (!user || !target.isConnected) {
            setOpen(true);
            return;
          }
          const href = target instanceof HTMLAnchorElement ? target.getAttribute('href') : null;
          if (href?.startsWith('/')) {
            router.push(href);
            return;
          }
          target.click();
        });
        return;
      }

      setOpen(true);
    }
    document.addEventListener('click', handleProtectedClick, true);
    return () => document.removeEventListener('click', handleProtectedClick, true);
  }, [refreshSession, router]);
  const value = useMemo(() => ({ authenticated: auth.authenticated, promptLogin: () => setOpen(true) }), [auth.authenticated]);
  const returnTo = `${pathname}${typeof window !== 'undefined' ? window.location.search : ''}`;
  return <AuthStateContext.Provider value={auth}><AuthPromptContext.Provider value={value}>
    {children}
    {open && !pathname.startsWith('/login') && <div className="auth-prompt-backdrop" role="presentation" onClick={() => setOpen(false)}><section className="auth-prompt" role="dialog" aria-modal="true" aria-labelledby="auth-prompt-title" onClick={(event) => event.stopPropagation()}>
      <header className="auth-prompt-header"><div className="auth-prompt-brand"><span className="auth-prompt-mark"><Image src="/logo.png" alt="" width={36} height={36} /></span><span><strong>博派会</strong><small>智能人脉关系平台</small></span></div><button className="auth-prompt-close" aria-label="关闭" onClick={() => setOpen(false)}><X size={18} /></button></header>
      <h2 id="auth-prompt-title">登录后继续探索</h2><p>浏览公开内容无需登录，发起连接、收藏、沟通等操作需要先登录或注册博派会。</p>
      <div className="auth-prompt-actions"><button className="auth-prompt-primary" onClick={() => { setOpen(false); router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`); }}>登录或注册</button><button className="auth-prompt-secondary" onClick={() => setOpen(false)}>暂不登录</button></div>
    </section></div>}
  </AuthPromptContext.Provider></AuthStateContext.Provider>;
}
