import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateReportDto, ReportQueryDto, ResolveReportDto } from './moderation.dtos.js';

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}
  async block(userId: string, blockedId: string) {
    if (userId === blockedId) throw new ConflictException('不能屏蔽自己');
    if (!await this.prisma.user.findUnique({ where: { id: blockedId } })) throw new NotFoundException('用户不存在');
    return this.prisma.$transaction(async (tx) => {
      const block = await tx.userBlock.upsert({ where: { blockerId_blockedId: { blockerId: userId, blockedId } }, create: { blockerId: userId, blockedId }, update: {} });
      await tx.connection.updateMany({ where: { OR: [{ requesterId: userId, recipientId: blockedId }, { requesterId: blockedId, recipientId: userId }] }, data: { status: 'BLOCKED', respondedAt: new Date() } });
      return block;
    });
  }
  listBlocks(userId: string) { return this.prisma.userBlock.findMany({ where: { blockerId: userId }, include: { blocked: { include: { profile: true } } }, orderBy: { createdAt: 'desc' } }).then((items) => ({ items })); }
  async report(userId: string, input: CreateReportDto) {
    if (input.targetType === 'USER' && !await this.prisma.user.findUnique({ where: { id: input.targetId } })) throw new NotFoundException('举报对象不存在');
    if (input.targetType === 'COMPANY' && !await this.prisma.company.findUnique({ where: { id: input.targetId } })) throw new NotFoundException('举报对象不存在');
    if (input.targetType === 'OPPORTUNITY' && !await this.prisma.opportunity.findUnique({ where: { id: input.targetId } })) throw new NotFoundException('举报对象不存在');
    return this.prisma.report.create({ data: { reporterId: userId, ...input } });
  }
  listReports(query: ReportQueryDto) { return this.prisma.report.findMany({ where: query.status ? { status: query.status } : {}, include: { reporter: { include: { profile: true } } }, orderBy: { createdAt: 'desc' } }).then((items) => ({ items })); }
  async resolve(actorId: string, id: string, input: ResolveReportDto) {
    const item = await this.prisma.report.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('举报不存在');
    if (item.status === 'RESOLVED' || item.status === 'DISMISSED') throw new ConflictException('该举报已处理');
    return this.prisma.$transaction(async (tx) => {
      if (input.action === 'CONTENT_REMOVED' && item.targetType === 'OPPORTUNITY') await tx.opportunity.update({ where: { id: item.targetId }, data: { removedAt: new Date() } });
      const report = await tx.report.update({ where: { id }, data: { status: input.status, action: input.action, resolutionNote: input.note, reviewedById: actorId, reviewedAt: new Date() } });
      await tx.auditLog.create({ data: { actorId, action: `REPORT_${input.status}`, resource: 'REPORT', resourceId: id, metadata: { action: input.action, note: input.note } } });
      return report;
    });
  }
}
