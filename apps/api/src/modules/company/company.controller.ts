import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { Permissions, Roles, RolesGuard } from '../../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import {
  CompanyMemberReviewDto,
  CompanyMemberRoleDto,
  CompanyVerificationQueryDto,
  CompanyVerificationUploadDto,
  CreateCompanyDto,
  CreateCompanyInvitationDto,
  CreateCompanyVerificationDto,
  ReviewCompanyVerificationDto,
  SearchCompanyDto,
} from './company.dtos.js';
import { CompanyService } from './company.service.js';

@Controller('companies')
export class CompanyController {
  constructor(private readonly companies: CompanyService) {}

  @Get('search')
  search(@Query() query: SearchCompanyDto) {
    return this.companies.search(query.q);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  mine(@Req() request: AuthenticatedRequest) {
    return this.companies.mine(request.auth.user.id);
  }

  @Post()
  @UseGuards(AuthGuard)
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateCompanyDto) {
    return this.companies.create(request.auth.user.id, input);
  }

  @Post('invitations/:code/accept')
  @UseGuards(AuthGuard)
  acceptInvitation(@Req() request: AuthenticatedRequest, @Param('code') code: string) {
    return this.companies.acceptInvitation(request.auth.user.id, code);
  }

  @Get(':id/manage')
  @UseGuards(AuthGuard)
  manage(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.companies.manage(request.auth.user.id, id);
  }

  @Post(':id/verification/upload-url')
  @UseGuards(AuthGuard)
  verificationUpload(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: CompanyVerificationUploadDto) {
    return this.companies.createVerificationUpload(request.auth.user.id, id, input.mimeType);
  }

  @Post(':id/verifications')
  @UseGuards(AuthGuard)
  submitVerification(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: CreateCompanyVerificationDto) {
    return this.companies.submitVerification(request.auth.user.id, id, input);
  }

  @Post(':id/join')
  @UseGuards(AuthGuard)
  join(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.companies.requestJoin(request.auth.user.id, id);
  }

  @Post(':id/members/:userId/review')
  @UseGuards(AuthGuard)
  reviewMember(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Param('userId') userId: string, @Body() input: CompanyMemberReviewDto) {
    return this.companies.reviewMember(request.auth.user.id, id, userId, input);
  }

  @Put(':id/members/:userId/role')
  @UseGuards(AuthGuard)
  updateMemberRole(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Param('userId') userId: string, @Body() input: CompanyMemberRoleDto) {
    return this.companies.updateMemberRole(request.auth.user.id, id, userId, input);
  }

  @Post(':id/invitations')
  @UseGuards(AuthGuard)
  invite(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: CreateCompanyInvitationDto) {
    return this.companies.invite(request.auth.user.id, id, input);
  }
}

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class CompanyAdminController {
  constructor(private readonly companies: CompanyService) {}

  @Get('company-verifications')
  @Permissions('VERIFICATION_REVIEW')
  list(@Query() query: CompanyVerificationQueryDto) {
    return this.companies.listAdminVerifications(query);
  }

  @Post('company-verifications/:id/review')
  @Permissions('VERIFICATION_REVIEW')
  review(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: ReviewCompanyVerificationDto) {
    return this.companies.reviewAdminVerification(request.auth.user.id, id, input);
  }
}
