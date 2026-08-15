import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { getOptionalAuthUser } from '../../auth/auth.guard.js';
import { AuthService } from '../../auth/auth.service.js';
import { CreateDynamicDto, DynamicsQueryDto } from './dynamics.dtos.js';
import { DynamicsService } from './dynamics.service.js';

@Controller('dynamics')
export class DynamicsController {
  constructor(private readonly dynamics: DynamicsService, private readonly auth: AuthService) {}

  @Get()
  async list(@Req() request: AuthenticatedRequest, @Query() query: DynamicsQueryDto) {
    const user = await getOptionalAuthUser(request, this.auth);
    return this.dynamics.list(user?.id, query.type);
  }

  @Post()
  @UseGuards(AuthGuard)
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateDynamicDto) { return this.dynamics.create(request.auth.user.id, input); }
}
