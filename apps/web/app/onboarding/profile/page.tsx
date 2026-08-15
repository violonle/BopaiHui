'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SetupShell } from '../setup-shell';

const apiUrl = '/api';
const skillOptions = ['智能驾驶', '智能座舱', '三电系统', '汽车芯片', '供应链', '产品管理', '市场商务', '投融资', '软件研发', '项目管理'];

export default function ProfileSetupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [profileFunction, setProfileFunction] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  function toggleSkill(skill: string) { setSkills((current) => current.includes(skill) ? current.filter((item) => item !== skill) : current.length < 8 ? [...current, skill] : current); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true); setMessage('');
    try {
      const response = await fetch(`${apiUrl}/profile/me/complete`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, companyName, jobTitle, function: profileFunction, skills }) });
      if (!response.ok) {
        setMessage(response.status === 401 ? '登录状态已失效，请重新登录' : '请完整填写资料后再提交');
        return;
      }
      window.dispatchEvent(new Event('bopaihui:auth-changed')); router.push('/onboarding/matches');
    } catch {
      setMessage('暂时无法连接服务，请检查网络后重试');
    } finally {
      setPending(false);
    }
  }
  return <SetupShell ariaLabel="职业资料" contextDescription="清晰的职业信息会直接影响推荐质量，也让每一次连接更有上下文。" contextPoints={['基于岗位与领域匹配行业伙伴', '技能标签帮助发现更相关的合作机会']} contextTitle="让值得连接的人，更快认识你" description="完善资料后，我们会为你推荐更匹配的人脉与机会" mainClassName="profile-setup-page" screenClassName="profile-setup-screen" step={2} stepLabel="完善职业资料" title="让行业伙伴更好地认识你"><form onSubmit={submit}><label><span>用户名（花名）</span><input aria-label="用户名（花名）" autoComplete="name" placeholder="请输入你希望展示的名字" required value={name} onChange={(event) => setName(event.target.value)} /></label><label><span>公司名</span><input aria-label="公司名" autoComplete="organization" placeholder="请输入公司名称" required value={companyName} onChange={(event) => setCompanyName(event.target.value)} /></label><label><span>职位</span><input aria-label="职位" autoComplete="organization-title" placeholder="例如：智能驾驶产品负责人" required value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></label><label><span>工作领域</span><input aria-label="工作领域" placeholder="例如：产品、研发、商务" required value={profileFunction} onChange={(event) => setProfileFunction(event.target.value)} /></label><fieldset><legend>技能与擅长领域 <small>（可多选）</small></legend><div>{skillOptions.map((skill) => <button className={skills.includes(skill) ? 'selected' : ''} key={skill} onClick={(event) => { event.preventDefault(); toggleSkill(skill); }} type="button">{skill}</button>)}</div></fieldset>{message && <p className="onboarding-error" role="alert">{message}</p>}<button className="onboarding-primary" disabled={pending} type="submit">{pending ? '保存中…' : '完成，开始探索'}</button></form></SetupShell>;
}
