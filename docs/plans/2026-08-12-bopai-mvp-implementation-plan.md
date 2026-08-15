# 博派新能源汽车产业职业协作平台 MVP Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在严格遵循现有 PC/H5 高保真设计稿的前提下，交付博派 MVP 的核心职业身份、发现、匹配、需求、连接与消息闭环。

**Architecture:** 使用一个 Next.js React TypeScript Web/PWA 应用，同时承载 PC 与 H5；两端共享业务模型、接口、状态、埋点和设计变量，但按高保真稿分别编排导航、信息密度和交互布局。后端使用 NestJS 模块化单体、PostgreSQL/Prisma、Redis/BullMQ；首版使用 PostgreSQL 检索与确定性匹配，LLM 只负责文本结构化和解释。

**Tech Stack:** Next.js、React、TypeScript、Tailwind CSS、Radix UI、React Hook Form、TanStack Query、NestJS、REST/OpenAPI、WebSocket、PostgreSQL、Prisma、Redis、BullMQ、S3 兼容对象存储、Vitest/Jest、Playwright、Docker。

---

## 开发总约束

1. `mobile/` 与 `pc/` 目录内的高保真图片是视觉实现的唯一基准。不得擅自改变颜色、字体层级、间距、圆角、阴影、图标风格、文案、信息层级、导航位置或页面构成。
2. H5 不是 PC 的缩小版；采用一套代码、共享业务逻辑、两套页面编排。高保真稿已明确的 H5 底部导航、单列卡片、固定 CTA、触控交互必须保留。
3. 不创建与设计稿无关的页面或视觉组件。设计稿没有覆盖的加载、空、错误、权限和确认状态，只补充实现闭环所必需的状态，并复用已有高保真组件。
4. 不使用 User-Agent 生成两套不稳定的服务端标记；普通尺寸变化由 CSS 媒体/容器查询处理，信息架构明显不同处使用稳定的布局组件切换。
5. 先实现业务闭环，再扩展社区、商业化和高级 AI；不引入微服务、图数据库、Elasticsearch、原生 App 或小程序。
6. 每项任务都必须包含接口/权限测试、PC/H5 验收和必要的视觉回归；构建成功不等于页面完成。

## 阶段0：产品、页面和设计契约冻结

### Task 0.1：核对 PRD 与页面路径

**Files:**
- Read: `docs/新能源汽车产业职业协作平台_MVP_PRD_V0.1.md`
- Read: `docs/新能源汽车产业职业协作平台_8个关键页面设计_V0.1.md`
- Read: `docs/BoPai PRD.md`

**Steps:**

1. 将 P01～P08 与 P0 支撑页面、核心用户旅程和 PRD 数据对象逐项对齐。
2. 标出命名冲突、页面未覆盖内容和必须补齐的交互状态。
3. 形成一份页面路由、角色、权限和状态清单，提交产品确认。

**Acceptance:** 三条核心旅程（注册→匹配、搜索→连接、发布需求→匹配→沟通）的页面节点和状态无歧义。

### Task 0.2：建立高保真资产映射

**Files:**
- Read: `mobile/*.png`
- Read: `pc/*.png`
- Read: `docs/新能源汽车产业职业协作平台_8个关键页面设计_V0.1.md`

**Steps:**

1. 为每张图片记录端、页面编号、页面名称、设计尺寸和覆盖状态。
2. 将 PC 高保真稿按首页、发现、人脉、动态、机会、详情、认证、消息、设置等页面族归档。
3. 将 H5 高保真稿按 P01～P08 映射。
4. 对重复稿和状态稿标记主稿/变体；P02 两张稿件均作为移动端变体保留。

**Acceptance:** 每个计划开发页面都有明确主视觉资产；唯一缺少主视觉资产的是 P01 PC，该页面在收到补充稿前不进入 PC 视觉实现。

### Task 0.3：冻结视觉实现规则

**Files:**
- Reference: `mobile/*.png`
- Reference: `pc/*.png`
- Reference: `docs/新能源汽车产业职业协作平台_8个关键页面设计_V0.1.md`

**Steps:**

1. 从高保真稿提取颜色、字体层级、间距、圆角、阴影、边框、图标尺寸、卡片结构和按钮状态。
2. 区分共享设计变量与端专属布局变量。
3. 记录不能凭经验替换的元素：Logo、图标、头像、插画/雷达图、状态色、认证标识和固定导航。
4. 将缺失的 hover、focus、loading、empty、error、permission 状态列为待确认项。

