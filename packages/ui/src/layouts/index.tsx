'use client';

import type { FormEvent, ReactNode } from 'react';
import {
  Bell,
  BriefcaseBusiness,
  CircleHelp,
  Clock3,
  Compass,
  ContactRound,
  HeartHandshake,
  Home,
  Mail,
  MessageCircleMore,
  Network,
  Plus,
  Search,
  Settings,
  Star,
  UserRound,
} from 'lucide-react';
import { useAuthState } from '@bopaihui/ui/auth';
import { useEffect, useState } from 'react';

const primaryItems = [
  { label: '首页', icon: Home, href: '/home' },
  { label: '发现', icon: Compass, href: '/discover' },
  { label: '广场', icon: MessageCircleMore, href: '/dynamics' },
  { label: '合作', icon: BriefcaseBusiness, href: '/opportunities' },
  { label: '人脉', icon: ContactRound, href: '/discover?type=PEOPLE' },
  { label: '项目', icon: BriefcaseBusiness, href: '/discover?type=PROJECTS' },
  { label: '进展', icon: Network, href: '/crm' },
  { label: '消息', icon: MessageCircleMore, href: '/messages' },
  { label: '收藏', icon: Star, href: '/collections' },
  { label: '最近', icon: Clock3, href: '/collections?tab=recent' },
] as const;

const quickItems = [
  { label: '找人', icon: ContactRound, href: '/discover?type=PEOPLE' },
  { label: '找合作', icon: HeartHandshake, href: '/opportunities' },
  { label: '找项目', icon: BriefcaseBusiness, href: '/discover?type=PROJECTS' },
] as const;

const mobileItems = [
  { label: '首页', icon: Home },
  { label: '发现', icon: Compass },
  { label: '发布', icon: Plus, primary: true },
  { label: '消息', icon: MessageCircleMore },
  { label: '我的', icon: UserRound },
] as const;

function Brand() {
  return (
    <div className="brand" aria-label="博派会">
      <span className="brand__mark" aria-hidden="true">
        <img src="/logo.png" alt="" />
      </span>
      <span>
        <strong>博派会</strong>
        <small>专注汽车行业交流协作</small>
      </span>
    </div>
  );
}

function DesktopSidebar({ activeItem }: { activeItem: string }) {
  const { authenticated } = useAuthState();
  const unread = useUnreadMessageCount(authenticated);

  return (
    <aside className="desktop-sidebar">
      <Brand />
      <nav aria-label="主导航" className="desktop-nav">
        {primaryItems.map(({ label, icon: Icon, ...item }) => (
          <a
            data-requires-auth={
              ['消息', '进展', '收藏', '最近'].includes(label)
                ? true
                : undefined
            }
            className={label === activeItem ? 'is-active' : ''}
            href={'href' in item ? item.href : '#'}
            key={label}
          >
            <Icon size={20} strokeWidth={1.8} />
            <span>{label}</span>
            {label === '消息' && unread > 0 && <em>{unread}</em>}
          </a>
        ))}
      </nav>
      <div className="quick-links">
        <span>快捷入口</span>
        {quickItems.map(({ label, icon: Icon, ...item }) => (
          <a
            href={'href' in item ? item.href : '#'}
            key={label}
          >
            <Icon size={19} strokeWidth={1.8} />
            {label}
          </a>
        ))}
      </div>
      <div className="sidebar-utilities">
        <a href="#">
          <CircleHelp size={18} />
          使用帮助
        </a>
        <a data-requires-auth href="/settings/privacy">
          <Settings size={18} />
          设置
        </a>
      </div>
    </aside>
  );
}

function DesktopHeader({
  title,
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  const { authenticated, user } = useAuthState();
  const [query, setQuery] = useState('');
  const displayName = user?.name?.trim() || maskPhone(user?.phone) || '我的主页';

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    window.location.assign(value ? `/discover?q=${encodeURIComponent(value)}` : '/discover');
  }

  return (
    <header className="desktop-header">
      {title && (
        <div className="desktop-page-title">
          <h1>{title}</h1>
          {subtitle && <small>{subtitle}</small>}
        </div>
      )}
      <form className="global-search" onSubmit={submitSearch}>
        <Search size={18} aria-hidden="true" />
        <input aria-label="全局搜索" onChange={(event) => setQuery(event.target.value)} placeholder="搜索人脉、公司、需求、项目、文章等..." value={query} />
      </form>
      <div className="desktop-actions">
        {authenticated ? (
          <>
            <a data-requires-auth aria-label="通知" className="icon-button" href="/messages">
              <Bell size={21} />
            </a>
            <a data-requires-auth aria-label="消息" className="icon-button" href="/messages">
              <Mail size={21} />
            </a>
            <span className="header-divider" />
            <a data-requires-auth className="avatar-placeholder" aria-label="用户头像" href="/me">
              {displayName.slice(0, 1)}
            </a>
            <a data-requires-auth className="account-name" href="/me">
              <strong>{displayName}</strong>
              <small>高级会员</small>
            </a>
          </>
        ) : (
          <a className="auth-entry" href="/login">注册 / 登录</a>
        )}
      </div>
    </header>
  );
}

