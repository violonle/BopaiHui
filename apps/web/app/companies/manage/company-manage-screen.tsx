'use client';

import { Building2, CheckCircle2, KeyRound, ShieldCheck, Upload, UserPlus, UsersRound } from 'lucide-react';
import { useEffect, useState } from 'react';

const api = '/api';
type MaterialType = 'APPLICATION' | 'LICENSE';
type Company = { id: string; name: string; city?: string | null; industryTags: string[]; status: string; description?: string | null; employeeRange?: string | null; verification?: { status: string; rejectionReason?: string | null; materials?: Array<{ type: MaterialType }> } | null; membership: { role: 'ADMIN' | 'MEMBER'; status: string } };
type Member = { id: string; role: 'ADMIN' | 'MEMBER'; user: { id: string; phone: string; profile?: { name?: string | null; jobTitle?: string | null; city?: string | null } | null } };
type Manage = { company: Company; membership: Company['membership']; members: Member[]; requests: Member[]; invitations: Array<{ id: string; code: string; status: string; invitee?: { profile?: { name?: string | null } | null } | null; expiresAt: string }> };

export function CompanyManageScreen() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [manage, setManage] = useState<Manage | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  async function load() {
    const response = await fetch(`${api}/companies/mine`, { credentials: 'include' });
    if (response.ok) setCompanies((await response.json()).items ?? []);
    setLoading(false);
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const company = companies[0];
    if (!company) return;
    fetch(`${api}/companies/${company.id}/manage`, { credentials: 'include' }).then((response) => response.ok ? response.json() as Promise<Manage> : null).then(setManage).catch(() => setManage(null));
  }, [companies]);

  if (loading) return <div className="company-manage-page"><p className="company-manage-state">正在加载公司资料…</p></div>;
  if (!companies.length) return <div className="company-manage-page"><header><Building2 /><div><h1>我的公司</h1><p>创建公司并提交资质认证，认证通过后你将自动成为公司管理员。</p></div></header><CreateCompanyForm onCreated={(company) => { setCompanies([company]); setMessage('公司已创建，请继续提交认证材料'); }} /><InvitationAcceptCard onAccepted={() => { setMessage('已加入公司'); void load(); }} /></div>;
  const company = companies[0];
  return <div className="company-manage-page">
    <header><Building2 /><div><h1>{company.name}</h1><p>公司资料、认证状态与成员协作</p></div><span className={`company-status company-status-${company.status.toLowerCase()}`}>{company.status === 'VERIFIED' ? '已认证' : '待认证'}</span></header>
    {message && <p className="company-manage-message">{message}</p>}
    <section className="company-manage-card company-manage-summary"><div><strong>{company.city || '地区未填写'}</strong><small>所属地区</small></div><div><strong>{company.industryTags.join('、') || '行业未填写'}</strong><small>所属行业</small></div><div><strong>{company.employeeRange || '规模未填写'}</strong><small>员工数量</small></div><div><strong>{manage?.members.length ?? 0}</strong><small>当前成员</small></div></section>
    {company.status !== 'VERIFIED' && <VerificationForm company={company} onSubmitted={() => { setMessage('认证申请已提交，等待平台审核'); void load(); }} />}
    {company.status === 'VERIFIED' && manage && <MembershipManagement data={manage} onChanged={() => { void load(); }} onMessage={setMessage} />}
    <InvitationAcceptCard code={inviteCode} onCodeChange={setInviteCode} onAccepted={() => { setMessage('已加入公司'); setInviteCode(''); void load(); }} />
  </div>;
}

function InvitationAcceptCard({ code = '', onCodeChange, onAccepted }: { code?: string; onCodeChange?: (value: string) => void; onAccepted: () => void }) {
  const [value, setValue] = useState(code);
  const [message, setMessage] = useState('');
  const current = onCodeChange ? code : value;
  return <section className="company-manage-card company-invite-accept"><div className="company-manage-card-heading"><KeyRound /><div><h2>接受公司邀请</h2><p>输入管理员发送给你的邀请代码加入公司。</p></div></div><div className="company-inline-form"><input value={current} onChange={(event) => onCodeChange ? onCodeChange(event.target.value) : setValue(event.target.value)} placeholder="输入邀请代码" /><button onClick={() => void acceptInvite(current, setMessage, onAccepted)}>接受邀请</button></div>{message && <p className="company-form-error">{message}</p>}</section>;
}

