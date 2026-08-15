import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { Permissions, Roles, RolesGuard } from '../../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { CreateReportDto, ReportQueryDto, ResolveReportDto } from './moderation.dtos.js';
import { ModerationService } from './moderation.service.js';

@Controller('moderation') @UseGuards(AuthGuard)
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}
  @Post('blocks/:userId') block(@Req() request: AuthenticatedRequest, @Param('userId') userId: string) { return this.moderation.block(request.auth.user.id, userId); }
  @Get('blocks') blocks(@Req() request: AuthenticatedRequest) { return this.moderation.listBlocks(request.auth.user.id); }
  @Post('reports') report(@Req() request: AuthenticatedRequest, @Body() input: CreateReportDto) { return this.moderation.report(request.auth.user.id, input); }
}
@Controller('admin/reports') @UseGuards(AuthGuard, RolesGuard) @Roles('ADMIN')
export class ModerationAdminController {
  constructor(private readonly moderation: ModerationService) {}
  @Get() @Permissions('MODERATION_REVIEW') list(@Query() query: ReportQueryDto) { return this.moderation.listReports(query); }
  @Post(':id/resolve') @Permissions('MODERATION_REVIEW') resolve(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: ResolveReportDto) { return this.moderation.resolve(request.auth.user.id, id, input); }
}
