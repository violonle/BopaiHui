import { Controller, Get, Param, Req } from '@nestjs/common';
import { getOptionalAuthUser } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { AuthService } from '../../auth/auth.service.js';
import { DirectoryService } from './directory.service.js';

@Controller()
export class DirectoryController {
  constructor(private readonly directory: DirectoryService, private readonly auth: AuthService) {}

  @Get('profiles/:id')
  async profile(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    const user = await getOptionalAuthUser(request, this.auth);
    return this.directory.profile(user?.id, id);
  }

  @Get('companies/:id')
  async company(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    const user = await getOptionalAuthUser(request, this.auth);
    return this.directory.company(user?.id, id);
  }
}
