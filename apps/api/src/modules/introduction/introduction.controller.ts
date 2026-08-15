import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { CreateIntroductionDto, IntroductionQueryDto } from './introduction.dtos.js';
import { IntroductionService } from './introduction.service.js';

@Controller('introductions')
@UseGuards(AuthGuard)
export class IntroductionController {
  constructor(private readonly introductions: IntroductionService) {}

  @Get('common/:targetId')
  common(@Req() request: AuthenticatedRequest, @Param('targetId') targetId: string) {
    return this.introductions.common(request.auth.user.id, targetId);
  }

  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: IntroductionQueryDto) {
    return this.introductions.list(request.auth.user.id, query);
  }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateIntroductionDto) {
    return this.introductions.create(request.auth.user.id, input);
  }

  @Post(':id/accept')
  accept(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.introductions.respond(request.auth.user.id, id, true);
  }

  @Post(':id/decline')
  decline(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.introductions.respond(request.auth.user.id, id, false);
  }
}
