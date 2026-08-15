import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { CreateTopicDto, CreateTopicReplyDto } from './topics.dtos.js';
import { TopicsService } from './topics.service.js';

@Controller('topics')
export class TopicsController {
  constructor(private readonly topics: TopicsService) {}

  @Get()
  list() { return this.topics.list(); }

  @Post()
  @UseGuards(AuthGuard)
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateTopicDto) { return this.topics.create(request.auth.user.id, input); }

  @Get(':slug')
  detail(@Param('slug') slug: string) { return this.topics.detail(slug); }

  @Post(':slug/replies')
  @UseGuards(AuthGuard)
  reply(@Req() request: AuthenticatedRequest, @Param('slug') slug: string, @Body() input: CreateTopicReplyDto) { return this.topics.reply(slug, request.auth.user.id, input); }
}
