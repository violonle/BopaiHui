import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { Permissions, Roles, RolesGuard } from '../../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { AnalyticsEventDto } from './analytics.dtos.js';
import { AnalyticsService } from './analytics.service.js';

@Controller('analytics')
@UseGuards(AuthGuard)
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Post('events')
  record(@Req() request: AuthenticatedRequest, @Body() input: AnalyticsEventDto) {
    return this.analytics.record(request.auth.user.id, input);
  }

  @Get('funnels')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Permissions('ANALYTICS_READ')
  funnels() {
    return this.analytics.funnels();
  }
}
