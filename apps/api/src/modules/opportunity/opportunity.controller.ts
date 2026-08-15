import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { getOptionalAuthUser } from '../../auth/auth.guard.js';
import { AuthService } from '../../auth/auth.service.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { CreateOpportunityDto, OpportunityMatchQueryDto, OpportunityQueryDto, UpdateOpportunityDto } from './opportunity.dtos.js';
import { OpportunityService } from './opportunity.service.js';

@Controller('opportunities')
export class OpportunityController {
  constructor(private readonly opportunities: OpportunityService, private readonly auth: AuthService) {}

  @Post()
  @UseGuards(AuthGuard)
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateOpportunityDto) {
    return this.opportunities.create(request.auth.user.id, input);
  }

  @Get()
  async list(@Req() request: AuthenticatedRequest, @Query() query: OpportunityQueryDto) {
    const user = await getOptionalAuthUser(request, this.auth);
    return this.opportunities.list(user?.id, query);
  }

  @Get(':id')
  async get(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    const user = await getOptionalAuthUser(request, this.auth);
    return this.opportunities.get(user?.id, id);
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  update(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: UpdateOpportunityDto) {
    return this.opportunities.update(request.auth.user.id, id, input);
  }

  @Post(':id/publish')
  @UseGuards(AuthGuard)
  publish(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.opportunities.publish(request.auth.user.id, id);
  }

  @Post(':id/close')
  @UseGuards(AuthGuard)
  close(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.opportunities.close(request.auth.user.id, id);
  }

  @Get(':id/matches')
  @UseGuards(AuthGuard)
  matches(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Query() query: OpportunityMatchQueryDto) {
    return this.opportunities.matches(request.auth.user.id, id, query);
  }
}
