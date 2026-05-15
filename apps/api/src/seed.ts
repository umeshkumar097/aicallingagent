import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding admin user...');

  const email = 'admin@aiclex.com';
  const password = 'admin123';
  const phone = '+919999999998';

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Admin user already exists. Skipping.');
    return;
  }

  const existingPhone = await prisma.user.findUnique({ where: { phone } });
  if (existingPhone) {
    console.log(`Phone ${phone} already in use. Skipping.`);
    return;
  }

  const org = await prisma.organization.create({
    data: {
      name: 'Aiclex Admin',
      companyName: 'Aiclex Business OS',
      email,
      phone,
    },
  });

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      phone,
      name: 'Super Admin',
      passwordHash,
      role: 'ADMIN',
      isActive: true,
      organizationId: org.id,
    },
  });

  await prisma.subscription.create({
    data: {
      organizationId: org.id,
      planType: 'ENTERPRISE',
      status: 'ACTIVE',
      aiMinutesLimit: 50000,
      whatsappMessagesLimit: 100000,
      teamMembersLimit: 1000,
      leadsLimit: 1000000,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.wallet.create({
    data: {
      organizationId: org.id,
      balance: 100000,
      autoRenew: true,
    },
  });

  console.log(`✅ Admin user created:`);
  console.log(`   Email:    ${email}`);
  console.log(`   Password: ${password}`);
  console.log(`   Role:     ADMIN`);
  console.log(`   Wallet:   ₹1,00,000`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
