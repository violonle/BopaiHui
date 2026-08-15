import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { Permissions, Roles, RolesGuard } from '../../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { AuditQueryDto, CreateMaterialUploadDto, CreateVerificationDto, ReviewVerificationDto, VerificationQueryDto } from './verification.dtos.js';
import { VerificationService } from './verification.service.js';

@Controller('verifications')
@UseGuards(AuthGuard)
export class VerificationController {
  constructor(private readonly verifications: VerificationService) {}
  @Get() list(@Req() request: AuthenticatedRequest) { return this.verifications.listMine(request.auth.user.id); }
  @Post('materials/upload-url') upload(@Req() request: AuthenticatedRequest, @Body() input: CreateMaterialUploadDto) { return this.verifications.upload(request.auth.user.id, input.mimeType); }
  @Post() create(@Req() request: AuthenticatedRequest, @Body() input: CreateVerificationDto) { return this.verifications.create(request.auth.user.id, input); }
  @Get(':id') get(@Req() request: AuthenticatedRequest, @Param('id') id: string) { return this.verifications.getMine(request.auth.user.id, id); }
  @Get(':id/materials/:index/access-url') async material(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Param('index', ParseIntPipe) index: number) { return this.verifications.material(request.auth.user.id, id, index, await this.verifications.canReview(request.auth.user.id, request.auth.user.roles.includes('ADMIN'))); }
}

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class VerificationAdminController {
  constructor(private readonly verifications: VerificationService) {}
  @Get('verifications') @Permissions('VERIFICATION_REVIEW') list(@Query() query: VerificationQueryDto) { return this.verifications.listAdmin(query); }
  @Post('verifications/:id/review') @Permissions('VERIFICATION_REVIEW') review(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: ReviewVerificationDto) { return this.verifications.review(request.auth.user.id, id, input); }
  @Get('audit-logs') @Permissions('AUDIT_READ') audit(@Query() query: AuditQueryDto) { return this.verifications.audit(query); }
}
