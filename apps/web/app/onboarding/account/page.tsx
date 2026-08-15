'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SetupShell } from '../setup-shell';

const apiUrl = '/api';

export default function AccountSetupPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    const normalizedUsername = username.trim();
    if (!/^[A-Za-z0-9]{3,30}$/.test(normalizedUsername)) {
      setMessage('用户名需为 3-30 位英文字母或数字');
      return;
    }
    if (password !== confirmPassword) {
      setMessage('两次输入的密码不一致');
      return;
    }

    setPending(true);
    try {
      const response = await fetch(`${apiUrl}/auth/me/account`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: normalizedUsername, password, confirmPassword }),
      });
      if (!response.ok) {
        setMessage(response.status === 401
          ? '登录状态已失效，请重新登录'
          : response.status === 409
            ? '用户名已被占用，请更换后重试'
            : response.status === 400
              ? '用户名或密码格式不符合要求'
              : '账户信息保存失败，请稍后重试');
        return;
      }
      router.push('/onboarding/profile');
    } catch {
      setMessage('暂时无法连接服务，请检查网络后重试');
    } finally {
      setPending(false);
    }
  }

  return <SetupShell ariaLabel="账户设置" contextDescription="从唯一账户开始，建立可持续积累的人脉关系与合作记录。" contextPoints={['唯一用户名，便于行业伙伴识别', '密码加密保存，保护账户访问安全']} contextTitle="建立你的博派会身份" description="用户名将作为你在博派会的唯一身份标识" mainClassName="account-setup-page" screenClassName="account-setup-screen" step={1} stepLabel="账户设置" title="先设置你的账户信息"><form onSubmit={submit}><label><span>用户名</span><input aria-label="用户名" autoComplete="username" pattern="[A-Za-z0-9]{3,30}" placeholder="仅支持英文字母和数字" required value={username} onChange={(event) => setUsername(event.target.value)} /></label><label><span>设置密码</span><input aria-label="设置密码" autoComplete="new-password" minLength={8} placeholder="至少 8 位字符" required type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label><label><span>重复密码</span><input aria-label="重复密码" autoComplete="new-password" minLength={8} placeholder="请再次输入密码" required type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>{message && <p className="onboarding-error" role="alert">{message}</p>}<button className="onboarding-primary" disabled={pending} type="submit">{pending ? '保存中…' : '下一步'}</button></form></SetupShell>;
}
