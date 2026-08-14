'use client';
import Image from 'next/image';
import { ArrowUpRight, ShieldCheck, UsersRound } from 'lucide-react';
import { LoginForm } from './login-form';

export default function LoginPage({ initialMode = 'password' }: { initialMode?: 'password' | 'code' | 'register' }) {
  const mode = initialMode;
  return (
    <main className="login-page">
      <header className="login-topbar">
        <a className="login-topbar-brand" href="/home" aria-label="返回博派会首页">
          <span className="login-topbar-mark"><Image src="/logo.png" alt="" width={40} height={40} /></span>
          <span><strong>博派会</strong><small>智能人脉关系平台</small></span>
        </a>
        <div className="login-topbar-actions">
          <span>新能源汽车产业协作平台</span>
          <a href="/home">返回首页 <ArrowUpRight size={16} /></a>
        </div>
      </header>
      <section className="login-stage">
        <div className="login-intro">
          <span className="login-eyebrow">BO PAI HUI · INDUSTRY NETWORK</span>
          <h1><span className="login-intro-line">连接行业伙伴，</span><span className="login-intro-line"><em>让每一次合作更有价值</em></span></h1>
          <p>在一个可信的产业网络里，找到对的人、合适的机会和下一步行动。</p>
        </div>
        <section className="login-card">
          <div className="login-card-heading">
            <div><h2>{mode === 'register' ? '注册博派会' : mode === 'code' ? '验证码登录' : '登录博派会'}</h2><p>{mode === 'register' ? '手机号或邮箱验证码注册' : mode === 'code' ? '输入手机号或邮箱获取验证码' : '用户名、手机号或邮箱均可登录'}</p></div>
          </div>
          <LoginForm mode={mode} />
          <div className="login-trust-row">
            <span><ShieldCheck size={16} />信息安全保护</span>
            <span><UsersRound size={16} />连接真实行业伙伴</span>
          </div>
        </section>
        <div className="login-network-note"><span /><p>连接产业链上下游，发现可信的长期合作</p><span /></div>
      </section>
      <footer className="login-footer">
        <nav><a href="/home">关于博派会</a><a href="/home">帮助中心</a><a href="/home">联系我们</a></nav>
        <small>© 2026 博派会 · 新能源汽车产业职业协作平台</small>
      </footer>
    </main>
  );
}
