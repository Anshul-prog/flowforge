/* eslint-disable no-console -- dev-only CLI check */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Lists public tables and prints row counts for the core models, as a quick
 * post-migration / post-seed sanity check (`pnpm db:check`). */
async function main(): Promise<void> {
  const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name`;
  console.log(`Tables (${tables.length}): ${tables.map((t) => t.table_name).join(', ')}`);
  console.log('Row counts:', {
    users: await prisma.user.count(),
    organizations: await prisma.organization.count(),
    orgMembers: await prisma.orgMember.count(),
    projects: await prisma.project.count(),
    workflows: await prisma.workflow.count(),
    workflowVersions: await prisma.workflowVersion.count(),
    triggers: await prisma.workflowTrigger.count(),
    credentials: await prisma.credential.count(),
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
