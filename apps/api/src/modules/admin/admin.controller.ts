import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { Permissions, Roles, RolesGuard } from '../../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import {
  AssignAdminRolesDto,
  CreateAdminRoleDto,
  CreateAiModelDto,
  CreateInvitationDto,
  CreateProjectDto,
  ImportSeedUsersDto,
  UpdateAdminOpportunityDto,
  UpdateAdminRoleDto,
  UpdateAiModelDto,
  UpdateCompanyStatusDto,
  UpdateContentStatusDto,
  UpdateProjectDto,
  UpdateUserStatusDto,
  UpsertIntegrationDto,
} from './admin.dtos.js';
import { AdminService } from './admin.service.js';
import { InvitationService } from './invitation.service.js';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly invitations: InvitationService,
  ) {}

  @Get('me')
  me(@Req() request: AuthenticatedRequest) { return this.admin.me(request.auth.user.id); }

  @Get('overview') @Permissions('DASHBOARD_READ')
  overview() { return this.admin.overview(); }

  @Get('users') @Permissions('USER_READ')
  users(@Query('search') search?: string, @Query('status') status?: string) { return this.admin.users(search, status); }

  @Patch('users/:id/status') @Permissions('USER_MANAGE')
  updateUserStatus(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateUserStatusDto) { return this.admin.updateUserStatus(request.auth.user.id, id, input.status); }

  @Post('users/import') @Permissions('USER_MANAGE')
  importUsers(@Req() request: AuthenticatedRequest, @Body() input: ImportSeedUsersDto) { return this.admin.importUsers(request.auth.user.id, input); }

  @Get('companies') @Permissions('COMPANY_READ')
  companies(@Query('search') search?: string, @Query('status') status?: string) { return this.admin.companies(search, status); }

  @Put('companies/:id') @Permissions('COMPANY_MANAGE')
  updateCompany(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateCompanyStatusDto) { return this.admin.updateCompany(request.auth.user.id, id, input.status); }

  @Get('tags') @Permissions('TAG_MANAGE')
  tags() { return this.admin.tags(); }

  @Get('dynamics') @Permissions('CONTENT_READ')
  dynamics(@Query('search') search?: string, @Query('status') status?: string) { return this.admin.dynamics(search, status); }

  @Patch('dynamics/:id/status') @Permissions('CONTENT_MANAGE')
  updateDynamic(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateContentStatusDto) { return this.admin.updateDynamic(request.auth.user.id, id, input.status); }

  @Get('topics') @Permissions('CONTENT_READ')
  topics(@Query('search') search?: string, @Query('status') status?: string) { return this.admin.topics(search, status); }

  @Patch('topics/:id/status') @Permissions('CONTENT_MANAGE')
  updateTopic(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateContentStatusDto) { return this.admin.updateTopic(request.auth.user.id, id, input.status); }

  @Get('opportunities') @Permissions('OPPORTUNITY_READ')
  opportunities(@Query('search') search?: string) { return this.admin.opportunities(search); }

  @Put('opportunities/:id') @Permissions('OPPORTUNITY_MANAGE')
  updateOpportunity(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateAdminOpportunityDto) { return this.admin.updateOpportunity(request.auth.user.id, id, input.removed); }

  @Get('cooperations') @Permissions('COOPERATION_READ')
  cooperations(@Query('search') search?: string, @Query('stage') stage?: string) { return this.admin.cooperations(search, stage); }

  @Get('projects') @Permissions('PROJECT_READ')
  projects(@Query('search') search?: string, @Query('status') status?: string) { return this.admin.projects(search, status); }

  @Post('projects') @Permissions('PROJECT_MANAGE')
  createProject(@Req() request: AuthenticatedRequest, @Body() input: CreateProjectDto) { return this.admin.createProject(request.auth.user.id, input); }

  @Patch('projects/:id') @Permissions('PROJECT_MANAGE')
  updateProject(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateProjectDto) { return this.admin.updateProject(request.auth.user.id, id, input); }

  @Get('roles') @Permissions('ADMIN_READ')
  roles() { return this.admin.roles(); }

  @Post('roles') @Permissions('ADMIN_MANAGE')
  createRole(@Req() request: AuthenticatedRequest, @Body() input: CreateAdminRoleDto) { return this.admin.createRole(request.auth.user.id, input); }

  @Patch('roles/:id') @Permissions('ADMIN_MANAGE')
  updateRole(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateAdminRoleDto) { return this.admin.updateRole(request.auth.user.id, id, input); }

  @Get('administrators') @Permissions('ADMIN_READ')
  administrators(@Query('search') search?: string) { return this.admin.administrators(search); }

  @Put('administrators/:id/roles') @Permissions('ADMIN_MANAGE')
  assignRoles(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: AssignAdminRolesDto) { return this.admin.assignRoles(request.auth.user.id, id, input.roleIds); }

  @Get('integrations') @Permissions('INTEGRATION_READ')
  integrations(@Query('type') type?: string) { return this.admin.integrations(type); }

  @Put('integrations') @Permissions('INTEGRATION_MANAGE')
  upsertIntegration(@Req() request: AuthenticatedRequest, @Body() input: UpsertIntegrationDto) { return this.admin.upsertIntegration(request.auth.user.id, input); }

  @Get('ai-models') @Permissions('INTEGRATION_READ')
  aiModels() { return this.admin.aiModels(); }

  @Post('ai-models') @Permissions('INTEGRATION_MANAGE')
  createAiModel(@Req() request: AuthenticatedRequest, @Body() input: CreateAiModelDto) { return this.admin.createAiModel(request.auth.user.id, input); }

  @Patch('ai-models/:id') @Permissions('INTEGRATION_MANAGE')
  updateAiModel(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateAiModelDto) { return this.admin.updateAiModel(request.auth.user.id, id, input); }

  @Post('invitations') @Permissions('INVITATION_MANAGE')
  createInvitation(@Req() request: AuthenticatedRequest, @Body() input: CreateInvitationDto) { return this.invitations.create(request.auth.user.id, input); }

  @Get('invitations') @Permissions('INVITATION_MANAGE')
  invitationsList() { return this.invitations.list(); }
}

@Controller('invitations')
@UseGuards(AuthGuard)
export class InvitationController {
  constructor(private readonly invitations: InvitationService) {}
  @Post() create(@Req() request: AuthenticatedRequest) { return this.invitations.createByUser(request.auth.user.id); }
  @Post(':code/accept') accept(@Req() request: AuthenticatedRequest, @Param('code') code: string) { return this.invitations.accept(request.auth.user.id, code); }
}