function CreateCompanyForm({ onCreated }: { onCreated: (company: Company) => void }) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage('');
    const form = new FormData(event.currentTarget);
    const response = await fetch(`${api}/companies`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: String(form.get('name')), city: String(form.get('city')), industryTags: String(form.get('industryTags')).split(/[,，]/).map((item) => item.trim()).filter(Boolean), employeeRange: String(form.get('employeeRange')), description: String(form.get('description')) }) });
    if (response.ok) { const result = await response.json(); onCreated({ ...result, membership: result.membership }); } else setMessage('公司创建失败，请检查公司名称是否已存在');
    setSaving(false);
  }
  return <form className="company-manage-card company-create-form" onSubmit={submit}><div className="company-manage-card-heading"><Building2 /><div><h2>创建公司</h2><p>先填写基础资料，提交认证时还需上传申请书和营业执照。</p></div></div><div className="company-form-grid"><label>公司名称<input name="name" required minLength={2} placeholder="请输入公司全称" /></label><label>所属地区<input name="city" required placeholder="例如：上海" /></label><label>所属行业<input name="industryTags" required placeholder="多个行业用逗号分隔" /></label><label>员工数量<select name="employeeRange" defaultValue="50-199"><option>1-49</option><option>50-199</option><option>200-499</option><option>500-999</option><option>1000+</option></select></label><label className="company-form-wide">公司简介<textarea name="description" required minLength={10} placeholder="介绍公司的主营业务、产品和合作方向" /></label></div>{message && <p className="company-form-error">{message}</p>}<button className="company-manage-primary" disabled={saving}>{saving ? '创建中…' : '创建公司'}</button></form>;
}

function VerificationForm({ company, onSubmitted }: { company: Company; onSubmitted: () => void }) {
  const [application, setApplication] = useState<File | null>(null);
  const [license, setLicense] = useState<File | null>(null);
  const [statement, setStatement] = useState('');
  const [message, setMessage] = useState('');
  const pending = company.verification?.status === 'PENDING';
  async function submit() {
    if (pending) return;
    if (!application || !license) { setMessage('请同时上传盖章申请书和营业执照'); return; }
    if (statement.trim().length < 10) { setMessage('请填写至少 10 个字的认证说明'); return; }
    setMessage('正在上传材料…');
    const files: Array<[MaterialType, File]> = [['APPLICATION', application], ['LICENSE', license]];
    const materials: Array<{ type: MaterialType; objectKey: string }> = [];
    for (const [type, file] of files) {
      const signed = await fetch(`${api}/companies/${company.id}/verification/upload-url`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, fileName: file.name, mimeType: file.type || 'application/octet-stream' }) });
      if (!signed.ok) { setMessage('获取材料上传地址失败'); return; }
      const data = await signed.json();
      const uploaded = await fetch(data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
      if (!uploaded.ok) { setMessage('材料上传失败，请重试'); return; }
      materials.push({ type, objectKey: data.objectKey });
    }
    const response = await fetch(`${api}/companies/${company.id}/verifications`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ statement: statement.trim(), materials }) });
    if (response.ok) onSubmitted(); else setMessage('认证申请提交失败，请重试');
  }
  return <section className="company-manage-card company-verification-form"><div className="company-manage-card-heading"><ShieldCheck /><div><h2>公司资质认证</h2><p>{pending ? '材料已提交，平台审核通过后你将自动成为公司管理员。' : '上传盖章申请书和营业执照，提交平台审核。'}</p></div></div>{pending ? <div className="company-pending-state"><CheckCircle2 />审核中，暂不能重复提交申请</div> : <><label>认证说明<textarea value={statement} onChange={(event) => setStatement(event.target.value)} placeholder="说明你与公司的关系、申请认证的原因等" /></label><div className="company-upload-grid"><FileUpload label="盖章申请书扫描件" file={application} setFile={setApplication} /><FileUpload label="公司营业执照" file={license} setFile={setLicense} /></div>{message && <p className="company-form-error">{message}</p>}<button className="company-manage-primary" onClick={() => void submit}>提交认证申请</button></>}</section>;
}

