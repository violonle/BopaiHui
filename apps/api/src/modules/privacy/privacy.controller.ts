import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { UpdatePrivacyDto } from './privacy.dtos.js';
import { PrivacyService } from './privacy.service.js';

@Controller('privacy/me') @UseGuards(AuthGuard)
export class PrivacyController {
  constructor(private readonly privacy: PrivacyService) {}
  @Get() get(@Req() request: AuthenticatedRequest) { return this.privacy.get(request.auth.user.id); }
  @Put() update(@Req() request: AuthenticatedRequest, @Body() input: UpdatePrivacyDto) { return this.privacy.update(request.auth.user.id, input); }
}
