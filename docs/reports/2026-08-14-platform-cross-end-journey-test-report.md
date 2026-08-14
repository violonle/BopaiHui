# BoPai 平台级后台与业务链路穿越测试报告

## 1. 测试结论

本轮从新用户注册开始，完成了“资料完善 → 身份与偏好 → 匹配 → 内容发布 → 企业认证 → 后台审核 → 用户连接 → 联系方式交换 → 私信 → 合作机会 → 收藏/最近访问 → CRM 合作推进”的真实浏览器穿越测试。

结论：主业务链路可以跑通，前端页面、接口和数据库在大部分节点保持一致。本报告初测发现的企业认证状态分裂、CRM 添加跟进缺口和偏好保存竞态已修复并完成回归；对象存储和短信/邮件/大模型真实供应商调用仍未完成生产级验证，因此暂不能判定为生产就绪。

第 5 节保留了缺陷的“修复前”复现证据；修复后的结果见第 8 节。

## 2. 测试范围与环境

- 日期：2026-08-14
- Web：Next.js，Playwright 测试端口 3010
- 平台后台：Vite，端口 3020
- API：NestJS，端口 3001
- 数据库：本地 PostgreSQL + Prisma
- 测试验证码：本地固定验证码 `123456`
- 测试方式：Playwright 浏览器操作 + API 响应断言 + Prisma 数据库断言
- 隔离数据：使用 `穿越测试用户A/B`、`穿越测试企业*`、`穿越测试话题*` 等唯一名称；本轮没有执行破坏性清理，测试数据仍保留在本地库中。

## 3. 端到端流程结果

| 阶段 | 测试内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| A | 新用户注册、验证码、设置账号密码、职业资料 | 通过 | `/auth/me`、`/profile/me` 与 User/Profile/Company 落库一致 |
| B | 身份选择、供需偏好、兴趣标签、首次匹配 | 通过 | 偏好接口返回 `expertise`、`talent`、`autonomous-driving`；390px 无横向溢出 |
| C | 发布动态、发布话题、进入话题详情、发布回复 | 通过 | 动态、话题、回复均能从前端显示并在数据库中找到对应作者和内容 |
| D1 | 企业管理页、提交认证申请 | 部分通过 | 申请接口和前端“审核中”状态正常；本轮使用对象键验证元数据链路，未执行真实 S3/MinIO 文件上传 |
| D2 | 后台公司管理审核、前台认证结果 | 通过 | 后台批准同时更新 `CompanyVerification=APPROVED`、审核人/时间、成员状态和审计日志 |
| E | 第二用户注册、发起连接、接受连接、交换联系方式、创建会话、发送私信 | 通过 | 数据库连接状态为 `EXCHANGED`，消息发送者与测试用户 A 一致，消息在 `/messages` 可见 |
| F1 | 发布合作机会、进入匹配页、详情页、收藏、最近访问 | 通过 | Opportunity 为 `PUBLISHED`；收藏和最近访问记录写入 SavedItem/RecentVisit |
| F2 | CRM 新增合作、阶段推进、跟进记录展示 | 通过 | 桌面/H5 均可打开跟进表单，提交后刷新详情并在数据库中落库 |
| G | 后台用户、公司、动态、话题、合作机会、合作进度、项目、AI、角色权限、审计、系统健康页面 | 通过 | 页面标题、接口加载和关键空错误态均正常 |

## 4. 前后端数据一致性证据

以本轮最新测试批次为例（后缀 `2316787`）：