function FileUpload({ label, file, setFile }: { label: string; file: File | null; setFile: (file: File | null) => void }) {
  return <label className="company-file-upload"><Upload /><strong>{label}</strong><small>{file ? file.name : '支持 PDF、JPG、PNG，点击选择文件'}</small><input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label>;
}

function MembershipManagement({ data, onChanged, onMessage }: { data: Manage; onChanged: () => void; onMessage: (message: string) => void }) {
  const [inviteeId, setInviteeId] = useState('');
  async function review(userId: string, decision: 'APPROVE' | 'REJECT') { const response = await fetch(`${api}/companies/${data.company.id}/members/${userId}/review`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision }) }); onMessage(response.ok ? '成员申请已处理' : '成员申请处理失败'); if (response.ok) onChanged(); }
  async function changeRole(userId: string, role: 'ADMIN' | 'MEMBER') { const response = await fetch(`${api}/companies/${data.company.id}/members/${userId}/role`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) }); onMessage(response.ok ? '成员角色已更新' : (await response.json().catch(() => null))?.message ?? '角色更新失败'); if (response.ok) onChanged(); }
  async function invite() { const response = await fetch(`${api}/companies/${data.company.id}/invitations`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ inviteeId }) }); if (response.ok) { const invitation = await response.json(); onMessage(`邀请已创建，代码：${invitation.code}`); setInviteeId(''); onChanged(); } else onMessage('邀请发送失败，请检查用户 ID'); }
  return <><section className="company-manage-card"><div className="company-manage-card-heading"><UsersRound /><div><h2>成员与角色</h2><p>管理员可审批加入申请、邀请员工并调整成员角色。</p></div></div><div className="company-member-list">{data.members.map((member) => <article key={member.id}><span className="company-member-avatar">{(member.user.profile?.name || member.user.phone).slice(-1)}</span><div><strong>{member.user.profile?.name || '未完善用户'}</strong><small>{member.user.profile?.jobTitle || '职位未设置'} · {member.user.profile?.city || '地区未设置'}</small></div><select value={member.role} onChange={(event) => void changeRole(member.user.id, event.target.value as 'ADMIN' | 'MEMBER')}><option value="MEMBER">成员</option><option value="ADMIN">管理员</option></select></article>)}</div></section><section className="company-manage-card"><div className="company-manage-card-heading"><UserPlus /><div><h2>待审批申请（{data.requests.length}）</h2><p>确认用户身份后再通过加入申请。</p></div></div>{data.requests.length ? data.requests.map((member) => <article className="company-request-row" key={member.id}><div><strong>{member.user.profile?.name || '未完善用户'}</strong><small>{member.user.phone}</small></div><span><button onClick={() => void review(member.user.id, 'REJECT')}>拒绝</button><button className="company-manage-primary" onClick={() => void review(member.user.id, 'APPROVE')}>通过</button></span></article>) : <p className="company-empty">暂无待审批申请</p>}</section><section className="company-manage-card"><div className="company-manage-card-heading"><KeyRound /><div><h2>邀请员工</h2><p>输入已注册用户 ID，生成一次性邀请代码。</p></div></div><div className="company-inline-form"><input value={inviteeId} onChange={(event) => setInviteeId(event.target.value)} placeholder="用户 ID" /><button onClick={() => void invite()} disabled={!inviteeId.trim()}>生成邀请</button></div>{data.invitations.slice(0, 5).map((invitation) => <p className="company-invitation-row" key={invitation.id}><code>{invitation.code}</code><span>{invitation.status === 'PENDING' ? '待接受' : invitation.status === 'ACCEPTED' ? '已接受' : invitation.status}</span></p>)}</section></>;
}

async function acceptInvite(code: string, setMessage: (message: string) => void, done: () => void) { if (!code.trim()) return; const response = await fetch(`${api}/companies/invitations/${encodeURIComponent(code.trim())}/accept`, { method: 'POST', credentials: 'include' }); if (response.ok) { setMessage('已加入公司'); done(); } else setMessage((await response.json().catch(() => null))?.message ?? '邀请无效或已过期'); }
