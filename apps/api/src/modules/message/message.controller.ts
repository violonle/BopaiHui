import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { BulkMessageActionDto, CreateDirectConversationDto, SendMessageDto, UpdateMessagePreferenceDto } from './message.dtos.js';
import { MessageService } from './message.service.js';

@Controller('messages')
@UseGuards(AuthGuard)
export class MessageController {
  constructor(private readonly messages: MessageService) {}

  @Get('conversations')
  list(@Req() request: AuthenticatedRequest) { return this.messages.listConversations(request.auth.user.id); }

  @Post('conversations/direct')
  direct(@Req() request: AuthenticatedRequest, @Body() input: CreateDirectConversationDto) { return this.messages.direct(request.auth.user.id, input.userId); }

  @Get('summary')
  summary(@Req() request: AuthenticatedRequest) { return this.messages.summary(request.auth.user.id); }

  @Get('center')
  center(@Req() request: AuthenticatedRequest, @Query('category') category = 'ALL') { return this.messages.center(request.auth.user.id, category); }

  @Put('preferences')
  preferences(@Req() request: AuthenticatedRequest, @Body() input: UpdateMessagePreferenceDto) { return this.messages.preferences(request.auth.user.id, input); }

  @Post('conversations/:id/read')
  read(@Req() request: AuthenticatedRequest, @Param('id') id: string) { return this.messages.read(request.auth.user.id, id); }

  @Post('center/read-all')
  readAll(@Req() request: AuthenticatedRequest, @Body() input: BulkMessageActionDto) { return this.messages.readAll(request.auth.user.id, input.category); }

  @Post('center/clear-read')
  clearRead(@Req() request: AuthenticatedRequest, @Body() input: BulkMessageActionDto) { return this.messages.clearRead(request.auth.user.id, input.category); }

  @Post('center/:id/read')
  readCenterItem(@Req() request: AuthenticatedRequest, @Param('id') id: string) { return this.messages.readCenterItem(request.auth.user.id, id); }

  @Get('conversations/:id')
  conversation(@Req() request: AuthenticatedRequest, @Param('id') id: string) { return this.messages.conversation(request.auth.user.id, id); }

  @Post('conversations/:id')
  send(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: SendMessageDto) { return this.messages.send(request.auth.user.id, id, input); }
}
