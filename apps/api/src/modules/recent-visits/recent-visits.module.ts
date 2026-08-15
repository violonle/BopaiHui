import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { RecentVisitsController } from './recent-visits.controller.js';
import { RecentVisitsService } from './recent-visits.service.js';

@Module({ imports: [AuthModule], controllers: [RecentVisitsController], providers: [RecentVisitsService] })
export class RecentVisitsModule {}
