import { Body, Controller, Delete, Get, Param, ParseEnumPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { CreateSavedItemDto, SavedItemTypeDto } from './saved.dtos.js';
import { SavedService } from './saved.service.js';

@Controller('saved-items')
@UseGuards(AuthGuard)
export class SavedController {
  constructor(private readonly saved: SavedService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) { return this.saved.list(request.auth.user.id); }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateSavedItemDto) { return this.saved.create(request.auth.user.id, input); }

  @Delete(':targetType/:targetId')
  remove(@Req() request: AuthenticatedRequest, @Param('targetType', new ParseEnumPipe(SavedItemTypeDto)) targetType: SavedItemTypeDto, @Param('targetId') targetId: string) { return this.saved.remove(request.auth.user.id, targetType, targetId); }
}
