/* eslint-disable no-console -- this is a dev-only CLI seeder, not app runtime */
import { OrgRole, Plan, PrismaClient, TriggerType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { encryptJson } from './crypto';

const prisma = new PrismaClient();

const DEMO = {
  orgSlug: 'acme-inc',
  orgName: 'Acme Inc',
  ownerEmail: 'owner@flowforge.dev',
  builderEmail: 'builder@flowforge.dev',
  password: 'Password123!',
  projectName: 'Onboarding',
  workflowName: 'Welcome: Notify Slack on new user',
  credentialName: 'Demo Slack',
};

/**
 * A minimal but valid 3-node workflow definition (manual trigger -> HTTP
 * request -> Slack message) stored as the first WorkflowVersion. Matches the
 * WorkflowDefinition shape in @flowforge/types.
 */
const sampleDefinition = {
  nodes: [
    {
      id: 'trigger',
      type: 'manual-trigger',
      position: { x: 0, y: 160 },
      data: { label: 'Manual Trigger', config: {} },
    },
    {
      id: 'http',
      type: 'http-request',
      position: { x: 280, y: 160 },
      data: {
        label: 'Fetch User',
        config: { method: 'GET', url: 'https://api.example.com/users/1' },
      },
    },
    {
      id: 'notify',
      type: 'slack-message',
      position: { x: 560, y: 160 },
      data: {
        label: 'Notify #general',
        config: { channel: '#general', text: 'New user: {{ $json.name }}' },
      },
    },
  ],
  edges: [
    { id: 'e1', source: 'trigger', target: 'http', sourceHandle: 'main', targetHandle: 'main' },
    { id: 'e2', source: 'http', target: 'notify', sourceHandle: 'main', targetHandle: 'main' },
  ],
  settings: { timezone: 'UTC', saveExecutionData: true, maxExecutionTimeMs: 300_000 },
};

/**
 * Seeds a demo organization with an owner, a builder teammate, a project, an
 * encrypted credential, and a sample workflow + version + trigger. Safe to run
 * repeatedly: users/org/memberships are upserted and the demo workflow and
 * credential are cleared and recreated.
 */
async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO.password, 12);

  const owner = await prisma.user.upsert({
    where: { email: DEMO.ownerEmail },
    update: {},
    create: { email: DEMO.ownerEmail, name: 'Ava Owner', passwordHash, emailVerified: true },
  });

  const builder = await prisma.user.upsert({
    where: { email: DEMO.builderEmail },
    update: {},
    create: { email: DEMO.builderEmail, name: 'Ben Builder', passwordHash, emailVerified: true },
  });

  const org = await prisma.organization.upsert({
    where: { slug: DEMO.orgSlug },
    update: {},
    create: { name: DEMO.orgName, slug: DEMO.orgSlug, ownerId: owner.id, plan: Plan.PRO },
  });

  await prisma.orgMember.upsert({
    where: { orgId_userId: { orgId: org.id, userId: owner.id } },
    update: { role: OrgRole.OWNER },
    create: { orgId: org.id, userId: owner.id, role: OrgRole.OWNER },
  });
  await prisma.orgMember.upsert({
    where: { orgId_userId: { orgId: org.id, userId: builder.id } },
    update: { role: OrgRole.BUILDER },
    create: { orgId: org.id, userId: builder.id, role: OrgRole.BUILDER },
  });

  let project = await prisma.project.findFirst({
    where: { orgId: org.id, name: DEMO.projectName },
  });
  if (!project) {
    project = await prisma.project.create({
      data: { orgId: org.id, name: DEMO.projectName, color: '#6366f1' },
    });
  }

  // Recreate the demo credential (encrypted at rest with AES-256-GCM).
  await prisma.credential.deleteMany({ where: { orgId: org.id, name: DEMO.credentialName } });
  await prisma.credential.create({
    data: {
      orgId: org.id,
      name: DEMO.credentialName,
      type: 'oauth2',
      nodeType: 'slack',
      dataEnc: encryptJson({ accessToken: 'xoxb-demo-not-a-real-token', scope: 'chat:write' }),
    },
  });

  // Recreate the demo workflow (cascades to its versions and triggers).
  await prisma.workflow.deleteMany({ where: { orgId: org.id, name: DEMO.workflowName } });
  const workflow = await prisma.workflow.create({
    data: {
      orgId: org.id,
      projectId: project.id,
      creatorId: owner.id,
      name: DEMO.workflowName,
      description: 'When triggered, fetch a user and post a Slack notification.',
      tags: ['demo', 'onboarding'],
    },
  });
  const version = await prisma.workflowVersion.create({
    data: {
      workflowId: workflow.id,
      version: 1,
      definition: sampleDefinition,
      changelog: 'Initial version (seed).',
      createdById: owner.id,
    },
  });
  await prisma.workflow.update({
    where: { id: workflow.id },
    data: { activeVersionId: version.id },
  });
  await prisma.workflowTrigger.create({
    data: { workflowId: workflow.id, type: TriggerType.MANUAL, config: {}, isActive: true },
  });

  console.log('✅ Seed complete:');
  console.log(`   Organization: ${org.name} (${org.slug})`);
  console.log(`   Login:        ${DEMO.ownerEmail} / ${DEMO.password}`);
  console.log(`   Teammate:     ${DEMO.builderEmail} / ${DEMO.password}`);
  console.log(`   Workflow:     ${workflow.name}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Seed failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