| 对象 | 前端/接口观察 | 数据库结果 | 判定 |
| --- | --- | --- | --- |
| 用户 A | 注册后 `/auth/me` 返回测试手机号；资料页显示姓名、用户名、公司 | User、Profile、Company 均按同一用户/公司关联，`onboardingStep=3` | 一致 |
| 偏好 | 完成页显示匹配推荐 | ProfilePreference 中存在技能、人才、智能驾驶偏好 | 一致 |
| 内容 | 动态、话题标题、回复在页面可见 | Dynamic、Topic、TopicReply 内容和 authorId 对应用户 A | 一致 |
| 公司 | 后台审核后前台显示“已认证”，成员显示“成员与角色” | Company=`VERIFIED`，创建者 Membership=`ACTIVE` | 表面一致 |
| 认证申请 | 后台批准后前台显示已认证 | 同一公司的 CompanyVerification=`APPROVED`，含 reviewer/reviewedAt | 一致 |
| 连接/私信 | 连接接受、交换联系方式、消息线程可见 | Connection=`EXCHANGED`；Message senderId 为用户 A | 一致 |
| 合作机会 | 发布后进入匹配页，详情可打开，收藏和最近访问可见 | Opportunity=`PUBLISHED`；SavedItem/RecentVisit 有记录 | 一致 |
| CRM | 看板移动到“需求确认”，桌面/H5 表单添加跟进并刷新详情 | CrmRecord=`NEEDS_CONFIRMED`；CrmFollowUp 有记录 | 一致 |

## 5. 缺陷与风险

### P1（修复前）：企业认证状态与认证申请状态分裂

- 复现路径：用户提交认证申请 → 平台后台 `/companies` 点击“通过认证” → 回到 `/companies/manage`。
- 现象：公司状态为 `VERIFIED`，创建者成员为 `ACTIVE`，前台显示“已认证”；但同一公司的 `CompanyVerification.status` 仍是 `PENDING`，审核人和审核时间为空。
- 代码证据：平台后台的 `apps/api/src/modules/admin/admin.service.ts:updateCompany` 只更新 Company、Membership、Profile 和普通公司状态审计；已有的 `apps/api/src/modules/company/company.service.ts:reviewAdminVerification` 才会在同一事务内更新 CompanyVerification 并写入认证审核审计。
- 影响：审核列表会继续显示待审核申请；无法形成“申请 → 审核 → 申请已处理”的审计闭环，后续重复审核、统计和合规追溯都会失真。
- 修复：`updateCompany` 现在在同一 Prisma 事务内同步更新 CompanyVerification、成员、资料和审计日志；回归已断言 APPROVED、reviewer/reviewedAt 和 `COMPANY_VERIFICATION_APPROVED`。对最近一次已驳回的申请，后台公司状态开关不再越过审核流程或改写驳回历史；并发审核使用条件更新，避免重复处理。

### P1（修复前）：CRM“添加跟进”按钮无提交闭环

- 现象：移动端详情中的“添加跟进”按钮只有 `data-requires-auth`，没有打开表单或调用接口；桌面端也没有添加跟进表单。
- 证据：`apps/web/app/crm/screen.tsx` 的 `MobileCrmDetail` 直接渲染按钮；本轮只能通过 `POST /api/crm/records/:id/follow-ups` 验证跟进写入和展示。
- 影响：运营人员无法从正常界面记录电话、会议等跟进，CRM 的“推进阶段 → 记录行动 → 形成合作进度”链路不完整。
- 修复：桌面和 H5 共用跟进弹窗，覆盖类型、摘要、提交中状态、错误提示和提交后详情刷新。

### P2：企业资质真实文件上传未完成生产级验证

- 本地测试提交了合法的认证材料对象键，接口返回成功；由于当前环境未配置可用的 S3/MinIO 上传端点，本轮没有验证浏览器选择文件、PUT 上传、对象存在性和审核页预览。
- 上线前应配置隔离对象存储并重新跑一次包含真实文件上传的浏览器测试，同时验证无效对象键不能进入审核流程。

### P2（本轮回归发现并已修复）：全局搜索跨类型排序挤出人物结果

- 复现：本地累积大量高相关合作机会后，匿名搜索“智能驾驶”的前 20 条结果全部被公司/机会占满，人物结果虽命中却因匿名场景 `matchScore=0` 被截断。
- 修复：人物结果在匿名搜索时也按姓名、职位、公司和行业标签计算相关度，保持跨类型搜索结果与查询词一致。
- 回归：`search-profile.e2e-spec.ts` 5/5 通过，包含匿名搜索、人物/公司/机会过滤及详情链路。

