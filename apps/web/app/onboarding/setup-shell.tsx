import Link from 'next/link';
import Image from 'next/image';
import { Check, CheckCircle2, LockKeyhole, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';

interface SetupShellProps {
  ariaLabel: string;
  children: ReactNode;
  contextDescription: string;
  contextPoints: readonly string[];
  contextTitle: string;
  description: string;
  mainClassName: string;
  screenClassName: string;
  step: 1 | 2;
  stepLabel: string;
  title: string;
}

export function SetupShell({
  ariaLabel,
  children,
  contextDescription,
  contextPoints,
  contextTitle,
  description,
  mainClassName,
  screenClassName,
  step,
  stepLabel,
  title,
}: SetupShellProps) {
  return (
    <main className={`onboarding-page setup-page ${mainClassName}`}>
      <header className="setup-topbar">
        <Link className="setup-brand" href="/home" aria-label="返回博派会首页">
          <span><Image src="/logo.png" alt="" width={36} height={36} /></span>
          <strong>博派会<small>智能人脉关系平台</small></strong>
        </Link>
        <span className="setup-topbar-status"><LockKeyhole />安全连接 · 资料仅用于完善你的职业身份</span>
      </header>

      <section className="setup-workspace" aria-label={ariaLabel}>
        <aside className="setup-context">
          <div className="setup-context-copy">
            <span className="setup-eyebrow">BO PAI HUI · TRUSTED NETWORK</span>
            <h2>{contextTitle}</h2>
            <p>{contextDescription}</p>
          </div>

          <ol className="setup-flow" aria-label="注册信息补充进度">
            <li className={step === 1 ? 'active' : 'complete'}>
              <span>{step === 2 ? <Check /> : '01'}</span>
              <div><strong>账户信息</strong><small>设置唯一标识和登录密码</small></div>
            </li>
            <li className={step === 2 ? 'active' : ''}>
              <span>02</span>
              <div><strong>职业资料</strong><small>建立你的行业职业名片</small></div>
            </li>
          </ol>

          <div className="setup-context-points">
            {contextPoints.map((point) => <span key={point}><CheckCircle2 />{point}</span>)}
          </div>
          <div className="setup-trust"><ShieldCheck /><span><strong>你的资料由你掌控</strong><small>隐私范围可在设置中随时调整</small></span></div>
        </aside>

        <section className={`onboarding-mobile setup-panel ${screenClassName}`}>
          <div className="step-progress" aria-label={`第 ${step} 步，共 2 步`}><i className="active" /><i className={step === 2 ? 'active' : ''} /></div>
          <header><span>{stepLabel}</span><strong>{step} / 2</strong></header>
          <h1>{title}</h1>
          <p>{description}</p>
          {children}
        </section>
      </section>

      <footer className="setup-footer">
        <nav aria-label="帮助链接"><a href="#">关于博派会</a><a href="#">帮助中心</a><a href="#">隐私政策</a></nav>
        <span>© 2026 博派会 · 新能源汽车产业职业协作平台</span>
      </footer>
    </main>
  );
}
