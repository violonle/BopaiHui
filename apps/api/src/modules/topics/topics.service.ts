import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateTopicDto, CreateTopicReplyDto } from './topics.dtos.js';

@Injectable()
export class TopicsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const topics = await this.prisma.topic.findMany({ orderBy: { updatedAt: 'desc' }, include: { _count: { select: { replies: true } } } });
    return { items: topics.map((topic) => ({ id: topic.id, slug: topic.slug, title: topic.title, type: topic.type, description: topic.description, tags: topic.tags, replyCount: topic._count.replies, actionUrl: `/topics/${topic.slug}` })) };
  }

  async create(authorId: string, input: CreateTopicDto) {
    const title = input.title.trim();
    const slug = `topic-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return this.prisma.topic.create({ data: { slug, title, type: '行业讨论', description: input.description.trim(), tags: (input.tags ?? []).map((tag) => tag.trim()).filter(Boolean).slice(0, 8), createdById: authorId }, select: { id: true, slug: true, title: true, type: true, description: true, tags: true, createdAt: true, updatedAt: true } });
  }

  async detail(slug: string) {
    const topic = await this.prisma.topic.findUnique({ where: { slug }, include: { replies: { orderBy: { createdAt: 'asc' }, include: { author: { include: { profile: { include: { company: true } } } } } }, _count: { select: { replies: true } } } });
    if (!topic) throw new NotFoundException('话题不存在');
    const keyword = topic.tags[0] ?? topic.title;
    return { id: topic.slug, slug: topic.slug, title: topic.title, type: topic.type, description: topic.description, tags: topic.tags, replyCount: topic._count.replies, actions: [{ label: '寻找相关人才', actionUrl: `/discover?q=${keyword}` }, { label: '查看合作机会', actionUrl: `/opportunities?query=${keyword}` }], replies: topic.replies.map((reply) => ({ id: reply.id, authorId: reply.authorId, name: reply.author.profile?.name ?? '博派会用户', jobTitle: reply.author.profile?.jobTitle, company: reply.author.profile?.company?.name, content: reply.content, createdAt: reply.createdAt.toISOString() })) };
  }

  async reply(slug: string, authorId: string, input: CreateTopicReplyDto) {
    const topic = await this.prisma.topic.findUnique({ where: { slug }, select: { id: true } });
    if (!topic) throw new NotFoundException('话题不存在');
    const reply = await this.prisma.topicReply.create({ data: { topicId: topic.id, authorId, content: input.content.trim() }, include: { author: { include: { profile: { include: { company: true } } } } } });
    return { id: reply.id, authorId: reply.authorId, name: reply.author.profile?.name ?? '博派会用户', jobTitle: reply.author.profile?.jobTitle, company: reply.author.profile?.company?.name, content: reply.content, createdAt: reply.createdAt.toISOString() };
  }
}
