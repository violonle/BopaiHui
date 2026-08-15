import { Controller, Get, Query, Req } from '@nestjs/common';
import { getOptionalAuthUser } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { SearchQueryDto } from './search.dtos.js';
import { SearchService } from './search.service.js';
import { AuthService } from '../../auth/auth.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService, private readonly auth: AuthService) {}

  @Get()
  async search(@Req() request: AuthenticatedRequest, @Query() query: SearchQueryDto) {
    const user = await getOptionalAuthUser(request, this.auth);
    const viewerId = user?.id;
    return this.searchService.search(viewerId, query);
  }
}
