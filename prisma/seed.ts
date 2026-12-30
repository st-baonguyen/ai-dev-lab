import { PrismaClient, Prisma } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter,
});

const userData = [
  {
    id: '00000000-0000-7000-8000-000000000001',
    name: 'Alice',
    email: 'alice@example.com',
  },
  {
    id: '00000000-0000-7000-8000-000000000002',
    name: 'Bob',
    email: 'bob@example.com',
  },
] satisfies Prisma.UserCreateInput[];

export async function main() {
  for (const { id, ...data } of userData) {
    await prisma.user.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  }
}

main().finally(() => prisma.$disconnect());
