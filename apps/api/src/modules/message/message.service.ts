import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { MessageCategory } from '@prisma/client';
import type { SendMessageDto, UpdateMessagePreferenceDto } from './message.dtos.js';
import { MessageGateway } from './message.gateway.js';

@Injectable()
export class MessageService {
  constructor(private readonly prisma: PrismaService, private readonly gateway: MessageGateway) {}

  async direct(userId: string, otherId: string) {
    const block = await this.prisma.userBlock.findFirst({ where: { OR: [{ blockerId: userId, blockedId: otherId }, { blockerId: otherId, blockedId: userId }] } });
    if (block) throw new ForbiddenException('无法向该用户发送私信');
    const connected = await this.prisma.connection.findFirst({ where: { status: { in: ['ACCEPTED', 'EXCHANGED'] }, OR: [{ requesterId: userId, recipientId: otherId }, { requesterId: otherId, recipientId: userId }] } });
    if (!connected) throw new ForbiddenException('建立连接后才能发起私信');
    const existing = await this.prisma.conversation.findFirst({ where: { type: 'DIRECT', AND: [{ participants: { some: { userId } } }, { participants: { some: { userId: otherId } } }] }, include: { participants: true } });
    if (existing && existing.participants.length === 2) return existing;
    return this.prisma.conversation.create({ data: { type: 'DIRECT', participants: { create: [{ userId }, { userId: otherId }] } } });
  }

  async listConversations(userId: string) {
    const memberships = await this.prisma.conversationParticipant.findMany({ where: { userId }, include: { conversation: { include: { participants: { include: { user: { include: { profile: { include: { company: true } } } } } }, messages: { orderBy: { createdAt: 'desc' } } } } }, orderBy: { conversation: { updatedAt: 'desc' } } });
    return { items: memberships.map((membership) => ({ id: membership.conversation.id, type: membership.conversation.type, participants: membership.conversation.participants.map(({ user }) => this.person(user)), lastMessage: membership.conversation.messages[0] ?? null, unreadCount: membership.conversation.messages.filter((message) => message.senderId !== userId && (!membership.lastReadAt || message.createdAt > membership.lastReadAt)).length })) };
  }

  async conversation(userId: string, id: string) {
    const conversation = await this.prisma.conversation.findUnique({ where: { id }, include: { participants: { include: { user: { include: { profile: { include: { company: true } } } } } }, messages: { include: { sender: { include: { profile: { include: { company: true } } } } }, orderBy: { createdAt: 'asc' } } } });
    if (!conversation) throw new NotFoundException('会话不存在');
    if (!conversation.participants.some(({ userId: id }) => id === userId)) throw new ForbiddenException('无权访问该会话');
    await this.prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId: id, userId } }, data: { lastReadAt: new Date() } });
    return { id: conversation.id, type: conversation.type, participants: conversation.participants.map(({ user }) => this.person(user)), messages: conversation.messages.map((message) => ({ ...message, sender: this.person(message.sender) })) };
  }

  async send(userId: string, id: string, input: SendMessageDto) {
    const member = await this.prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId: id, userId } } });
    if (!member) throw new ForbiddenException('无权在该会话中发送消息');
    const message = await this.prisma.message.create({ data: { conversationId: id, senderId: userId, content: input.content.trim() } });
    await this.prisma.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
    const participants = await this.prisma.conversationParticipant.findMany({ where: { conversationId: id }, select: { userId: true } });
    this.gateway.notify(participants.map(({ userId: participantId }) => participantId), message);
    return message;
  }

  async read(userId: string, conversationId: string) {
    const member = await this.prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId } } });
    if (!member) throw new ForbiddenException('无权访问该会话');
    return this.prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId, userId } }, data: { lastReadAt: new Date() } });
  }

  async summary(userId: string) {
    const { items } = await this.listConversations(userId);
    return { totalUnread: items.reduce((sum, item) => sum + item.unreadCount, 0), conversations: items.filter(({ unreadCount }) => unreadCount > 0).length };
  }

  async preferences(userId: string, input: UpdateMessagePreferenceDto) {
    return this.prisma.messagePreference.upsert({ where: { userId }, create: { userId, ...input }, update: input });
  }

  async center(userId: string, category: string) {
    const { items: conversations } = await this.listConversations(userId);
    const notices = await this.prisma.messageCenterItem.findMany({ where: { userId, ...(category !== 'ALL' ? { category: category as MessageCategory } : {}) }, orderBy: [{ important: 'desc' }, { createdAt: 'desc' }] });
    const noticeUnread = await this.prisma.messageCenterItem.count({ where: { userId, readAt: null } });
    const summary = await this.summary(userId);
    const counts = await this.prisma.messageCenterItem.groupBy({ by: ['category'], where: { userId, readAt: null }, _count: true });
    const unread = (key: MessageCategory) => counts.find(({ category: value }) => value === key)?._count ?? 0;
    const categories = [
      { key: 'ALL', label: '全部', unread: summary.totalUnread + noticeUnread },
      { key: 'INTERACTIONS', label: '互动', unread: unread('INTERACTIONS') },
      { key: 'CONTACTS', label: '联系人', unread: summary.totalUnread + unread('CONTACTS') },
      { key: 'OPPORTUNITIES', label: '合作机会', unread: unread('OPPORTUNITIES') },
      { key: 'SYSTEM', label: '系统通知', unread: unread('SYSTEM') },
    ];
    const conversationItems = category === 'ALL' || category === 'CONTACTS' ? conversations : [];
    return { categories, items: [...notices.map((item) => ({ ...item, kind: 'NOTIFICATION', unreadCount: item.readAt ? 0 : 1 })), ...conversationItems], totalUnread: summary.totalUnread + noticeUnread };
  }

  readCenterItem(userId: string, id: string) {
    return this.prisma.messageCenterItem.updateMany({ where: { id, userId }, data: { readAt: new Date() } });
  }

  readAll(userId: string, category?: MessageCategory) {
    return this.prisma.messageCenterItem.updateMany({ where: { userId, readAt: null, ...(category ? { category } : {}) }, data: { readAt: new Date() } });
  }

  clearRead(userId: string, category?: MessageCategory) {
    return this.prisma.messageCenterItem.deleteMany({ where: { userId, readAt: { not: null }, ...(category ? { category } : {}) } });
  }

  private person(user: { id: string; profile: { name: string | null; avatarUrl: string | null; jobTitle: string | null; company?: { name: string } | null } | null }) {
    return { id: user.id, name: user.profile?.name ?? '博派会用户', avatarUrl: user.profile?.avatarUrl, jobTitle: user.profile?.jobTitle, companyName: user.profile?.company?.name };
  }
}