### P2（已修复）：现有全量 E2E 中存在过期断言

- `tests/e2e/stage6.spec.ts` 的旧断言仍期望 `/admin/verifications`、`/admin/companies` 等页面显示“页面设计已冻结”；这些页面目前已经实现，属于测试契约过期，不是本轮新功能运行失败。
- 修复：stage6 现在单独验证已实现的认证审核页，其余冻结页继续验证冻结文案。

### P3：视觉基线与 hydration 提示

- p06 390px 的相对时间已在视觉测试中冻结测试时钟并更新基线，避免按小时变化造成误报。
- 全量运行曾记录 `/messages` 的 `caret-color: transparent` 服务端/客户端 hydration 警告；页面功能仍通过，但建议后续消除以降低运行时噪声。

## 6. 自动化验证汇总

| 命令/套件 | 结果 |
| --- | --- |
| `pnpm exec playwright test tests/e2e/full-platform-journey.spec.ts --workers=1` | 通过；并行场景另做竞态回归 |
| `pnpm test:admin:e2e` | 3 passed |
| `pnpm exec playwright test tests/e2e/traversal.spec.ts --workers=1` | 2 passed（390px、1440px） |
| `pnpm test` | 23 个 API 测试文件、96 个测试通过；其余 workspace 无单测并按配置通过 |
| `pnpm typecheck` | 通过 |
| `pnpm lint` | 通过 |
| 全量 `E2E_ADMIN_PHONE=… E2E_ADMIN_PASSWORD=… pnpm test:e2e` | 105 passed；机会页长视口流程超时门槛已提升到 90 秒 |

主穿越测试脚本：[tests/e2e/full-platform-journey.spec.ts](../../tests/e2e/full-platform-journey.spec.ts)

## 7. 发布前复测门槛

1. 接入隔离 S3/MinIO，完成真实资质文件上传、对象校验和审核预览测试。
2. 在 CI/接近生产的资源配置下重跑全量浏览器套件，确认 API 代理无 ECONNRESET、长流程无导航超时。
3. 接入真实短信、邮件和大模型供应商后，分别补做发送、失败重试、配额/密钥错误和模型调用超时测试。

在完成以上剩余复测前，本系统适合继续进行本地联调和运营后台演示，不建议直接按“全链路生产就绪”发布。

## 8. 修复后回归结果

| 修复项 | 验证结果 |
| --- | --- |
| 企业认证后台批准闭环 | `Company=VERIFIED`、`CompanyVerification=APPROVED`、审核人/时间、创建者 Membership=`ACTIVE`、认证批准审计均一致 |
| CRM 添加跟进 | PC 与 390px H5 均可打开表单并提交跟进；本轮完整穿越实际验证 `CALL`，其余类型已提供选项但未单独做类型矩阵回归，提交后详情与数据库一致 |
| 企业认证并发与历史保护 | 条件更新阻止重复审核；公司状态开关不会把已驳回申请伪装成批准，历史驳回原因保留 |
| 全局搜索跨类型排序 | 匿名人物结果按查询相关度排序，累积数据下仍能出现在全局搜索结果中 |
| 偏好保存竞态 | 连续选择请求串行化；晚到的初始化响应不会覆盖用户已选内容；偏好和首次匹配回归通过 |
| 动态话题编辑稳定性 | 话题字段保持挂载，仅切换可见性，避免类型切换时输入节点脱离 |
| 视觉回归 | P06 相对时间冻结后基线稳定；CRM 新增“添加跟进”后的 PC/H5 基线已更新 |
| 代码质量 | `pnpm typecheck`、`pnpm lint`、`pnpm test`、管理后台 E2E、390/1440 穿越测试均通过；核心完整穿越用例重复 3 次通过 |
