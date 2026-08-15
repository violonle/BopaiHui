import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { InitialMatchingQueryDto, MatchingFeedbackDto } from './matching.dtos.js';
import { MatchingService } from './matching.service.js';

@Controller('matching')
@UseGuards(AuthGuard)
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}

  @Get('initial')
  initial(@Req() request: AuthenticatedRequest, @Query() query: InitialMatchingQueryDto) {
    return this.matching.getInitial(request.auth.user.id, query);
  }

  @Post(':candidateId/feedback')
  feedback(
    @Req() request: AuthenticatedRequest,
    @Param('candidateId') candidateId: string,
    @Body() input: MatchingFeedbackDto,
  ) {
    return this.matching.recordFeedback(request.auth.user.id, candidateId, input);
  }
}
