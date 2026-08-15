import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { Permissions, Roles, RolesGuard } from '../../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { AddClosedBetaParticipantsDto, CompleteUsabilityTaskDto, ConsentClosedBetaDto, CreateClosedBetaCohortDto } from './closed-beta.dtos.js';
import { ClosedBetaService } from './closed-beta.service.js';

@Controller('closed-beta')
@UseGuards(AuthGuard)
export class ClosedBetaController {
  constructor(private readonly closedBeta: ClosedBetaService) {}

  @Post('cohorts')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Permissions('GROWTH_MANAGE')
  createCohort(@Req() request: AuthenticatedRequest, @Body() input: CreateClosedBetaCohortDto) {
    return this.closedBeta.createCohort(request.auth.user.id, input);
  }

  @Get('cohorts')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Permissions('GROWTH_MANAGE')
  listCohorts() {
    return this.closedBeta.listCohorts();
  }

  @Post('cohorts/:id/participants')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Permissions('GROWTH_MANAGE')
  addParticipants(@Param('id') id: string, @Body() input: AddClosedBetaParticipantsDto) {
    return this.closedBeta.addParticipants(id, input);
  }

  @Get('cohorts/:id/report')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Permissions('GROWTH_MANAGE')
  report(@Param('id') id: string) {
    return this.closedBeta.report(id);
  }

  @Get('me/tasks')
  myTasks(@Req() request: AuthenticatedRequest) {
    return this.closedBeta.myTasks(request.auth.user.id);
  }

  @Post('cohorts/:id/consent')
  consent(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: ConsentClosedBetaDto) {
    return this.closedBeta.consent(request.auth.user.id, id, input.consent);
  }

  @Post('cohorts/:id/withdraw')
  withdraw(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.closedBeta.withdraw(request.auth.user.id, id);
  }

  @Post('tasks/:id/start')
  startTask(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.closedBeta.startTask(request.auth.user.id, id);
  }

  @Post('tasks/:id/complete')
  completeTask(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() input: CompleteUsabilityTaskDto) {
    return this.closedBeta.completeTask(request.auth.user.id, request.auth.user.roles, id, input);
  }
}
