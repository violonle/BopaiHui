'use client';
import { ShieldCheck, UserPlus, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
const api = '/api';
type AdminUser = {
  id: string;
  name: string;
  jobTitle?: string;
  company?: string;
  city?: string;
  roles: string[];
  profileCompleted: boolean;
  createdAt: string;
};
export function UsersScreen() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [overview, setOverview] = useState<Record<string, number>>({});
  const [invites, setInvites] = useState<
    Array<{ id: string; code: string; uses: number; maxUses: number }>
  >([]);
  useEffect(() => {
    fetch(`${api}/admin/users`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setUsers(d.items));
    fetch(`${api}/admin/overview`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : {}))
      .then(setOverview);
    fetch(`${api}/admin/invitations`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setInvites(d.items));
  }, []);
  const stats: Array<[string, number, LucideIcon]> = [
    ['团队总数', overview.users ?? 0, Users],
    ['资料完整', overview.completeProfiles ?? 0, UserPlus],
    ['管理员', overview.administrators ?? 0, ShieldCheck],
    ['有效邀请', overview.pendingInvitations ?? 0, Users],
  ];
  return (
    <div className="stage6-page">
      <div className="stage6-mobile-freeze">
        <strong>移动端团队成员设计已冻结</strong>
        <span>当前目录未提供该页面高保真稿，暂不自行扩展。</span>
      </div>
      <header className="stage6-title">
        <span>←</span>
        <div>
          <h1>团队成员</h1>
          <p>管理团队成员与角色权限，提升协作效率</p>
        </div>
      </header>
      <div className="roles-tabs">
        <b>团队成员</b>　　部门管理　　角色权限　　操作日志
      </div>
      <section className="admin-stats">
        {stats.map(([l, v, I]) => (
          <article key={l}>
            <I />
            <span>
              {l}
              <b>{v}</b>
            </span>
          </article>
        ))}
      </section>
      <div className="users-layout">
        <main>
          <div className="admin-filters">
            <input placeholder="搜索成员姓名、邮箱或职位..." />
            <select>
              <option>全部部门</option>
            </select>
            <select>
              <option>全部角色</option>
            </select>
            <button className="stage6-primary">＋ 邀请成员</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>成员信息</th>
                <th>城市</th>
                <th>角色</th>
                <th>加入时间</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className="admin-avatar">{u.name.slice(0, 1)}</span>
                    <b>
                      {u.name}
                      <small>
                        {u.jobTitle ?? '职位未设置'}
                        {u.company ? ` · ${u.company}` : ''}
                      </small>
                    </b>
                  </td>
                  <td>{u.city ?? '未设置'}</td>
                  <td>
                    <em>
                      {u.roles.includes('ADMIN')
                        ? '超级管理员'
                        : u.roles.includes('OPERATOR')
                          ? '团队管理员'
                          : '普通成员'}
                    </em>
                  </td>
                  <td>{new Date(u.createdAt).toLocaleDateString('zh-CN')}</td>
                  <td>
                    <span className="active-dot">
                      {u.profileCompleted ? '资料完整' : '待完善'}
                    </span>
                  </td>
                  <td>◉　•••</td>
                </tr>
              ))}
            </tbody>
          </table>
        </main>
        <aside>
          <section>
            <h2>成员概览</h2>
            <p>
              成员总数
              <br />
              <b>{overview.users ?? 0} 人</b>
            </p>
            <p>资料完整　{overview.completeProfiles ?? 0} 人</p>
            <p>有效邀请　{overview.pendingInvitations ?? 0} 个</p>
          </section>
          <section>
            <h2>快速操作</h2>
            <p>邀请新成员　›</p>
            <p>批量导入成员　›</p>
            <p>调整成员角色　›</p>
          </section>
          <section>
            <h2>邀请链接</h2>
            {invites.map((x) => (
              <div key={x.id}>
                <code>{x.code}</code>
                <p>
                  已使用：{x.uses}/{x.maxUses}
                </p>
              </div>
            ))}
            {!invites.length && <p>暂无邀请链接</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
