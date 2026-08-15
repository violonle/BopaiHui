'use client';

import { CheckCircle2, FileText, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

const api = '/api';
type Verification = { id: string; statement: string; status: string; createdAt: string; company: { id: string; name: string; city?: string | null; industryTags: string[] }; applicant: { id: string; phone: string; profile?: { name?: string | null } | null }; materials: Array<{ id: string; type: string; objectKey: string }> };

export function CompanyVerificationAdminScreen() {
  const [items, setItems] = useState<Verification[]>([]);
  const [message, setMessage] = useState('');
  async function load() { const response = await fetch(`${api}/admin/company-verifications?status=PENDING`, { credentials: 'include' }); if (response.ok) setItems((await response.json()).items ?? []); }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, []);
  async function review(id: string, decision: 'APPROVED' | 'REJECTED') { const reason = decision === 'REJECTED' ? window.prompt('请输入驳回原因') : undefined; if (decision === 'REJECTED' && !reason) return; const response = await fetch(`${api}/admin/company-verifications/${id}/review`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, ...(reason ? { reason } : {}) }) }); setMessage(response.ok ? decision === 'APPROVED' ? '企业认证已通过，申请人已成为管理员' : '企业认证已驳回' : '操作失败，请检查权限'); if (response.ok) void load(); }
  return <div className="stage6-page company-verification-admin"><header className="stage6-title"><span><ShieldCheck /></span><div><h1>企业认证审核</h1><p>审核公司资质，认证通过后申请人自动成为公司管理员。</p></div></header>{message && <p className="company-manage-message">{message}</p>}<section><div className="company-admin-list-heading"><h2>待审核申请</h2><span>{items.length} 条</span></div>{items.length ? items.map((item) => <article className="company-admin-verification-card" key={item.id}><header><div><h3>{item.company.name}</h3><p>{item.company.city || '地区未填写'} · {item.company.industryTags.join('、') || '行业未填写'}</p></div><small>{new Date(item.createdAt).toLocaleString('zh-CN')}</small></header><p className="company-admin-applicant">申请人：{item.applicant.profile?.name || '未完善用户'}（{item.applicant.phone}）</p><blockquote>{item.statement}</blockquote><div className="company-admin-materials">{item.materials.map((material) => <span key={material.id}><FileText />{material.type === 'APPLICATION' ? '盖章申请书' : '营业执照'}</span>)}</div><footer><button onClick={() => void review(item.id, 'REJECTED')}><XCircle />驳回</button><button className="company-manage-primary" onClick={() => void review(item.id, 'APPROVED')}><CheckCircle2 />通过认证</button></footer></article>) : <p className="company-empty">暂无待审核的企业认证申请</p>}</section></div>;
}
