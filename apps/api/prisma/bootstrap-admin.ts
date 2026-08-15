import { PrismaClient } from '@prisma/client';
import { randomUUID, scryptSync } from 'node:crypto';

const phone = process.env.ADMIN_BOOTSTRAP_PHONE?.trim();
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
const name = process.env.ADMIN_BOOTSTRAP_NAME?.trim() || '平台超级管理员';

if (!phone || !/^1\d{10}$/.test(phone)) throw new Error('请设置有效的 ADMIN_BOOTSTRAP_PHONE');
if (!password || password.length < 12) throw new Error('ADMIN_BOOTSTRAP_PASSWORD 至少需要 12 位');

const salt = randomUUID();
const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
const prisma = new PrismaClient();

try {
  const user = await prisma.user.upsert({
    where: { phone },
    create: {
      phone,
      passwordHash,
      roles: { create: [{ role: 'USER' }, { role: 'ADMIN' }] },
      profile: { create: { name, identityType: 'INDIVIDUAL', onboardingStep: 3 } },
    },
    update: { passwordHash, status: 'ACTIVE' },
  });
  await prisma.userRole.upsert({ where: { userId_role: { userId: user.id, role: 'ADMIN' } }, create: { userId: user.id, role: 'ADMIN' }, update: {} });
  await prisma.profile.upsert({ where: { userId: user.id }, create: { userId: user.id, name, identityType: 'INDIVIDUAL', onboardingStep: 3 }, update: { name } });
  await prisma.auditLog.create({ data: { actorId: user.id, action: 'SUPER_ADMIN_BOOTSTRAPPED', resource: 'USER', resourceId: user.id } });
  console.log(`超级管理员已就绪：${phone}`);
} finally {
  await prisma.$disconnect();
}
