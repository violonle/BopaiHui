export const permissionGroups = [
  { group: '运营分析', items: [
    ['DASHBOARD_READ', '查看运营总览'], ['ANALYTICS_READ', '查看增长分析'], ['GROWTH_MANAGE', '管理增长实验'],
  ] },
  { group: '用户与组织', items: [
    ['USER_READ', '查看用户'], ['USER_MANAGE', '管理用户'], ['COMPANY_READ', '查看公司'], ['COMPANY_MANAGE', '管理公司'], ['VERIFICATION_REVIEW', '审核认证'], ['INVITATION_MANAGE', '管理邀请'],
  ] },
  { group: '内容治理', items: [
    ['CONTENT_READ', '查看内容'], ['CONTENT_MANAGE', '管理内容'], ['MODERATION_REVIEW', '处理举报'], ['TAG_MANAGE', '管理标签'],
  ] },
  { group: '合作运营', items: [
    ['OPPORTUNITY_READ', '查看合作机会'], ['OPPORTUNITY_MANAGE', '管理合作机会'], ['COOPERATION_READ', '查看合作进度'], ['COOPERATION_MANAGE', '管理合作进度'], ['PROJECT_READ', '查看项目'], ['PROJECT_MANAGE', '管理项目'],
  ] },
  { group: '平台配置', items: [
    ['INTEGRATION_READ', '查看服务配置'], ['INTEGRATION_MANAGE', '管理服务配置'], ['ADMIN_READ', '查看管理员'], ['ADMIN_MANAGE', '管理管理员与角色'], ['AUDIT_READ', '查看审计日志'], ['SYSTEM_READ', '查看系统健康'],
  ] },
] as const;

export const permissionKeys = new Set(permissionGroups.flatMap(({ items }) => items.map(([key]) => key)));
