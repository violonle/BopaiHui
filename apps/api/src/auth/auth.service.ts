import {
  ConflictException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, randomInt, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { AuthSessionResponse, RequestCodeResponse } from '@bopaihui/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedRequest, AuthUser } from './auth.types.js';
import type { SetAccountDto } from './auth.dtos.js';

const CODE_TTL_MS = 5 * 60 * 1000;
const CODE_RETRY_MS = 60 * 1000;
const ACCESS_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async requestCode(phone: string): Promise<RequestCodeResponse> {
    const latest = await this.prisma.verificationCode.findFirst({
      where: { phone },
      orderBy: { requestedAt: 'desc' },
    });
    if (latest && Date.now() - latest.requestedAt.getTime() < CODE_RETRY_MS) {
      throw new HttpException('请稍后再获取验证码', HttpStatus.TOO_MANY_REQUESTS);
    }
    const code = process.env.SMS_FIXED_CODE || String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + CODE_TTL_MS);
    await this.prisma.verificationCode.create({
      data: { phone, codeHash: this.hash(code), expiresAt },
    });
    return { expiresAt: expiresAt.toISOString(), retryAfterSeconds: 60 };
  }

  requestEmailCode(email: string): Promise<RequestCodeResponse> {
    return this.requestCode(this.emailKey(email));
  }

  requestIdentifierCode(identifier: string): Promise<RequestCodeResponse> {
    return this.requestCode(this.identifierKey(identifier));
  }

  async login(phone: string, code: string) {
    await this.consumeCode(phone, code);
    const user = await this.prisma.user.upsert({
      where: { phone },
      create: { phone, roles: { create: { role: 'USER' } } },
      update: {},
      include: { roles: true },
    });
    return this.issueSession({ id: user.id, phone: user.phone, email: user.email, roles: user.roles.map(({ role }) => role) }, user.passwordHash);
  }

  async registerPhone(phone: string, code: string) {
    await this.consumeCode(phone, code);
    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing) throw new ConflictException('账号已存在，请直接登录');
    const user = await this.prisma.$transaction(async (tx) => {
      return tx.user.upsert({
        where: { phone },
        create: { phone, roles: { create: { role: 'USER' } } },
        update: {},
        include: { roles: true },
      });
    });
    return this.issueSession({
      id: user.id,
      phone: user.phone,
      email: user.email,
      roles: user.roles.map(({ role }) => role),
    }, user.passwordHash);
  }

  emailLogin(email: string, code: string) {
    const normalizedEmail = email.trim().toLowerCase();
    return this.login(this.emailKey(normalizedEmail), code).then(async (session) => {
      await this.prisma.user.update({ where: { phone: this.emailKey(normalizedEmail) }, data: { email: normalizedEmail } });
      return {
        ...session,
        response: { ...session.response, user: { ...session.response.user, email: normalizedEmail } },
      };
    });
  }

  async registerEmail(email: string, code: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const key = this.emailKey(normalizedEmail);
    await this.consumeCode(key, code);
    const existing = await this.prisma.user.findFirst({ where: { OR: [{ email: normalizedEmail }, { phone: key }] } });
    if (existing) throw new ConflictException('账号已存在，请直接登录');
    const user = await this.prisma.user.create({ data: { phone: key, email: normalizedEmail, roles: { create: { role: 'USER' } } }, include: { roles: true } });
    return this.issueSession({ id: user.id, phone: user.phone, email: user.email, roles: user.roles.map(({ role }) => role) }, user.passwordHash);
  }

  async codeLogin(identifier: string, code: string) {
    const normalized = identifier.trim().toLowerCase();
    const key = this.identifierKey(identifier);
    await this.consumeCode(key, code);
    const existing = await this.prisma.user.findFirst({ where: { OR: [{ phone: key }, { email: normalized }] }, include: { roles: true } });
    const user = existing ?? await this.prisma.user.create({
      data: {
        phone: key,
        email: normalized.includes('@') ? normalized : null,
        roles: { create: { role: 'USER' } },
      },
      include: { roles: true },
    });
    return this.issueSession({ id: user.id, phone: user.phone, email: user.email, roles: user.roles.map(({ role }) => role) }, user.passwordHash);
  }

  async registerIdentifier(identifier: string, code: string) {
    const normalized = identifier.trim().toLowerCase();
    if (/^[A-Za-z0-9]{3,30}$/.test(normalized) && !/^1\d{10}$/.test(normalized) && !normalized.includes('@')) {
      throw new BadRequestException('注册仅支持手机号或邮箱');
    }
    const key = this.identifierKey(normalized);
    await this.consumeCode(key, code);
    const existing = await this.prisma.user.findFirst({ where: { OR: [{ phone: key }, { email: normalized }] } });
    if (existing) throw new ConflictException('账号已存在，请直接登录');
    const user = await this.prisma.user.create({ data: { phone: key, email: normalized.includes('@') ? normalized : null, roles: { create: { role: 'USER' } } }, include: { roles: true } });
    return this.issueSession({ id: user.id, phone: user.phone, email: user.email, roles: user.roles.map(({ role }) => role) }, user.passwordHash);
  }

  async passwordLogin(identifier: string, password: string) {
    const value = identifier.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({ where: { OR: [{ phone: value }, { email: value }, { profile: { is: { username: value } } }] }, include: { roles: true } });
    if (!user?.passwordHash || !this.matchesPassword(password, user.passwordHash)) throw new UnauthorizedException('账号或密码不正确');
    return this.issueSession({ id: user.id, phone: user.phone, email: user.email, roles: user.roles.map(({ role }) => role) }, user.passwordHash);
  }

  async setAccount(userId: string, input: SetAccountDto) {
    if (input.password !== input.confirmPassword) throw new BadRequestException('两次输入的密码不一致');
    const existing = await this.prisma.profile.findFirst({ where: { username: input.username, userId: { not: userId } } });
    if (existing) throw new ConflictException('用户名已被占用');
    const passwordHash = this.hashPassword(input.password);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      this.prisma.profile.upsert({ where: { userId }, create: { userId, username: input.username, onboardingStep: 2 }, update: { username: input.username, onboardingStep: 2 } }),
    ]);
    return { username: input.username, nextStep: '/onboarding/profile' };
  }

  async refresh(refreshToken: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshTokenHash: this.hash(refreshToken) },
      include: { user: { include: { roles: true } } },
    });
    if (
      !session ||
      session.revokedAt ||
      session.refreshExpiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException('刷新令牌无效或已过期');
    }
    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return this.issueSession({
      id: session.user.id,
      phone: session.user.phone,
      email: session.user.email,
      roles: session.user.roles.map(({ role }) => role),
    }, session.user.passwordHash);
  }

  async authenticate(accessToken: string): Promise<AuthenticatedRequest['auth']> {
    const session = await this.prisma.session.findUnique({
      where: { accessTokenHash: this.hash(accessToken) },
      include: { user: { include: { roles: true } } },
    });
    if (
      !session ||
      session.revokedAt ||
      session.accessExpiresAt.getTime() <= Date.now() ||
      session.user.status !== 'ACTIVE'
    ) {
      throw new UnauthorizedException();
    }
    return {
      sessionId: session.id,
      user: {
        id: session.user.id,
        phone: session.user.phone,
        email: session.user.email,
        roles: session.user.roles.map(({ role }) => role),
      },
    };
  }

  async logout(sessionId: string) {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueSession(user: AuthUser, passwordHash?: string | null): Promise<{
    response: AuthSessionResponse;
    accessToken: string;
    refreshToken: string;
  }> {
    const account = await this.prisma.user.findUnique({ where: { id: user.id }, select: { status: true } });
    if (!account || account.status !== 'ACTIVE') throw new ForbiddenException('账号已被停用');
    const accessToken = randomBytes(32).toString('base64url');
    const refreshToken = randomBytes(48).toString('base64url');
    const accessExpiresAt = new Date(Date.now() + ACCESS_TTL_MS);
    const refreshExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);
    const profile = await this.prisma.profile.findUnique({ where: { userId: user.id }, select: { username: true, onboardingStep: true } });
    await this.prisma.session.create({
      data: {
        userId: user.id,
        accessTokenHash: this.hash(accessToken),
        refreshTokenHash: this.hash(refreshToken),
        accessExpiresAt,
        refreshExpiresAt,
      },
    });
    return {
      accessToken,
      refreshToken,
      response: {
        accessTokenExpiresAt: accessExpiresAt.toISOString(),
        refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
        user,
        needsAccountSetup: !passwordHash || !profile?.username,
        needsProfileSetup: Boolean(passwordHash && profile?.username && (profile.onboardingStep ?? 1) < 3),
      },
    };
  }

  private hash(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private emailKey(email: string) {
    return `email:${email.trim().toLowerCase()}`;
  }

  private identifierKey(identifier: string) {
    const value = identifier.trim().toLowerCase();
    if (/^1\d{10}$/.test(value)) return value;
    if (/^\S+@\S+\.\S+$/.test(value)) return this.emailKey(value);
    throw new BadRequestException('请输入正确的手机号或邮箱');
  }

  private matchesHash(value: string, hash: string) {
    const expected = Buffer.from(hash, 'hex');
    const actual = Buffer.from(this.hash(value), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  private async consumeCode(key: string, code: string) {
    const challenge = await this.prisma.verificationCode.findFirst({ where: { phone: key, consumedAt: null }, orderBy: { requestedAt: 'desc' } });
    if (!challenge || challenge.expiresAt.getTime() <= Date.now() || !this.matchesHash(code, challenge.codeHash)) {
      if (challenge) await this.prisma.verificationCode.update({ where: { id: challenge.id }, data: { attempts: { increment: 1 } } });
      throw new UnauthorizedException('验证码无效或已过期');
    }
    await this.prisma.verificationCode.update({ where: { id: challenge.id }, data: { consumedAt: new Date() } });
  }

  private hashPassword(password: string) {
    const salt = randomUUID();
    return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  }

  private matchesPassword(password: string, stored: string) {
    const [salt, expected] = stored.split(':');
    if (!salt || !expected) return false;
    return timingSafeEqual(Buffer.from(expected, 'hex'), scryptSync(password, salt, 64));
  }
}