**Acceptance:** 前端实现只需依据契约和高保真稿，不需要自行“发挥”视觉方案。

### Task 0.4：确认 MVP 页面范围

**Reference:** `docs/plans/2026-08-12-bopai-design-freeze.md`

**Steps:**

1. 将 PC 动态、合作进展/CRM、权限管理纳入 MVP 页面路由、权限、接口和验收矩阵。
2. 将这些页面放入阶段6～7的主交付，不作为封测后的可选功能。
3. 将真实头像、公司 Logo、认证材料标记为后置资源，不阻断工程基线。
4. 统一所有用户可见品牌文案为“博派会”。

**Acceptance:** MVP范围、品牌边界和资源占位规则已确认；P01 PC高保真稿成为后续视觉实现前置条件。

## 阶段1：工程基线与认证

### Task 1.1：建立 workspace 与应用边界

**Create:** `package.json`, `pnpm-workspace.yaml`, `apps/web`, `apps/api`, `packages/contracts`, `packages/ui`, `packages/config`

**Steps:**

1. 初始化 pnpm workspace、TypeScript、ESLint、Prettier 和基础脚本。
2. 建立 Web、API、共享契约、UI 和配置包边界。
3. 添加最小健康检查页面与 API。
4. 添加单元测试和 Playwright smoke 测试。

