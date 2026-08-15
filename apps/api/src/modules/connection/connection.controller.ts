import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { ConnectionQueryDto, CreateConnectionDto } from './connection.dtos.js';
import { ConnectionService } from './connection.service.js';

@Controller('connections')
@UseGuards(AuthGuard)
export class ConnectionController {
  constructor(private readonly connections: ConnectionService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: ConnectionQueryDto) {
    return this.connections.list(request.auth.user.id, query);
  }

  @Get(':userId/status')
  status(@Req() request: AuthenticatedRequest, @Param('userId') userId: string) {
    return this.connections.status(request.auth.user.id, userId);
  }

  @Post(':userId')
  create(@Req() request: AuthenticatedRequest, @Param('userId') userId: string, @Body() input: CreateConnectionDto) {
    return this.connections.create(request.auth.user.id, userId, input);
  }

  @Delete(':userId')
  @HttpCode(204)
  withdraw(@Req() request: AuthenticatedRequest, @Param('userId') userId: string) {
    return this.connections.withdraw(request.auth.user.id, userId);
  }

  @Post(':userId/accept')
  accept(@Req() request: AuthenticatedRequest, @Param('userId') userId: string) {
    return this.connections.respond(request.auth.user.id, userId, true);
  }

  @Post(':userId/reject')
  reject(@Req() request: AuthenticatedRequest, @Param('userId') userId: string) {
    return this.connections.respond(request.auth.user.id, userId, false);
  }

  @Post(':userId/exchange-contact')
  exchange(@Req() request: AuthenticatedRequest, @Param('userId') userId: string) {
    return this.connections.exchange(request.auth.user.id, userId);
  }

  @Post(':userId/block')
  block(@Req() request: AuthenticatedRequest, @Param('userId') userId: string) {
    return this.connections.block(request.auth.user.id, userId);
  }
}
