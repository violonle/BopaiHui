import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AddClosedBetaParticipantsDto, CompleteUsabilityTaskDto, CreateClosedBetaCohortDto } from './closed-beta.dtos.js';

const taskTypes = ['FIND_PERSON', 'PUBLISH_NEED', 'SELECT_CONTACT'] as const;
const targets = {
  weeklyEffectiveConnectionRate: 0.3,
  connectionAcceptanceRate: 0.3,
  messageReplyRate: 0.4,
  opportunityResponseWithin24hRate: 0.4,
  userInvitationRate: 0.2,
  weekFourRetentionRate: 0.25,
} as const;

@Injectable()
export class ClosedBetaService {
  constructor(private readonly prisma: PrismaService) {}

  createCohort(actorId: string, input: CreateClosedBetaCohortDto) {
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException('封测结束时间必须晚于开始时间');
    if (input.phase === 'PILOT' && input.targetSize !== 30) throw new BadRequestException('种子封测目标人数必须为 30');
    if (input.phase === 'EXPANDED' && (input.targetSize < 100 || input.targetSize > 300)) throw new BadRequestException('扩大封测目标人数必须为 100 至 300');
    return this.prisma.closedBetaCohort.create({ data: { ...input, startsAt, endsAt, createdById: actorId } });
  }

  async listCohorts() {
    const items = await this.prisma.closedBetaCohort.findMany({
      include: { _count: { select: { participants: true } } },
      orderBy: { startsAt: 'desc' },
    });
    return { items: items.map(({ _count, ...item }) => ({ ...item, participantCount: _count.participants })) };
  }

