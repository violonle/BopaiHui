import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { CompanyModule } from './modules/company/company.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';
import { TaxonomyModule } from './modules/taxonomy/taxonomy.module.js';
import { MatchingModule } from './modules/matching/matching.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { DirectoryModule } from './modules/directory/directory.module.js';
import { OpportunityModule } from './modules/opportunity/opportunity.module.js';
import { ConnectionModule } from './modules/connection/connection.module.js';
import { IntroductionModule } from './modules/introduction/introduction.module.js';
import { MessageModule } from './modules/message/message.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';
import { PrivacyModule } from './modules/privacy/privacy.module.js';
import { ModerationModule } from './modules/moderation/moderation.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { HomeModule } from './modules/home/home.module.js';
import { CrmModule } from './modules/crm/crm.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { ClosedBetaModule } from './modules/closed-beta/closed-beta.module.js';
import { SavedModule } from './modules/saved/saved.module.js';
import { RecentVisitsModule } from './modules/recent-visits/recent-visits.module.js';
import { DynamicsModule } from './modules/dynamics/dynamics.module.js';
import { TopicsModule } from './modules/topics/topics.module.js';
import { RequestMetrics } from './observability/request-metrics.interceptor.js';
import { TrustedOriginGuard } from './security/trusted-origin.guard.js';

@Module({
  imports: [PrismaModule, AuthModule, ProfileModule, CompanyModule, TaxonomyModule, MatchingModule, SearchModule, DirectoryModule, OpportunityModule, ConnectionModule, IntroductionModule, MessageModule, VerificationModule, PrivacyModule, ModerationModule, AdminModule, HomeModule, CrmModule, AnalyticsModule, ClosedBetaModule, SavedModule, RecentVisitsModule, DynamicsModule, TopicsModule],
  controllers: [AppController],
  providers: [RequestMetrics, { provide: APP_INTERCEPTOR, useExisting: RequestMetrics }, { provide: APP_GUARD, useClass: TrustedOriginGuard }],
})
export class AppModule {}