**Verify:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e` 全部通过。

### Task 1.2：建立数据库与会话

**Create:** `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/*`, `apps/api/src/modules/auth/*`

**Steps:**

1. 建立 User、Session、Role 和基础审计字段。
2. 实现手机号验证码登录、验证码限流、登录、退出和会话刷新。
3. 用测试覆盖验证码过期、重复使用和越权访问。

**Verify:** API 集成测试通过；未登录访问受保护接口返回 401；过期验证码不可登录。

### Task 1.3：实现 PC/H5 应用壳层

**Create:** `apps/web/app/(auth)/*`, `apps/web/app/(app)/*`, `packages/ui/src/layouts/*`, `packages/ui/src/tokens/*`

**Steps:**

1. 按高保真稿实现 PC 左侧导航、顶部区域和 H5 底部导航、顶部操作区。
2. 建立设计稿对应的设计变量，不创建未经确认的新主题。
3. 验证 390px、768px、1440px 下的页面壳层；PC P01 按已确认的整页一体化 v4 高保真稿实现。

**Verify:** 已有高保真稿的页面执行截图比对；不得出现导航错位、横向溢出或触控区重叠。P01 PC 以 `pc/ChatGPT Image 2026年8月12日 P01 PC 高保真稿_整体丰富版_v4.png` 为视觉基线。

## 阶段2：身份建立与首次匹配

### Task 2.1：职业身份与公司选择

**Create:** `apps/api/src/modules/profile/*`, `apps/api/src/modules/company/*`, `apps/web/app/onboarding/identity/*`

**Steps:**

1. 实现姓名、头像、当前公司、职位、城市、从业年限、行业身份。
2. 实现公司搜索、联想、添加公司和未识别职位不阻断流程。
3. 按 P01 高保真稿实现 PC/H5 两套布局和选择状态。

**Verify:** 表单校验、保存草稿、网络失败重试和未识别公司状态测试通过。

### Task 2.2：供需画像

**Create:** `apps/api/src/modules/taxonomy/*`, `apps/api/src/modules/profile/supply-demand/*`, `apps/web/app/onboarding/preferences/*`

**Steps:**

1. 建立行业、供给、需求、兴趣领域标签字典。
2. 实现多选上限、自定义项、跳过、实时保存和恢复。
3. 严格复刻 P02 的卡片、颜色、选中态、进度和底部 CTA。

**Verify:** 选择上限、取消选择、跳过后完善和刷新恢复测试通过。

### Task 2.3：首次匹配

**Create:** `apps/api/src/modules/matching/*`, `apps/web/app/onboarding/matches/*`

**Steps:**

1. 用标签互补、行业、职能、地区、关系和活跃度实现确定性排序。
2. 返回“为什么推荐”、共同联系人和连接方式。
3. 实现 P03 的分类、刷新、卡片反馈和连接/引荐入口。

**Verify:** 新用户完成画像后不会进入空首页；可看到匹配结果和解释；推荐反馈可记录。

## 阶段3：发现、搜索与人物主页

### Task 3.1：结构化搜索

**Create:** `apps/api/src/modules/search/*`, `apps/web/app/discover/*`

**Steps:**

1. 实现人、公司、需求三类搜索和 PostgreSQL 全文/模糊检索。
2. 实现关键词、行业、职能、公司、地区、经验、认证和共同联系人筛选。
3. 按 P05/PC 发现稿实现列表、筛选、无结果和错误状态。

**Verify:** 搜索结果、筛选组合、清空、无结果建议和搜索历史测试通过。

### Task 3.2：人物与最小公司详情

**Create:** `apps/api/src/modules/profile/public/*`, `apps/api/src/modules/company/public/*`, `apps/web/app/people/[id]/*`, `apps/web/app/companies/[id]/*`

**Steps:**

1. 实现人物基础信息、匹配度、摘要、技能、经历、项目和共同联系人。
2. 实现最小公司信息、标签和当前需求。
3. 按 P06 与对应 PC 高保真稿实现详情页及底部 CTA。

**Verify:** 公开、连接后可见和私密字段的 API/页面权限测试通过。

## 阶段4：需求发布与匹配

### Task 4.1：需求发布

**Create:** `apps/api/src/modules/needs/*`, `apps/web/app/opportunities/new/*`, `apps/web/app/opportunities/[id]/*`

**Steps:**

1. 实现需求类型、标题、描述、目标角色/公司、标签、地区、有效期和可见范围。
2. 实现草稿、发布、编辑、关闭和过期。
3. 按 P07 和 PC 机会稿实现状态与表单布局。

**Verify:** 发布校验、可见范围、过期和关闭后的读写权限测试通过。

### Task 4.2：需求匹配

**Create:** `apps/api/src/modules/matching/needs/*`, `apps/web/app/opportunities/[id]/matches/*`

**Steps:**

1. 计算人物/公司匹配结果及解释。
2. 实现按类型、相关度、关系和认证状态筛选。
3. 对照 PC/H5 高保真匹配结果稿实现卡片和批量操作。

**Verify:** 需求发布后可得到可解释匹配；无权限对象不会出现在结果中。

## 阶段5：连接、引荐与消息

### Task 5.1：连接状态机

**Create:** `apps/api/src/modules/connections/*`, `apps/web/components/connections/*`

**Steps:**

1. 实现未连接、已发送、已接受、已拒绝、已屏蔽和已交换联系方式。
2. 连接请求必须包含理由，允许用户编辑系统生成的介绍文案。
3. 在 P03、P05、P06 和需求匹配结果复用状态化 CTA。

**Verify:** 重复请求、撤回、拒绝后再次请求和权限披露测试通过。

### Task 5.2：二度关系引荐

**Create:** `apps/api/src/modules/introductions/*`, `apps/web/app/introductions/*`

**Steps:**

1. 查询共同联系人并创建引荐请求。
2. 实现等待中间人、同意、暂不方便和三方会话创建。
3. 严格复刻 PC/H5 引荐稿的步骤和状态。

**Verify:** 三方会话只在中间人同意后创建；任何一方拒绝后不可继续披露联系方式。

### Task 5.3：消息中心与私信

**Create:** `apps/api/src/modules/messages/*`, `apps/web/app/messages/*`, `apps/web/app/messages/[id]/*`

**Steps:**

1. 实现消息分类、列表、未读数、标记已读和通知设置。
2. 实现连接后的私信与引荐三方会话。
3. 使用 WebSocket 推送新消息，失败时提供重新连接状态。

**Verify:** 消息顺序、未读计数、已读同步、断线重连和越权访问测试通过。

## 阶段6：认证、隐私、治理与运营后台

### Task 6.1：认证与审核

**Create:** `apps/api/src/modules/verifications/*`, `apps/web/app/settings/verification/*`, `apps/web/app/admin/verifications/*`

**Steps:**

1. 实现企业邮箱、名片/工牌、同行邀请三种申请类型。
2. 文件使用私有对象存储和限时访问链接。
3. 实现运营人员审核、驳回原因和审计记录。

**Verify:** 用户只能查看自己的申请；审核操作可追溯；材料链接不可长期公开。

### Task 6.2：隐私、举报和屏蔽

**Create:** `apps/api/src/modules/privacy/*`, `apps/api/src/modules/moderation/*`, `apps/web/app/settings/privacy/*`, `apps/web/app/report/*`

**Steps:**

1. 实现当前公司、历史公司、求职状态、联系方式、需求和访问记录的可见性。
2. 实现举报、屏蔽、内容下架和运营处理状态。
3. 将权限检查放在 API 层，页面只负责展示结果。

**Verify:** 通过接口直接访问私密数据时返回拒绝；被屏蔽用户不能发起连接或私信。

### Task 6.3：运营后台、权限管理与邀请

**Create:** `apps/web/app/admin/*`, `apps/api/src/modules/admin/*`, `apps/api/src/modules/invitations/*`

**Steps:**

1. 按 PC 权限管理高保真稿实现角色、权限组、权限矩阵和权限变更日志。
2. 实现用户、公司、标签、需求、认证和举报的列表与处理。
3. 实现邀请码、种子用户导入和邀请归因。
4. 企业自助管理和商业化后台仍不在本次 MVP 范围内。

**Verify:** 管理员/运营人员权限分离；所有处理动作记录操作者和时间；权限矩阵与接口守卫一致。

## 阶段7：关系雷达首页、埋点与发布质量

### Task 7.1：首页聚合与动态

**Create:** `apps/api/src/modules/home/*`, `apps/web/app/home/*`

**Steps:**

1. 聚合推荐人物、需求信号、共同联系人和机会入口。
2. 按 PC 动态高保真稿实现人脉动态、公司动态和行业话题入口、筛选与详情跳转。
3. 每个模块必须有下一步行动，不实现脱离对象的纯资讯流。
4. 对照 PC/H5 首页和动态高保真稿实现模块顺序和 CTA。

**Verify:** 首次用户、空数据用户和已有数据用户分别有可用首页；动态列表、筛选和详情入口可用；所有卡片入口可到达目标页。

### Task 7.2：合作进展/CRM

**Create:** `apps/api/src/modules/crm/*`, `apps/web/app/crm/*`

**Steps:**

1. 按 PC 合作进展高保真稿实现合作对象、阶段、备注、下一步行动和重点关注。
2. 将需求、公司、联系人和连接关系关联到合作记录。
3. 实现阶段变更、跟进记录和访问权限。

**Verify:** 合作记录的创建、更新、阶段流转、权限隔离和审计测试通过；页面布局与高保真稿一致。

### Task 7.3：埋点、错误和性能

**Create:** `packages/contracts/src/analytics/*`, `apps/api/src/modules/analytics/*`, `apps/web/lib/analytics/*`

**Steps:**

1. 实现 P01～P08 设计稿中的核心事件。
2. 记录来源、页面、对象、位置和结果，不记录不必要的敏感内容。
3. 接入错误监控、API 日志、性能指标和健康检查。

**Verify:** 注册→匹配、搜索→连接、发布→匹配→沟通三条漏斗可查询。

### Task 7.4：视觉回归与安全门禁

**Create:** `tests/e2e/visual/*`, `tests/security/*`, `playwright.config.ts`

**Steps:**

1. 为高保真稿覆盖的页面建立 PC/H5 截图基线。
2. 在 390、768、1440、1920 宽度执行视觉回归。
3. 执行认证、权限、限流、文件访问、XSS、CSRF 和消息越权检查。

**Verify:** 所有视觉差异都必须能解释为设计稿明确的响应式变化或经过确认的状态补齐；未解释差异不得合并。

## 阶段8：封闭测试与决策门

### Task 8.1：种子用户封测

**Steps:**

1. 先邀请 30 名新能源汽车产业用户进行可用性测试。
2. 再扩大到 100～300 名封闭测试用户。
3. 使用任务测试验证：找人、发布需求、从匹配中选择联系人。

**Acceptance:** 记录完成率、耗时、搜索词、匹配解释理解度、连接接受率和私信回复率。

### Task 8.2：MVP 决策门

**Acceptance:**

- 至少 30% 周活用户每周产生一次有效职业连接。
- 连接接受率目标大于 30%。
- 私信回复率目标大于 40%。
- 需求发布后 24 小时获得有效回应目标大于 40%。
- 用户邀请率目标大于 20%。
- 四周留存目标大于 25%。

这些是内部验证目标，不代表上线即完成产品验证；根据封测结果决定下一阶段是强化找人、供应商协作、招聘还是技术合作。
