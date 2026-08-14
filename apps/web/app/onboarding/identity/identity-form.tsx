'use client';

import { Building2, Check, GraduationCap, Info, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { track } from '../../../lib/analytics/client';

const apiUrl = '/api';

const identities = [
  { value: 'INDIVIDUAL', label: '个人从业者', description: '在新能源汽车产业工作的专业人士', examples: '工程师 / 产品 / 设计师 / 市场 / 运营等', chips: ['技术研发', '产品设计', '市场运营'], icon: UserRound, tone: 'blue' },
  { value: 'BUSINESS', label: '企业代表', description: '为企业寻找人才、合作或解决方案', examples: 'HR / 招聘 / 业务 / 投资 / 管理者等', chips: ['人才招聘', '业务合作', '投资管理'], icon: Building2, tone: 'green' },
  { value: 'ACADEMIC', label: '学生 / 学者', description: '在校学生、研究人员或即将毕业', examples: '本科 / 硕士 / 博士 / 博后 / 实习生等', chips: ['在校学生', '科研人员', '应届毕业'], icon: GraduationCap, tone: 'orange' },
] as const;


export function IdentityForm() {
  const router = useRouter();
  const [identityType, setIdentityType] = useState<(typeof identities)[number]['value']>('INDIVIDUAL');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');

  async function next() {
    setStatus('saving');
    try {
      const response = await fetch(`${apiUrl}/profile/me/identity`, {
        method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identityType }),
      });
      if (!response.ok) throw new Error('save failed');
      void track({ name: 'IDENTITY_SAVED', page: 'P01', objectType: identityType, result: 'SUCCESS' });
      router.push('/onboarding/preferences');
    } catch {
      setStatus('error');
    }
  }

  return (
    <main className="onboarding-page onboarding-p01">
      <section className="onboarding-mobile" aria-label="身份选择">
        <div className="step-progress" aria-label="第 1 步，共 3 步"><i className="active" /><i /><i /></div>
        <header className="p01-heading">
          <h1>欢迎加入<br />新能源汽车产业<br />职业协作平台</h1>
          <p>精准连接行业人脉与机会</p>
        </header>
        <div className="security-card"><ShieldCheck size={28} /><span><strong>已通过 ISO 27001 信息安全认证</strong><small>保护你的隐私与数据安全</small></span></div>
        <div className="identity-title"><h2>请选择你的身份</h2><p>我们将为你提供更精准的服务</p></div>
        <div className="identity-options">
          {identities.map(({ value, label, description, examples, icon: Icon, tone }) => (
            <label className={`identity-option ${tone} ${identityType === value ? 'selected' : ''}`} key={value}>
              <input checked={identityType === value} name="identity" onChange={() => setIdentityType(value)} type="radio" value={value} />
              <span className="identity-icon"><Icon size={28} /></span>
              <span className="identity-copy"><strong>{label}</strong><small>{description}</small><em>{examples}</em></span>
              <span className="identity-check">{identityType === value && <Check size={15} strokeWidth={3} />}</span>
            </label>
          ))}
        </div>
        <p className="onboarding-agreement"><LockKeyhole size={13} /> 注册即表示同意 <a href="#">《用户协议》</a> 和 <a href="#">《隐私政策》</a></p>
        {status === 'error' && <p className="onboarding-error" role="alert">保存失败，请检查网络后重试</p>}
        <button className="onboarding-primary" disabled={status === 'saving'} onClick={next} type="button">{status === 'saving' ? '保存中...' : '下一步'}</button>
        <p className="existing-account">已有账号？ <Link href="/login">去登录</Link></p>
      </section>
      <section className="p01-desktop" aria-label="身份选择 PC">
        <header className="p01-desktop-header">
          <Link className="p01-desktop-brand" href="/" aria-label="博派会首页">
            <span className="p01-brand-mark"><Image src="/logo.png" alt="" width={44} height={44} /></span>
            <strong>博派会</strong>
          </Link>
          <p>已有账号？ <Link href="/login">去登录</Link></p>
        </header>

        <div className="p01-network p01-network-left" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
        <div className="p01-network p01-network-right" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>

        <div className="p01-desktop-content">
          <ol className="p01-desktop-steps" aria-label="第 1 步，共 3 步">
            <li className="active"><span>1</span><strong>选择身份</strong></li>
            <li><span>2</span><strong>完善资料</strong></li>
            <li><span>3</span><strong>开始协作</strong></li>
          </ol>

          <div className="p01-desktop-title">
            <h1>先告诉我们，你是谁</h1>
            <p>选择身份，获得更精准的服务</p>
          </div>

          <div className="p01-social-proof"><span>完善资料后即可获得个性化人脉与机会推荐</span></div>

          <div className="p01-desktop-options">
            {identities.map(({ value, label, description, examples, chips, icon: Icon, tone }) => (
              <label className={`p01-desktop-option ${tone} ${identityType === value ? 'selected' : ''}`} key={value}>
                <input checked={identityType === value} name="identity-desktop" onChange={() => setIdentityType(value)} type="radio" value={value} />
                <span className="p01-desktop-icon"><Icon /></span>
                {identityType === value && <span className="p01-desktop-check"><Check /></span>}
                <strong>{label}</strong>
                <small>{description}</small>
                <em>{examples}</em>
                <span className="p01-desktop-chips">{chips.map((chip) => <i key={chip}>{chip}</i>)}</span>
              </label>
            ))}
          </div>

          <p className="p01-identity-help"><Info />身份将用于个性化推荐，后续可在个人设置中修改</p>
          <div className="p01-desktop-security"><ShieldCheck /><span><strong>已通过 ISO 27001 信息安全认证</strong><small>保护你的隐私与数据安全</small></span></div>
          <p className="p01-desktop-agreement">注册即表示同意 <a href="#">《用户协议》</a> 和 <a href="#">《隐私政策》</a></p>
          {status === 'error' && <p className="onboarding-error" role="alert">保存失败，请检查网络后重试</p>}
          <button className="p01-desktop-primary" disabled={status === 'saving'} onClick={next} type="button">{status === 'saving' ? '保存中...' : '下一步'}</button>
          <p className="p01-desktop-count">1 / 3</p>
        </div>

        <footer className="p01-desktop-footer">
          <nav aria-label="帮助链接"><a href="#">关于博派会</a><a href="#">帮助中心</a><a href="#">联系我们</a></nav>
          <span>© 2026 博派会</span>
        </footer>
      </section>
    </main>
  );
}
