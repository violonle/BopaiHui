import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const candidates = [
  ['张明宇', '智能驾驶研发负责人', '远行汽车科技', '上海', ['智能驾驶', '感知算法']],
  ['李想', '智能座舱产品总监', '新势力汽车', '北京', ['智能座舱', '产品规划']],
  ['王浩', '激光雷达产品总监', '光径科技', '深圳', ['激光雷达', '硬件系统']],
  ['陈雨桐', 'AI 芯片产品经理', '芯动力设计', '上海', ['AI 芯片', 'NPU']],
  ['刘洋', '自动驾驶数据产品负责人', '智行数据', '北京', ['数据平台', '数据标注']],
  ['赵霖', '车载软件架构师', '智联方案', '杭州', ['车载软件', 'SOA 架构']],
  ['周航', '三电系统集成专家', '驰能动力', '上海', ['三电系统', '系统集成']],
  ['顾晨', '汽车芯片解决方案总监', '微核半导体', '深圳', ['汽车芯片', '解决方案']],
  ['苏悦', '新能源汽车行业投资人', '远望资本', '北京', ['投资', '新能源汽车']],
  ['林哲', '智能驾驶测试负责人', '行知测评', '苏州', ['智能驾驶', '测试验证']],
  ['唐宁', '车联网生态合作负责人', '云路互联', '杭州', ['车联网', '生态合作']],
  ['许言', '电池研发总监', '新源电池', '深圳', ['动力电池', '材料研发']],
  ['沈佳', '主机厂采购总监', '华辰汽车', '上海', ['供应链', '采购']],
  ['孟川', '出海业务负责人', '远洋汽车', '广州', ['海外市场', '渠道资源']],
  ['程昱', '底盘域控技术专家', '动维科技', '武汉', ['底盘域控', '控制算法']],
  ['罗汐', '新能源汽车招聘负责人', '锐驰人才', '上海', ['人才招聘', '组织发展']],
  ['方毅', '充换电产品负责人', '能网科技', '北京', ['充换电', '能源网络']],
  ['陆遥', '汽车软件工具链负责人', '云栈软件', '南京', ['软件工具链', 'DevOps']],
] as const;

for (const [index, [name, jobTitle, companyName, city, tags]] of candidates.entries()) {
  const normalizedName = companyName.toLocaleLowerCase('zh-CN').replaceAll(/\s+/g, '');
  const company = await prisma.company.upsert({
    where: { normalizedName },
    create: { name: companyName, normalizedName, city, industryTags: [...tags], status: 'VERIFIED', description: `${companyName}专注新能源汽车产业的${tags.join('、')}方向。`, employeeRange: index % 2 === 0 ? '150–500人' : '500–1000人' },
    update: { city, industryTags: [...tags], status: 'VERIFIED', description: `${companyName}专注新能源汽车产业的${tags.join('、')}方向。`, employeeRange: index % 2 === 0 ? '150–500人' : '500–1000人' },
  });
  const phone = `1399000${String(index).padStart(4, '0')}`;
  const user = await prisma.user.upsert({
    where: { phone },
    create: { phone, roles: { create: { role: 'USER' } } },
    update: {},
  });
  await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id, identityType: 'INDIVIDUAL', name, jobTitle, companyId: company.id,
      city, industryTags: [...tags], seniority: index % 3 === 0 ? 'TEN_PLUS' : 'FIVE_TO_TEN', onboardingStep: 3,
    },
    update: { name, jobTitle, companyId: company.id, city, industryTags: [...tags], onboardingStep: 3 },
  });
  await prisma.profilePreference.deleteMany({ where: { userId: user.id } });
  await prisma.profilePreference.createMany({ data: [
    { userId: user.id, kind: 'SUPPLY', key: index % 2 === 0 ? 'technology' : 'expertise', position: 0 },
    { userId: user.id, kind: 'DEMAND', key: index % 3 === 0 ? 'cooperation' : 'resource', position: 0 },
    { userId: user.id, kind: 'INTEREST', key: index % 2 === 0 ? 'autonomous-driving' : 'cockpit', position: 0 },
  ] });
  const profile = await prisma.profile.findUniqueOrThrow({ where: { userId: user.id } });
  if (await prisma.experience.count({ where: { profileId: profile.id } }) === 0) {
    await prisma.experience.create({ data: { profileId: profile.id, companyName, title: jobTitle, startedAt: new Date('2021-06-01'), description: `负责${tags.join('、')}相关产品与项目。` } });
  }
  if (index < 6 && await prisma.opportunity.count({ where: { authorId: user.id } }) === 0) {
    await prisma.opportunity.create({ data: { authorId: user.id, companyId: company.id, title: `寻找${tags[0]}合作伙伴`, description: `围绕${tags.join('、')}开展产业合作。`, type: 'COOPERATION', tags: [...tags], city, status: 'PUBLISHED' } });
  }
}

await prisma.$disconnect();
