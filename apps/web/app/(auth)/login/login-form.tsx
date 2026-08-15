'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { track } from '../../../lib/analytics/client';

const apiUrl = '/api';
type Mode = 'password' | 'code' | 'register';

export function LoginForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isEmail = /^\S+@\S+\.\S+$/.test(identifier.trim());
  const isPhone = /^1\d{10}$/.test(identifier.trim());
  const validCodeAccount = isEmail || isPhone;

  async function requestCode() {
    setMessage('');
    const response = await fetch(`${apiUrl}/auth/request-identifier-code`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier }) });
    setMessage(response.ok ? '验证码已发送' : '请输入正确的手机号或邮箱');
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); setSubmitting(true); setMessage('');
    const endpoint = mode === 'password' ? 'password-login' : mode === 'code' ? 'code-login' : 'register-identifier';
    const body = mode === 'password' ? { identifier, password } : { identifier, code };
    const response = await fetch(`${apiUrl}/auth/${endpoint}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!response.ok) { setSubmitting(false); setMessage(mode === 'register' ? '验证码无效，或账号已存在' : mode === 'code' ? '账号或验证码不正确' : '账号或密码不正确'); return; }
    const session = await response.json() as { needsAccountSetup?: boolean; needsProfileSetup?: boolean };
    void track({ name: 'AUTH_LOGIN_SUCCEEDED', page: 'P01', source: mode, result: 'SUCCESS' });
    window.dispatchEvent(new Event('bopaihui:auth-changed'));
    const returnTo = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('returnTo') : null;
    if (mode === 'register' || session.needsAccountSetup) router.push('/onboarding/account');
    else if (session.needsProfileSetup) router.push('/onboarding/profile');
    else router.push(returnTo?.startsWith('/') ? returnTo : '/home');
  }

  const inputLabel = mode === 'password' ? '用户名 / 手机号 / 邮箱' : '手机号或邮箱';
  const inputPlaceholder = mode === 'password' ? '请输入用户名、手机号或邮箱' : '请输入手机号或邮箱';
  return <form className="login-form" onSubmit={submit}>
    <label><span>{inputLabel}</span><input aria-label="账号" autoComplete="username" inputMode={mode === 'password' ? 'text' : 'email'} placeholder={inputPlaceholder} required value={identifier} onChange={(event) => setIdentifier(event.target.value)} /></label>
    {mode === 'password' ? <label><span>密码 <button className="login-inline-link" onClick={() => router.push('/login/code')} type="button">验证码登录</button></span><input aria-label="密码" minLength={8} placeholder="请输入密码" required type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label> : <label><span>验证码</span><span className="code-field"><input aria-label="验证码" inputMode="numeric" maxLength={6} placeholder="请输入验证码" required value={code} onChange={(event) => setCode(event.target.value)} /><button className="login-code-button" disabled={!validCodeAccount} onClick={requestCode} type="button">获取验证码</button></span></label>}
    <button className="login-submit" disabled={submitting} type="submit">{submitting ? '处理中...' : mode === 'register' ? '注册' : '登录'}</button>
    {message && <p className={`form-message ${message === '验证码已发送' ? 'is-success' : ''}`} role="status">{message}</p>}
    <div className="login-form-footer-row">
      <p className="login-agreement">{mode === 'register' ? '注册即表示同意《用户协议》和《隐私政策》' : '登录即表示同意《用户协议》和《隐私政策》'}</p>
      <button className="login-mode-link" onClick={() => router.push(mode === 'register' ? '/login' : '/register')} type="button">{mode === 'register' ? '已有账号？返回登录' : '还没有账号？请先注册'}</button>
    </div>
  </form>;
}
