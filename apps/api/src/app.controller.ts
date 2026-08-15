import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth/auth.guard.js';import { Permissions,Roles,RolesGuard } from './auth/roles.guard.js';import { PrismaService } from './prisma/prisma.service.js';import { RequestMetrics } from './observability/request-metrics.interceptor.js';

@Controller()
export class AppController {
  constructor(private readonly prisma:PrismaService,private readonly metrics:RequestMetrics){}
  @Get('health')
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { service: 'bopaihui-api', status: 'ok', dependencies:{database:'ok'},uptimeSeconds:Math.floor(process.uptime()) };
  }
  @Get('health/metrics')@UseGuards(AuthGuard,RolesGuard)@Roles('ADMIN')@Permissions('SYSTEM_READ')operationalMetrics(){return this.metrics.snapshot()}
}