  async addParticipants(cohortId: string, input: AddClosedBetaParticipantsDto) {
    const cohort = await this.prisma.closedBetaCohort.findUnique({ where: { id: cohortId }, include: { _count: { select: { participants: true } } } });
    if (!cohort) throw new NotFoundException('封测批次不存在');
    const userIds = [...new Set(input.userIds)];
    const existingUsers = await this.prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true } });
    if (existingUsers.length !== userIds.length) throw new BadRequestException('存在无效参与者');
    const existingParticipants = await this.prisma.closedBetaParticipant.findMany({ where: { cohortId, userId: { in: userIds } }, select: { userId: true } });
    const existingParticipantIds = new Set(existingParticipants.map(({ userId }) => userId));
    if (cohort._count.participants + userIds.filter((userId) => !existingParticipantIds.has(userId)).length > cohort.targetSize) throw new BadRequestException('参与者数量超过封测批次目标');
    let added = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const userId of userIds) {
        const existing = await tx.closedBetaParticipant.findUnique({ where: { cohortId_userId: { cohortId, userId } } });
        if (existing) continue;
        await tx.closedBetaParticipant.create({ data: { cohortId, userId } });
        await tx.usabilityTaskAssignment.createMany({ data: taskTypes.map((type) => ({ cohortId, userId, type })) });
        added++;
      }
      if (added) await tx.closedBetaCohort.update({ where: { id: cohortId }, data: { status: 'ACTIVE' } });
    });
    return { added, assignedTasks: added * taskTypes.length };
  }

  async myTasks(userId: string) {
    const items = await this.prisma.usabilityTaskAssignment.findMany({ where: { userId, participant: { consentedAt: { not: null }, withdrawnAt: null } }, include: { participant: { include: { cohort: { select: { name: true, startsAt: true, endsAt: true } } } } }, orderBy: [{ createdAt: 'asc' }, { type: 'asc' }] });
    return { items: items.map(({ participant, ...item }) => ({ ...item, cohort: participant.cohort })) };
  }

  async consent(userId: string, cohortId: string, consent: string) {
    if (consent !== 'AGREE') throw new BadRequestException('必须明确同意封测研究说明');
    const participant = await this.prisma.closedBetaParticipant.findUnique({ where: { cohortId_userId: { cohortId, userId } } });
    if (!participant) throw new NotFoundException('封测参与记录不存在');
    return this.prisma.closedBetaParticipant.update({ where: { cohortId_userId: { cohortId, userId } }, data: { consentedAt: new Date(), withdrawnAt: null } });
  }

  async withdraw(userId: string, cohortId: string) {
    const participant = await this.prisma.closedBetaParticipant.findUnique({ where: { cohortId_userId: { cohortId, userId } } });
    if (!participant) throw new NotFoundException('封测参与记录不存在');
    return this.prisma.closedBetaParticipant.update({ where: { cohortId_userId: { cohortId, userId } }, data: { withdrawnAt: new Date() } });
  }

  async startTask(userId: string, id: string) {
    const task = await this.ownedTask(userId, id);
    if (task.status !== 'ASSIGNED') throw new ConflictException('任务无法开始');
    return this.prisma.usabilityTaskAssignment.update({ where: { id }, data: { status: 'STARTED', startedAt: new Date() } });
  }

  async completeTask(userId: string, roles: string[], id: string, input: CompleteUsabilityTaskDto) {
    if (roles.includes('ADMIN')) throw new ForbiddenException('管理员不能代填参与者任务');
    const task = await this.ownedTask(userId, id);
    if (task.status !== 'STARTED') throw new ConflictException('任务必须先开始');
    if (task.type === 'FIND_PERSON' && !input.searchTerms?.length) throw new BadRequestException('找人任务必须记录搜索词');
    if (task.type === 'SELECT_CONTACT' && input.explanationRating == null) throw new BadRequestException('选择联系人任务必须记录匹配解释理解度');
    if (!input.resultObjectId) throw new BadRequestException('封测任务必须记录结果对象');
    return this.prisma.usabilityTaskAssignment.update({ where: { id }, data: {
      status: 'COMPLETED', completedAt: new Date(), durationSeconds: input.durationSeconds,
      searchTerms: input.searchTerms ?? [], explanationRating: input.explanationRating, resultObjectId: input.resultObjectId,
    } });
  }

  async report(cohortId: string) {
    const cohort = await this.prisma.closedBetaCohort.findUnique({ where: { id: cohortId }, include: { participants: { where: { consentedAt: { not: null }, withdrawnAt: null }, select: { userId: true } } } });
    if (!cohort) throw new NotFoundException('封测批次不存在');
    const tasks = await this.prisma.usabilityTaskAssignment.findMany({ where: { cohortId, participant: { consentedAt: { not: null }, withdrawnAt: null } }, orderBy: { completedAt: 'asc' } });
    const completed = tasks.filter((task) => task.status === 'COMPLETED');
    const durations = completed.flatMap((task) => task.durationSeconds == null ? [] : [task.durationSeconds]).sort((a, b) => a - b);
    const ratings = completed.flatMap((task) => task.explanationRating == null ? [] : [task.explanationRating]);
    const median = durations.length ? durations[Math.floor((durations.length - 1) / 2)] : null;
    const userIds = cohort.participants.map(({ userId }) => userId);
    return {
      cohort: { id: cohort.id, name: cohort.name, phase: cohort.phase, targetSize: cohort.targetSize, startsAt: cohort.startsAt, endsAt: cohort.endsAt },
      usability: {
        participants: userIds.length,
        assignments: tasks.length,
        completed: completed.length,
        completionRate: tasks.length ? completed.length / tasks.length : 0,
        medianDurationSeconds: median,
        searchTerms: this.termCounts(completed.flatMap((task) => task.searchTerms)),
        explanationUnderstandingRate: ratings.length ? ratings.filter((rating) => rating >= 4).length / ratings.length : null,
        byTask: taskTypes.map((type) => {
          const assigned = tasks.filter((task) => task.type === type);
          const done = assigned.filter((task) => task.status === 'COMPLETED');
          return { type, assigned: assigned.length, completed: done.length, completionRate: assigned.length ? done.length / assigned.length : 0 };
        }),
      },
      decisionGate: await this.decisionGate(userIds, cohort.startsAt, cohort.endsAt),
    };
  }

  private async decisionGate(userIds: string[], startsAt: Date, endsAt: Date) {
    if (!userIds.length) return Object.fromEntries(Object.entries(targets).map(([key, target]) => [key, this.metric(target, null, 0, 0)]));
    const firstWeekEndsAt = new Date(Math.min(endsAt.getTime(), startsAt.getTime() + 7 * 86400000));
    const [connections, conversations, opportunities, invitations, events] = await Promise.all([
      this.prisma.connection.findMany({ where: { requesterId: { in: userIds }, createdAt: { gte: startsAt, lte: endsAt } } }),
      this.prisma.conversation.findMany({
        where: { createdAt: { gte: startsAt, lte: endsAt }, participants: { some: { userId: { in: userIds } } } },
        select: { id: true, messages: { select: { senderId: true, createdAt: true }, orderBy: { createdAt: 'asc' } } },
      }),
      this.prisma.opportunity.findMany({ where: { authorId: { in: userIds }, publishedAt: { gte: startsAt, lte: endsAt } }, select: { id: true, authorId: true, publishedAt: true, crmRecords: { select: { ownerId: true, createdAt: true } } } }),
      this.prisma.invitation.findMany({ where: { createdById: { in: userIds }, createdAt: { gte: startsAt, lte: endsAt } }, include: { attributions: true } }),
      this.prisma.analyticsEvent.findMany({ where: { userId: { in: userIds }, createdAt: { gte: startsAt, lte: endsAt } }, select: { userId: true, createdAt: true, name: true } }),
    ]);
    const accepted = connections.filter((row) => row.status === 'ACCEPTED' || row.status === 'EXCHANGED');
    const weeklyActiveUsers = new Set(events.filter((event) => event.createdAt < firstWeekEndsAt).map((event) => event.userId));
    const effectiveUsers = new Set(accepted.filter((row) => row.createdAt < firstWeekEndsAt && weeklyActiveUsers.has(row.requesterId)).map((row) => row.requesterId));
    const initiatedConversations = conversations.filter((conversation) => conversation.messages[0] && userIds.includes(conversation.messages[0].senderId));
    const repliedConversations = initiatedConversations.filter((conversation) => conversation.messages.slice(1).some((message) => message.senderId !== conversation.messages[0].senderId));
    const opportunityResponses = opportunities.filter((opportunity) => opportunity.publishedAt && opportunity.crmRecords.some((record) => record.ownerId !== opportunity.authorId && record.createdAt >= opportunity.publishedAt! && record.createdAt.getTime() - opportunity.publishedAt!.getTime() <= 86400000));
    const inviteUsers = new Set(invitations.filter((invitation) => invitation.attributions.length).map((invitation) => invitation.createdById));
    const fourWeeksElapsed = Date.now() >= startsAt.getTime() + 28 * 86400000;
    const retainedUsers = new Set(events.filter((event) => event.createdAt >= new Date(startsAt.getTime() + 21 * 86400000) && event.createdAt < new Date(startsAt.getTime() + 28 * 86400000)).map((event) => event.userId));
    return {
      weeklyEffectiveConnectionRate: this.metric(targets.weeklyEffectiveConnectionRate, weeklyActiveUsers.size >= 30 ? effectiveUsers.size / weeklyActiveUsers.size : null, effectiveUsers.size, weeklyActiveUsers.size, true),
      connectionAcceptanceRate: this.metric(targets.connectionAcceptanceRate, connections.length >= 10 ? accepted.length / connections.length : null, accepted.length, connections.length),
      messageReplyRate: this.metric(targets.messageReplyRate, initiatedConversations.length >= 10 ? repliedConversations.length / initiatedConversations.length : null, repliedConversations.length, initiatedConversations.length),
      opportunityResponseWithin24hRate: this.metric(targets.opportunityResponseWithin24hRate, opportunities.length >= 10 ? opportunityResponses.length / opportunities.length : null, opportunityResponses.length, opportunities.length),
      userInvitationRate: this.metric(targets.userInvitationRate, userIds.length >= 30 ? inviteUsers.size / userIds.length : null, inviteUsers.size, userIds.length),
      weekFourRetentionRate: this.metric(targets.weekFourRetentionRate, fourWeeksElapsed && userIds.length >= 30 ? retainedUsers.size / userIds.length : null, retainedUsers.size, userIds.length),
    };
  }

  private metric(target: number, value: number | null, numerator: number, denominator: number, inclusive = false) {
    return { target, value, numerator, denominator, status: value == null ? 'INSUFFICIENT_DATA' : (inclusive ? value >= target : value > target) ? 'PASSED' : 'FAILED' };
  }

  private termCounts(terms: string[]) {
    const counts = new Map<string, number>();
    for (const term of terms) counts.set(term, (counts.get(term) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([term, count]) => ({ term, count }));
  }

  private async ownedTask(userId: string, id: string) {
    const task = await this.prisma.usabilityTaskAssignment.findUnique({ where: { id }, include: { participant: true } });
    if (!task || task.userId !== userId || !task.participant.consentedAt || task.participant.withdrawnAt) throw new NotFoundException('任务不存在');
    return task;
  }
}
