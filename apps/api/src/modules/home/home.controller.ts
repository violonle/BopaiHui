import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { getOptionalAuthUser } from '../../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth.types.js';
import { AuthService } from '../../auth/auth.service.js';
import { HomeFeedQueryDto } from './home.dtos.js';
import { HomeService } from './home.service.js';
import { TopicsService } from '../topics/topics.service.js';

@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService, private readonly auth: AuthService, private readonly topics: TopicsService) {}

  @Get()
  async aggregate(@Req() request: AuthenticatedRequest) {
    const user = await getOptionalAuthUser(request, this.auth);
    return this.homeService.aggregate(user?.id);
  }

  @Get('feed')
  async feed(@Req() request: AuthenticatedRequest, @Query() query: HomeFeedQueryDto) {
    const user = await getOptionalAuthUser(request, this.auth);
    return this.homeService.feed(user?.id, query.type);
  }

  @Get('topics/:id')
  topic(@Param('id') id: string) { return this.topics.detail(id); }
}
