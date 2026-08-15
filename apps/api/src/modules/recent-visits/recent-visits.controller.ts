import { Body, Controller, Delete, Get, Param, ParseEnumPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { SavedItemTypeDto } from '../saved/saved.dtos.js';
import { CreateRecentVisitDto } from './recent-visits.dtos.js';
import { RecentVisitsService } from './recent-visits.service.js';

@Controller('recent-visits')
@UseGuards(AuthGuard)
export class RecentVisitsController {
  constructor(private readonly visits: RecentVisitsService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) { return this.visits.list(request.auth.user.id); }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateRecentVisitDto) { return this.visits.create(request.auth.user.id, input); }

  @Delete(':targetType/:targetId')
  remove(@Req() request: AuthenticatedRequest, @Param('targetType', new ParseEnumPipe(SavedItemTypeDto)) targetType: SavedItemTypeDto, @Param('targetId') targetId: string) { return this.visits.remove(request.auth.user.id, targetType, targetId); }
}