function maskPhone(phone?: string) {
  return phone?.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
}

function MobileHeader({ title }: { title: string }) {
  const { authenticated } = useAuthState();
  const unread = useUnreadMessageCount(authenticated);

  return (
    <header className="mobile-header">
      <strong>{title}</strong>
      <div>
        <button aria-label="搜索" onClick={() => window.location.assign('/discover')} type="button">
          <Search size={24} strokeWidth={1.9} />
        </button>
        <button
          data-requires-auth
          aria-label="通知"
          className="mobile-notification"
        >
          <Bell size={24} strokeWidth={1.9} />
          {unread > 0 && <em>{unread}</em>}
        </button>
      </div>
    </header>
  );
}

function MobileNavigation({ activeItem }: { activeItem: string }) {
  const { authenticated } = useAuthState();
  const unread = useUnreadMessageCount(authenticated);

  return (
    <nav aria-label="移动端导航" className="mobile-navigation">
      {mobileItems.map(({ label, icon: Icon, ...item }) => (
        <a
          data-requires-auth={
            ['发布', '消息', '我的'].includes(label) ? true : undefined
          }
          className={`${label === activeItem ? 'is-active' : ''} ${'primary' in item ? 'is-primary' : ''}`}
          href={
            label === '首页'
              ? '/home'
              : label === '发现'
                ? '/discover'
                : label === '发布'
                  ? '/opportunities/new'
                  : label === '消息'
                    ? '/messages'
                    : '/me'
          }
          key={label}
        >
          <span>
            <Icon
              size={'primary' in item ? 28 : 23}
              strokeWidth={label === activeItem ? 2.5 : 1.8}
            />
            {label === '消息' && unread > 0 && <em>{unread}</em>}
          </span>
          {'primary' in item ? <span className="sr-only">{label}</span> : label}
        </a>
      ))}
    </nav>
  );
}

function DesktopFooter() {
  return (
    <footer className="desktop-site-footer">
      <a className="desktop-site-footer__brand" href="/home" aria-label="博派会首页">
        <img src="/logo-footer-gray.png" alt="" />
        <span><strong>博派会</strong><small>连接汽车产业，发现可信合作</small></span>
      </a>
      <div className="desktop-site-footer__content">
        <nav aria-label="页脚链接"><a href="/home">关于博派会</a><a href="/home">帮助中心</a><a href="/home">联系我们</a></nav>
        <small>© 2026 博派会 · 新能源汽车行业社交与协作平台</small>
      </div>
    </footer>
  );
}

export function useUnreadMessageCount(authenticated: boolean) {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!authenticated) {
      setUnread(0);
      return;
    }
    let active = true;
    fetch('/api/messages/summary', { credentials: 'include' })
      .then((response) => response.ok ? response.json() as Promise<{ totalUnread?: number }> : null)
      .then((data) => { if (active) setUnread(Math.max(0, data?.totalUnread ?? 0)); })
      .catch(() => { if (active) setUnread(0); });
    return () => { active = false; };
  }, [authenticated]);
  return unread;
}

export function AppShell({
  children,
  activeItem = '首页',
  title,
  subtitle,
  hideMobileHeader = false,
  hideMobileNavigation = false,
  contentClassName = '',
}: {
  children: ReactNode;
  activeItem?: string;
  title?: string;
  subtitle?: string;
  hideMobileHeader?: boolean;
  hideMobileNavigation?: boolean;
  contentClassName?: string;
}) {
  return (
    <div className="app-shell">
      <DesktopSidebar activeItem={activeItem} />
      <div className="app-frame">
        <DesktopHeader subtitle={subtitle} title={title} />
        {!hideMobileHeader && <MobileHeader title={title ?? activeItem} />}
        <main className={`app-content ${contentClassName}`}>{children}</main>
        <DesktopFooter />
      </div>
      {!hideMobileNavigation && <MobileNavigation activeItem={activeItem} />}
    </div>
  );
}
