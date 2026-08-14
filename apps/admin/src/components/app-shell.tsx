import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import {
  Activity, Bell, Bot, BriefcaseBusiness, Building2, ChevronDown, ChevronLeft,
  ChevronRight, CircleGauge, ClipboardCheck, FileClock, FolderKanban, LayoutDashboard,
  Mail, Menu, MessageSquareText, Moon, Network, Search, Settings2, ShieldCheck,
  Smartphone, Sparkles, Sun, UserCog, Users, X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { AdminMe } from '../lib/types';
import { Button, Dialog, DialogContent, Input } from './ui';

interface NavItem { label: string; path: string; icon: ComponentType<{ size?: number; strokeWidth?: number }>; permission?: string; badge?: string }
interface NavGroup { label: string; items: NavItem[] }

const navGroups: NavGroup[] = [
  { label: '运营驾驶舱', items: [
    { label: '运营总览', path: '/', icon: LayoutDashboard, permission: 'DASHBOARD_READ' },
    { label: '增长与分析', path: '/analytics', icon: CircleGauge, permission: 'ANALYTICS_READ' },
    { label: '运营待办', path: '/workbench', icon: ClipboardCheck, permission: 'DASHBOARD_READ' },
  ] },
  { label: '用户与组织', items: [
    { label: '用户管理', path: '/users', icon: Users, permission: 'USER_READ' },
    { label: '公司管理', path: '/companies', icon: Building2, permission: 'COMPANY_READ' },
    { label: '认证审核', path: '/verifications', icon: ShieldCheck, permission: 'VERIFICATION_REVIEW' },
    { label: '邀请渠道', path: '/invitations', icon: Network, permission: 'INVITATION_MANAGE' },
  ] },
  { label: '内容与风控', items: [
    { label: '动态管理', path: '/content/dynamics', icon: MessageSquareText, permission: 'CONTENT_READ' },
    { label: '话题管理', path: '/content/topics', icon: Sparkles, permission: 'CONTENT_READ' },
    { label: '举报与审核', path: '/moderation', icon: FileClock, permission: 'MODERATION_REVIEW' },
  ] },
  { label: '合作运营', items: [
    { label: '合作机会', path: '/cooperation/opportunities', icon: BriefcaseBusiness, permission: 'OPPORTUNITY_READ' },
    { label: '合作进度', path: '/cooperation/progress', icon: Activity, permission: 'COOPERATION_READ' },
    { label: '项目管理', path: '/projects', icon: FolderKanban, permission: 'PROJECT_READ' },
  ] },
  { label: '平台能力', items: [
    { label: '大模型管理', path: '/platform/ai', icon: Bot, permission: 'INTEGRATION_READ' },
    { label: '短信服务', path: '/platform/sms', icon: Smartphone, permission: 'INTEGRATION_READ' },
    { label: '邮件服务', path: '/platform/email', icon: Mail, permission: 'INTEGRATION_READ' },
  ] },
  { label: '权限与安全', items: [
    { label: '管理员', path: '/security/administrators', icon: UserCog, permission: 'ADMIN_READ' },
    { label: '角色与权限', path: '/security/roles', icon: ShieldCheck, permission: 'ADMIN_READ' },
    { label: '审计日志', path: '/security/audit', icon: FileClock, permission: 'AUDIT_READ' },
    { label: '系统健康', path: '/security/system', icon: Settings2, permission: 'SYSTEM_READ' },
  ] },
];

function allowed(item: NavItem, me: AdminMe) {
  return me.superAdmin || !item.permission || me.permissions.includes(item.permission);
}

export function AppShell({ me }: { me: AdminMe }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('bopai-admin-theme') === 'dark');
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const queryClient = useQueryClient();
  const visibleGroups = useMemo(() => navGroups.map((group) => ({ ...group, items: group.items.filter((item) => allowed(item, me)) })).filter((group) => group.items.length), [me]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('bopai-admin-theme', dark ? 'dark' : 'light');
  }, [dark]);
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    queryClient.clear();
    window.location.href = '/';
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {mobileOpen && <button className="mobile-overlay" onClick={() => setMobileOpen(false)} aria-label="关闭导航" />}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><img src="/logo.png" alt="" /></div>
          <div className="brand-copy"><strong>博派会</strong><small>平台运营中心</small></div>
          <button className="sidebar-mobile-close" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>
        <div className="environment"><span className="pulse-dot" /><div><b>生产运营空间</b><small>Platform Operations</small></div></div>
        <nav className="nav-scroll">
          {visibleGroups.map((group) => (
            <section className="nav-group" key={group.label}>
              <h3>{group.label}</h3>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
                return <Link key={item.path} to={item.path} className={`nav-link ${active ? 'active' : ''}`} title={collapsed ? item.label : undefined}>
                  <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{item.badge && <em>{item.badge}</em>}
                </Link>;
              })}
            </section>
          ))}
        </nav>
        <button className="collapse-button" onClick={() => setCollapsed((value) => !value)}>{collapsed ? <ChevronRight size={17} /> : <><ChevronLeft size={17} /><span>收起导航</span></>}</button>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <button className="global-search" onClick={() => setSearchOpen(true)}><Search size={17} /><span>搜索用户、公司、合作或功能</span><kbd>⌘ K</kbd></button>
          <div className="topbar-actions">
            <button className="icon-button" onClick={() => setDark((value) => !value)} aria-label="切换主题">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-button notification-button" aria-label="通知"><Bell size={18} /><i /></button>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="profile-trigger">
                <span className="avatar">{me.name.slice(0, 1)}</span>
                <span className="profile-copy"><b>{me.name}</b><small>{me.superAdmin ? '超级管理员' : me.adminRoles.map((role) => role.name).join('、')}</small></span>
                <ChevronDown size={16} />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="dropdown-content" align="end" sideOffset={8}>
                  <div className="dropdown-profile"><b>{me.name}</b><span>{me.email || me.phone}</span></div>
                  <DropdownMenu.Separator className="dropdown-separator" />
                  <DropdownMenu.Item className="dropdown-item" onSelect={() => location.assign('/security/system')}>账号与安全</DropdownMenu.Item>
                  <DropdownMenu.Item className="dropdown-item danger" onSelect={logout}>退出登录</DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>
        <main className="main-content"><Outlet /></main>
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent title="全局搜索" description="快速跳转到运营工作台中的任意功能" className="command-dialog">
          <div className="command-input"><Search size={19} /><Input autoFocus placeholder="输入功能名称…" /></div>
          <div className="command-results">
            {visibleGroups.flatMap((group) => group.items).map((item) => {
              const Icon = item.icon;
              return <Link key={item.path} to={item.path} onClick={() => setSearchOpen(false)}><Icon size={18} /><span>{item.label}</span><ChevronRight size={15} /></Link>;
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description: string; actions?: React.ReactNode }) {
  return <div className="page-header"><div>{eyebrow && <span>{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div>{actions && <div className="page-actions">{actions}</div>}</div>;
}

export function PageToolbar({ children }: { children: React.ReactNode }) {
  return <div className="page-toolbar">{children}</div>;
}
