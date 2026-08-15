import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';

const onboardingTaxonomy = {
  supplies: [
    { key: 'expertise', label: '专业技能/经验' },
    { key: 'solution', label: '产品/解决方案' },
    { key: 'resource', label: '资源/渠道' },
    { key: 'cooperation', label: '项目合作' },
    { key: 'investment', label: '资金/投资' },
    { key: 'other', label: '其他' },
  ],
  demands: [
    { key: 'talent', label: '人才/团队' },
    { key: 'technology', label: '产品/技术' },
    { key: 'cooperation', label: '项目合作' },
    { key: 'resource', label: '资源/渠道' },
    { key: 'financing', label: '投资/融资' },
    { key: 'other', label: '其他' },
  ],
  interests: [
    { key: 'autonomous-driving', label: '智能驾驶' },
    { key: 'cockpit', label: '智能座舱' },
    { key: 'electric-system', label: '三电系统' },
    { key: 'automotive-chip', label: '汽车芯片' },
    { key: 'connected-car', label: '车联网' },
    { key: 'toolchain', label: '软件工具链' },
    { key: 'sensor', label: '传感器' },
  ],
};

@Controller('taxonomy')
@UseGuards(AuthGuard)
export class TaxonomyController {
  @Get('onboarding')
  getOnboarding() {
    return onboardingTaxonomy;
  }
}
