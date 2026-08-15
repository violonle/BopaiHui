'use client';
import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
const api = '/api';
type Role = { key: string; permissions: string[] };
const labels: Record<string, string> = {
  ADMIN: '超级管理员',
  OPERATOR: '团队管理员',
  USER: '普通成员',
};
const permissionLabels: Record<string, string> = {
  USER_READ: '查看全部数据',
  USER_MANAGE: '编辑成员',
  COMPANY_MANAGE: '公司管理',
  TAG_MANAGE: '标签管理',
  OPPORTUNITY_MANAGE: '合作机会管理',
  VERIFICATION_REVIEW: '认证审核',
  MODERATION_REVIEW: '举报处理',
  AUDIT_READ: '操作日志',
  ROLE_MANAGE: '权限管理',
};
export function RolesScreen() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [audit, setAudit] = useState<
    Array<{ id: string; action: string; createdAt: string; actorName?: string }>
  >([]);
  const [selected, setSelected] = useState('ADMIN');
  useEffect(() => {
    fetch(`${api}/admin/roles`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { roles: [] }))
      .then((d) => setRoles(d.roles));
    fetch(`${api}/admin/audit-logs?resource=ROLE_PERMISSION`, {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setAudit(d.items));
  }, []);
  const current = roles.find((r) => r.key === selected);
  const permissionCount = new Set(roles.flatMap((role) => role.permissions))
    .size;
  const totalAssignments = roles.reduce(
    (sum, role) => sum + role.permissions.length,
    0,
  );
  const stats = [
    ['角色总数', roles.length],
    ['权限项', permissionCount],
    ['权限分配', totalAssignments],
    ['权限变更', audit.length],
  ] as const;
  function toggle(permission: string) {
    setRoles((rs) =>
      rs.map((r) =>
        r.key !== selected
          ? r
          : {
              ...r,
              permissions: r.permissions.includes(permission)
                ? r.permissions.filter((p) => p !== permission)
                : [...r.permissions, permission],
            },
      ),
    );
  }
  async function save() {
    if (!current || selected === 'ADMIN') return;
    await fetch(`${api}/admin/roles/${selected}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions: current.permissions }),
    });
  }
  return (
    <div className="stage6-page">
      <div className="stage6-mobile-freeze">
        <strong>移动端角色权限设计已冻结</strong>
        <span>当前目录未提供该页面高保真稿，暂不自行扩展。</span>
      </div>
      <header className="stage6-title">
        <span>←</span>
        <div>
          <h1>角色权限</h1>
        </div>
      </header>
      <div className="roles-tabs">
        角色管理　　<b>权限设置</b>
      </div>
      <section className="admin-stats">
        {stats.map(([l, v]) => (
          <article key={l}>
            <ShieldCheck />
            <span>
              {l}
              <b>{v}</b>
            </span>
          </article>
        ))}
      </section>
      <div className="roles-layout">
        <aside className="role-list">
          <h2>角色列表</h2>
          {roles.map((r) => (
            <button
              className={selected === r.key ? 'active' : ''}
              key={r.key}
              onClick={() => setSelected(r.key)}
            >
              <ShieldCheck />
              <span>
                <b>{labels[r.key] ?? r.key}</b>
                <small>{r.permissions.length} 项权限</small>
              </span>
            </button>
          ))}
        </aside>
        <main>
          <header>
            <h2>权限配置</h2>
            <span>
              当前角色：<b>{labels[selected] ?? selected}</b>　
              <button
                className="stage6-primary"
                disabled={selected === 'ADMIN'}
                onClick={save}
              >
                保存权限
              </button>
            </span>
          </header>
          <table>
            <thead>
              <tr>
                <th>权限项</th>
                <th>允许</th>
                <th>本部门</th>
                <th>本人</th>
                <th>无权限</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(permissionLabels).map(([permission, item]) => (
                <tr key={permission}>
                  <td>{item}</td>
                  {[0, 1, 2, 3].map((n) => (
                    <td key={n}>
                      <input
                        aria-label={`${item}-${n}`}
                        type="checkbox"
                        checked={
                          n ===
                          (current?.permissions.includes(permission) ? 0 : 3)
                        }
                        disabled={selected === 'ADMIN'}
                        onChange={() => toggle(permission)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </main>
        <aside className="roles-side">
          <section>
          <h2>当前权限概览</h2>
            {roles.map((role) => (
              <p key={role.key}>
                {labels[role.key] ?? role.key}　{role.permissions.length} 项
              </p>
            ))}
            {!roles.length && <p>暂无角色数据</p>}
          </section>
          <section>
            <h2>权限变更日志</h2>
            {audit.map((x) => (
              <p key={x.id}>
                {x.actorName ?? '未完善用户'}　{x.action}
                <br />
                <small>{new Date(x.createdAt).toLocaleString('zh-CN')}</small>
              </p>
            ))}
            {!audit.length && <p>暂无权限变更记录</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
