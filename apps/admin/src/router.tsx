import { useQuery } from '@tanstack/react-query';
import { createRootRoute, createRoute, createRouter, Outlet } from '@tanstack/react-router';
import { ApiError, get } from './lib/api';
import type { AdminMe } from './lib/types';
import { AppShell } from './components/app-shell';
import { AppErrorPage, ForbiddenPage, LoginPage } from './pages/auth';
import { DashboardPage } from './pages/dashboard';
import { AnalyticsPage, WorkbenchPage } from './pages/operations';
import {
  AuditPage, CompaniesPage, CooperationProgressPage, DynamicsPage, InvitationsPage,
  ModerationPage, OpportunitiesPage, SystemPage, TopicsPage, UsersPage, VerificationsPage,
} from './pages/resources';
import { ProjectsPage } from './pages/projects';
import { AdministratorsPage, RolesPage } from './pages/access';
import { IntegrationsPage } from './pages/integrations';
import { AlertTriangle } from 'lucide-react';
import { Button } from './components/ui';

function RootComponent() { return <Outlet />; }
const rootRoute = createRootRoute({ component: RootComponent, errorComponent: ({ error }) => <AppErrorPage error={error} /> });

function AuthenticatedLayout() {
  const query = useQuery({ queryKey: ['admin', 'me'], queryFn: () => get<AdminMe>('/admin/me'), retry: false });
  if (query.isLoading) return <div className="boot-screen"><span className="brand-mark"><img src="/logo.png" alt="" /></span><i /><p>正在载入平台运营中心</p></div>;
  if (query.error instanceof ApiError && query.error.status === 401) return <LoginPage />;
  if (query.error instanceof ApiError && query.error.status === 403) return <ForbiddenPage />;
  if (query.error) return <AppErrorPage error={query.error} />;
  return <AppShell me={query.data!} />;
}

const authenticatedRoute = createRoute({ getParentRoute: () => rootRoute, id: 'authenticated', component: AuthenticatedLayout });

const routes = [
  ['/', DashboardPage], ['/analytics', AnalyticsPage], ['/workbench', WorkbenchPage],
  ['/users', UsersPage], ['/companies', CompaniesPage], ['/verifications', VerificationsPage], ['/invitations', InvitationsPage],
  ['/content/dynamics', DynamicsPage], ['/content/topics', TopicsPage], ['/moderation', ModerationPage],
  ['/cooperation/opportunities', OpportunitiesPage], ['/cooperation/progress', CooperationProgressPage], ['/projects', ProjectsPage],
  ['/platform/ai', () => <IntegrationsPage type="LLM" />], ['/platform/sms', () => <IntegrationsPage type="SMS" />], ['/platform/email', () => <IntegrationsPage type="EMAIL" />],
  ['/security/administrators', AdministratorsPage], ['/security/roles', RolesPage], ['/security/audit', AuditPage], ['/security/system', SystemPage],
] as const;

const childRoutes = routes.map(([path, component]) => createRoute({ getParentRoute: () => authenticatedRoute, path, component }));
const notFoundRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: '$', component: () => <div className="access-page"><span className="error"><AlertTriangle size={30} /></span><h1>页面不存在</h1><p>此运营功能可能已迁移或被移除。</p><Button onClick={() => location.assign('/')}>返回运营总览</Button></div> });

const routeTree = rootRoute.addChildren([authenticatedRoute.addChildren([...childRoutes, notFoundRoute])]);
export const router = createRouter({ routeTree, defaultPreload: 'intent', scrollRestoration: true });

declare module '@tanstack/react-router' { interface Register { router: typeof router } }
