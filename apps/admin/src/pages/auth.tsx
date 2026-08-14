import { AlertTriangle, KeyRound, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiError, post } from '../lib/api';
import { Button, Input } from '../components/ui';

export function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError('');
    const data = new FormData(event.currentTarget);
    try {
      await post('/auth/password-login', { identifier: data.get('identifier'), password: data.get('password') });
      window.location.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '登录失败');
      setLoading(false);
    }
  }
  return (
    <div className="auth-page">
      <main className="auth-shell">
        <header className="auth-brandbar">
          <div className="auth-brand">
            <span className="brand-mark"><img src="/logo.png" alt="" /></span>
            <div><strong>博派会</strong><small>平台运营中心</small></div>
          </div>
          <div className="auth-brand-meta"><span>ADMIN CONSOLE</span><small>安全运营空间</small></div>
        </header>
        <section className="auth-hero">
          <span className="auth-kicker">PLATFORM OPERATIONS</span>
          <h1>进入平台运营中心</h1>
          <p>统一管理用户、企业、内容、合作项目与平台智能能力。</p>
        </section>
        <section className="auth-login-zone">
          <div className="auth-form-wrap">
            <div className="auth-form-heading">
              <span className="auth-heading-mark"><LockKeyhole size={19} /></span>
              <h2>登录运营中心</h2>
              <p>仅限已授权的平台管理员访问</p>
            </div>
            <form onSubmit={submit}>
              <label><span>管理员账号</span><div className="auth-input"><Input name="identifier" autoComplete="username" required placeholder="手机号或邮箱" /></div></label>
              <label><span>密码</span><div className="auth-input"><KeyRound size={17} /><Input name="password" type="password" autoComplete="current-password" required placeholder="请输入管理员密码" /></div></label>
              {error && <div className="auth-error"><AlertTriangle size={16} />{error}</div>}
              <Button className="auth-submit" disabled={loading}>{loading ? <><LoaderCircle className="spin" size={17} />安全验证中…</> : '进入运营中心'}</Button>
            </form>
            <footer className="auth-security"><ShieldCheck size={14} /><span>登录行为与管理操作将记录到安全审计日志</span></footer>
          </div>
        </section>
        <div className="auth-capabilities" aria-label="运营中心安全能力">
          <span><b>01</b><strong>角色权限</strong><small>按职责分配后台能力</small></span>
          <span><b>02</b><strong>敏感配置加密</strong><small>关键服务配置独立保护</small></span>
          <span><b>03</b><strong>全链路审计</strong><small>登录与管理行为可追溯</small></span>
        </div>
        <footer className="auth-page-footer"><span>SECURE ADMIN ACCESS</span><span>© 2026 博派会</span></footer>
      </main>
    </div>
  );
}

export function ForbiddenPage() {
  return <div className="access-page"><span><ShieldCheck size={30} /></span><h1>此账号没有后台访问权限</h1><p>你的登录状态有效，但尚未被分配运营角色。请联系超级管理员完成授权。</p><Button variant="outline" onClick={async () => { await post('/auth/logout'); location.reload(); }}>退出并更换账号</Button></div>;
}

export function AppErrorPage({ error }: { error: Error }) {
  const status = error instanceof ApiError ? error.status : 500;
  return <div className="access-page"><span className="error"><AlertTriangle size={30} /></span><small>ERROR {status}</small><h1>运营中心暂时无法加载</h1><p>{error.message || '服务发生异常，请稍后重试。'}</p><Button onClick={() => location.reload()}>重新加载</Button></div>;
}
