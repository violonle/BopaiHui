import { AlertTriangle, ArrowRight, KeyRound, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react';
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
  return <div className="auth-page"><section className="auth-brand-panel"><div className="auth-brand"><span className="brand-mark"><img src="/logo.png" alt="" /></span><div><strong>博派会</strong><small>平台运营中心</small></div></div><div className="auth-message"><span>PLATFORM OPERATIONS</span><h1>让每一次产业协作，<br />都被看见和推动。</h1><p>统一管理用户、企业、内容、合作项目与平台智能能力。</p></div><div className="auth-security"><ShieldCheck size={18} /><div><strong>企业级安全控制</strong><span>角色权限 · 敏感配置加密 · 全链路审计</span></div></div></section><section className="auth-form-panel"><div className="auth-form-wrap"><div className="auth-form-heading"><span><LockKeyhole size={20} /></span><h2>登录运营中心</h2><p>仅限已授权的平台管理员访问</p></div><form onSubmit={submit}><label><span>管理员账号</span><div className="auth-input"><Input name="identifier" autoComplete="username" required placeholder="手机号或邮箱" /></div></label><label><span>密码</span><div className="auth-input"><KeyRound size={17} /><Input name="password" type="password" autoComplete="current-password" required placeholder="请输入管理员密码" /></div></label>{error && <div className="auth-error"><AlertTriangle size={16} />{error}</div>}<Button className="auth-submit" disabled={loading}>{loading ? <><LoaderCircle className="spin" size={17} />安全验证中…</> : <>进入运营中心<ArrowRight size={17} /></>}</Button></form><footer><ShieldCheck size={14} />登录行为与管理操作将记录到安全审计日志</footer></div></section></div>;
}

export function ForbiddenPage() {
  return <div className="access-page"><span><ShieldCheck size={30} /></span><h1>此账号没有后台访问权限</h1><p>你的登录状态有效，但尚未被分配运营角色。请联系超级管理员完成授权。</p><Button variant="outline" onClick={async () => { await post('/auth/logout'); location.reload(); }}>退出并更换账号</Button></div>;
}

export function AppErrorPage({ error }: { error: Error }) {
  const status = error instanceof ApiError ? error.status : 500;
  return <div className="access-page"><span className="error"><AlertTriangle size={30} /></span><small>ERROR {status}</small><h1>运营中心暂时无法加载</h1><p>{error.message || '服务发生异常，请稍后重试。'}</p><Button onClick={() => location.reload()}>重新加载</Button></div>;
}
