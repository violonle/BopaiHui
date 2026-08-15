import { Body, Controller, Get, Post, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { CompleteProfileDto, UpdateIdentityDto, UpdatePreferencesDto } from './profile.dtos.js';
import { ProfileService } from './profile.service.js';

@Controller('profile')
@UseGuards(AuthGuard)
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Get('me')
  getCurrent(@Req() request: AuthenticatedRequest) {
    return this.profiles.getCurrent(request.auth.user.id);
  }

  @Get('me/overview')
  getOverview(@Req() request: AuthenticatedRequest) {
    return this.profiles.getOverview(request.auth.user.id);
  }

  @Put('me/identity')
  updateIdentity(@Req() request: AuthenticatedRequest, @Body() input: UpdateIdentityDto) {
    return this.profiles.updateIdentity(request.auth.user.id, input);
  }

  @Put('me/complete')
  complete(@Req() request: AuthenticatedRequest, @Body() input: CompleteProfileDto) {
    return this.profiles.complete(request.auth.user.id, input);
  }

  @Get('me/preferences')
  getPreferences(@Req() request: AuthenticatedRequest) {
    return this.profiles.getPreferences(request.auth.user.id);
  }

  @Put('me/preferences')
  updatePreferences(@Req() request: AuthenticatedRequest, @Body() input: UpdatePreferencesDto) {
    return this.profiles.updatePreferences(request.auth.user.id, input);
  }

  @Post('me/preferences/skip')
  skipPreferences(@Req() request: AuthenticatedRequest) {
    return this.profiles.skipPreferences(request.auth.user.id);
  }
}
