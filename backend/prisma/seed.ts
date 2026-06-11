/**
 * Prisma seed — idempotent. Safe to run multiple times.
 *
 * Order:
 *  1. Roles + Permissions (system)
 *  2. Users + UserRole assignments
 *  3. Platforms
 *  4. SLA Policies (one per platform × priority = 20)
 *  5. Reply Templates
 *  6. Customers (~50)
 *  7. Mentions (~500) + a percentage promoted to Cases (~200)
 *  8. Sample notes + replies on a subset of cases
 *  9. System Settings
 */

import { PrismaClient, Prisma, CasePriority, CaseStatus, Sentiment, ReplyStatus, NotificationType, AttachmentType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

const SEED_PASSWORD = process.env.SEED_PASSWORD ?? 'ChangeMe!2026';
const BCRYPT_COST   = Number(process.env.BCRYPT_COST ?? 12);

// ----- Permission catalogue ------------------------------------------------
const PERMISSIONS: Array<{ code: string; resource: string; action: string; description: string }> = [
  // User / role / permission management
  { code: 'user:read',          resource: 'user',       action: 'read',    description: 'View users' },
  { code: 'user:create',        resource: 'user',       action: 'create',  description: 'Create users' },
  { code: 'user:update',        resource: 'user',       action: 'update',  description: 'Update users' },
  { code: 'user:delete',        resource: 'user',       action: 'delete',  description: 'Disable / delete users' },
  { code: 'user:reset_password',resource: 'user',       action: 'reset_password', description: 'Trigger user password reset' },
  { code: 'role:read',          resource: 'role',       action: 'read',    description: 'View roles' },
  { code: 'role:manage',        resource: 'role',       action: 'manage',  description: 'Create/update/delete roles and permissions' },
  { code: 'permission:read',    resource: 'permission', action: 'read',    description: 'View permissions catalogue' },

  // Customer / mention
  { code: 'customer:read',      resource: 'customer', action: 'read',   description: 'View customers' },
  { code: 'customer:update',    resource: 'customer', action: 'update', description: 'Edit customer profile' },
  { code: 'mention:read',       resource: 'mention',  action: 'read',   description: 'View mentions' },
  { code: 'mention:promote',    resource: 'mention',  action: 'promote',description: 'Promote a mention to a case' },

  // Cases
  { code: 'case:read',          resource: 'case', action: 'read',     description: 'View cases' },
  { code: 'case:update',        resource: 'case', action: 'update',   description: 'Update case fields' },
  { code: 'case:assign',        resource: 'case', action: 'assign',   description: 'Assign / reassign cases' },
  { code: 'case:escalate',      resource: 'case', action: 'escalate', description: 'Escalate cases' },
  { code: 'case:resolve',       resource: 'case', action: 'resolve',  description: 'Mark cases resolved' },
  { code: 'case:close',         resource: 'case', action: 'close',    description: 'Close cases' },
  { code: 'case:reopen',        resource: 'case', action: 'reopen',   description: 'Reopen resolved cases' },
  { code: 'case:bulk',          resource: 'case', action: 'bulk',     description: 'Run bulk actions on cases' },

  // Replies / notes / templates
  { code: 'note:create',        resource: 'note',     action: 'create',  description: 'Add notes to cases' },
  { code: 'reply:create',       resource: 'reply',    action: 'create',  description: 'Draft replies' },
  { code: 'reply:submit',       resource: 'reply',    action: 'submit',  description: 'Submit replies for approval' },
  { code: 'reply:approve',      resource: 'reply',    action: 'approve', description: 'Approve / reject replies' },
  { code: 'reply:publish',      resource: 'reply',    action: 'publish', description: 'Publish replies' },
  { code: 'template:read',      resource: 'template', action: 'read',    description: 'View reply templates' },
  { code: 'template:manage',    resource: 'template', action: 'manage',  description: 'Create/update/delete templates' },

  // SLA
  { code: 'sla:read',           resource: 'sla', action: 'read',   description: 'View SLA policies and events' },
  { code: 'sla:manage',         resource: 'sla', action: 'manage', description: 'Create/update SLA policies' },

  // Analytics / dashboard
  { code: 'analytics:read',     resource: 'analytics', action: 'read', description: 'View analytics' },
  { code: 'analytics:export',   resource: 'analytics', action: 'export', description: 'Export analytics reports' },
  { code: 'dashboard:read',     resource: 'dashboard', action: 'read', description: 'View dashboard widgets' },

  // Audit & settings
  { code: 'audit:read',         resource: 'audit',    action: 'read',   description: 'Read audit / activity logs' },
  { code: 'settings:read',      resource: 'settings', action: 'read',   description: 'Read system settings' },
  { code: 'settings:write',     resource: 'settings', action: 'write',  description: 'Write system settings' },
];

// ----- Role → permission codes --------------------------------------------
const ROLES = {
  SUPER_ADMIN: { name: 'SUPER_ADMIN', description: 'Full system access',         all: true,  codes: [] as string[] },
  ADMIN:       {
    name: 'ADMIN',
    description: 'Manage users/roles, SLA, templates, analytics',
    all: false,
    codes: [
      'user:read','user:create','user:update','user:delete','user:reset_password',
      'role:read','permission:read',
      'customer:read','customer:update','mention:read','mention:promote',
      'case:read','case:update','case:assign','case:escalate','case:resolve','case:close','case:reopen','case:bulk',
      'note:create','reply:create','reply:submit','reply:approve','reply:publish',
      'template:read','template:manage',
      'sla:read','sla:manage',
      'analytics:read','analytics:export','dashboard:read',
      'audit:read','settings:read',
    ],
  },
  SUPERVISOR: {
    name: 'SUPERVISOR',
    description: 'Inbox oversight, assignments, reply approval, analytics',
    all: false,
    codes: [
      'user:read','customer:read','customer:update',
      'mention:read','mention:promote',
      'case:read','case:update','case:assign','case:escalate','case:resolve','case:close','case:reopen','case:bulk',
      'note:create','reply:create','reply:submit','reply:approve','reply:publish',
      'template:read','template:manage',
      'sla:read',
      'analytics:read','analytics:export','dashboard:read',
    ],
  },
  AGENT: {
    name: 'AGENT',
    description: 'Work assigned cases, write notes, draft replies',
    all: false,
    codes: [
      'customer:read','mention:read',
      'case:read','case:update','case:escalate','case:resolve',
      'note:create','reply:create','reply:submit',
      'template:read',
      'dashboard:read','analytics:read',
    ],
  },
  READ_ONLY: {
    name: 'READ_ONLY',
    description: 'Read-only access to inbox, cases, and analytics',
    all: false,
    codes: [
      'customer:read','mention:read','case:read',
      'template:read','sla:read',
      'analytics:read','dashboard:read',
    ],
  },
};

const PLATFORMS = [
  { code: 'instagram', name: 'Instagram', color: '#E1306C' },
  { code: 'facebook',  name: 'Facebook',  color: '#1877F2' },
  { code: 'linkedin',  name: 'LinkedIn',  color: '#0A66C2' },
  { code: 'twitter',   name: 'Twitter/X', color: '#000000' },
  { code: 'google',    name: 'Google Reviews', color: '#4285F4' },
];

// SLA defaults (minutes) — first response / resolution
const SLA_DEFAULTS: Record<CasePriority, { firstResponse: number; resolution: number }> = {
  CRITICAL: { firstResponse: 15,  resolution: 240 },
  HIGH:     { firstResponse: 60,  resolution: 480 },
  MEDIUM:   { firstResponse: 240, resolution: 1440 },
  LOW:      { firstResponse: 720, resolution: 4320 },
};

const REPLY_TEMPLATES = [
  { name: 'Greeting — generic',     category: 'greeting',   body: 'Hi {{customer_name}}, thanks for reaching out. We are reviewing this and will get back to you shortly.' },
  { name: 'Apology — service issue',category: 'apology',    body: 'Hi {{customer_name}}, we are very sorry for the inconvenience. Could you please share your order number so we can investigate?' },
  { name: 'Apology — delay',        category: 'apology',    body: 'Hi {{customer_name}}, we apologise for the delay. Your case is with our team and we will update you within 24 hours.' },
  { name: 'Information request',    category: 'information',body: 'Hi {{customer_name}}, to help further, could you DM us your registered email and a brief description of the issue?' },
  { name: 'Escalation acknowledgement', category: 'escalation', body: 'Hi {{customer_name}}, this has been escalated to a senior specialist. Expect an update within 2 business hours.' },
  { name: 'Resolution confirmation',category: 'resolution', body: 'Hi {{customer_name}}, glad we could resolve this for you. Please let us know if there is anything else we can help with.' },
  { name: 'Refund initiated',       category: 'resolution', body: 'Hi {{customer_name}}, your refund of {{amount}} has been initiated and should reflect in 3–5 business days.' },
  { name: 'Closing — happy',        category: 'closing',    body: 'Thank you {{customer_name}}! We are closing this conversation. Reach out anytime.' },
  { name: 'Closing — pending customer', category: 'closing',body: 'Hi {{customer_name}}, we have not heard back. We are closing this conversation but will reopen on your reply.' },
  { name: 'Outage update',          category: 'general',    body: 'Thanks for reporting. Our team is aware of an active incident; updates at status.example.com.' },
  { name: 'Compliment thank-you',   category: 'general',    body: 'Thanks for the kind words, {{customer_name}}! We will share this with the team.' },
  { name: 'Policy — out of scope',  category: 'policy',     body: 'Hi {{customer_name}}, unfortunately this falls outside our published policy. Full details at example.com/policy.' },
];

// ----- Helpers -------------------------------------------------------------
async function ensurePermissions() {
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where:  { code: p.code },
      update: { resource: p.resource, action: p.action, description: p.description },
      create: p,
    });
  }
}

async function ensureRolesAndMappings() {
  const allPerms = await prisma.permission.findMany();
  const byCode = new Map(allPerms.map(p => [p.code, p.id]));

  for (const cfg of Object.values(ROLES)) {
    const role = await prisma.role.upsert({
      where:  { name: cfg.name },
      update: { description: cfg.description, isSystem: true },
      create: { name: cfg.name, description: cfg.description, isSystem: true },
    });

    const codes = cfg.all ? allPerms.map(p => p.code) : cfg.codes;
    const wanted = new Set(codes);

    // Reset role permissions to match config (idempotent)
    const current = await prisma.rolePermission.findMany({ where: { roleId: role.id } });
    const currentIds = new Set(current.map(rp => rp.permissionId));
    const wantedIds  = new Set(codes.map(c => byCode.get(c)!).filter(Boolean));

    // Add missing
    for (const id of wantedIds) {
      if (!currentIds.has(id)) {
        await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: id } });
      }
    }
    // Remove extras
    for (const id of currentIds) {
      if (!wantedIds.has(id)) {
        await prisma.rolePermission.delete({ where: { roleId_permissionId: { roleId: role.id, permissionId: id } } });
      }
    }
    void wanted;
  }
}

async function ensureUsers() {
  const password = await bcrypt.hash(SEED_PASSWORD, BCRYPT_COST);
  const now = new Date();

  const definitions = [
    { email: 'superadmin@orm.local', firstName: 'Super',     lastName: 'Admin',      role: 'SUPER_ADMIN' },
    { email: 'admin@orm.local',      firstName: 'Alice',     lastName: 'Admin',      role: 'ADMIN' },
    { email: 'supervisor@orm.local', firstName: 'Sam',       lastName: 'Supervisor', role: 'SUPERVISOR' },
    { email: 'agent1@orm.local',     firstName: 'Anita',     lastName: 'Agent',      role: 'AGENT' },
    { email: 'agent2@orm.local',     firstName: 'Arjun',     lastName: 'Agent',      role: 'AGENT' },
    { email: 'agent3@orm.local',     firstName: 'Aishwarya', lastName: 'Agent',      role: 'AGENT' },
    { email: 'viewer@orm.local',     firstName: 'Vic',       lastName: 'Viewer',     role: 'READ_ONLY' },
  ];

  for (const def of definitions) {
    const user = await prisma.user.upsert({
      where:  { email: def.email },
      update: { firstName: def.firstName, lastName: def.lastName, status: 'ACTIVE' },
      create: {
        email: def.email,
        passwordHash: password,
        firstName: def.firstName,
        lastName: def.lastName,
        status: 'ACTIVE',
        passwordChangedAt: now,
      },
    });

    const role = await prisma.role.findUniqueOrThrow({ where: { name: def.role } });
    await prisma.userRole.upsert({
      where:  { userId_roleId: { userId: user.id, roleId: role.id } },
      update: {},
      create: { userId: user.id, roleId: role.id },
    });
  }
}

async function ensurePlatforms() {
  for (const p of PLATFORMS) {
    await prisma.platform.upsert({
      where:  { code: p.code },
      update: { name: p.name, color: p.color, isEnabled: true },
      create: { code: p.code, name: p.name, color: p.color, isEnabled: true, config: { mode: 'mock' } },
    });
  }
}

async function ensureSlaPolicies() {
  const platforms = await prisma.platform.findMany();
  const priorities: CasePriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

  for (const pl of platforms) {
    for (const pr of priorities) {
      const sla = SLA_DEFAULTS[pr];
      await prisma.slaPolicy.upsert({
        where:  { platform_priority: { platformId: pl.id, priority: pr } },
        update: {
          firstResponseMinutes: sla.firstResponse,
          resolutionMinutes:    sla.resolution,
          isActive: true,
        },
        create: {
          name: `${pl.code}-${pr.toLowerCase()}`,
          platformId: pl.id,
          priority: pr,
          firstResponseMinutes: sla.firstResponse,
          resolutionMinutes:    sla.resolution,
          isActive: true,
        },
      });
    }
  }
}

async function ensureTemplates() {
  const admin = await prisma.user.findUnique({ where: { email: 'admin@orm.local' } });
  for (const t of REPLY_TEMPLATES) {
    await prisma.replyTemplate.upsert({
      where:  { name: t.name },
      update: { body: t.body, category: t.category, isActive: true },
      create: { ...t, isActive: true, createdById: admin?.id },
    });
  }
}

async function ensureCustomersMentionsCases() {
  faker.seed(42); // deterministic
  const platforms = await prisma.platform.findMany();
  const platformByCode = new Map(platforms.map(p => [p.code, p]));

  const existing = await prisma.customer.count();
  if (existing >= 50) {
    console.log(`Customers already seeded (${existing}); skipping mentions/cases generation.`);
    return;
  }

  const TARGET_CUSTOMERS = 50;
  const TARGET_MENTIONS  = 500;
  const CASE_RATIO       = 0.4; // 40% of mentions promoted to cases (~200)

  // Customers
  const customerIds: bigint[] = [];
  for (let i = 0; i < TARGET_CUSTOMERS; i++) {
    const pl = faker.helpers.arrayElement(platforms);
    const handle = faker.internet.username().slice(0, 30);
    const cust = await prisma.customer.create({
      data: {
        platformId:  pl.id,
        externalId:  `seed-${pl.code}-${i}-${faker.string.alphanumeric(8)}`,
        handle,
        displayName: faker.person.fullName(),
        avatarUrl:   faker.image.avatar(),
        email:       faker.internet.email(),
        phone:       faker.phone.number(),
        language:    'en',
        country:     faker.location.countryCode(),
      },
    });
    customerIds.push(cust.id);
  }

  // Mentions
  const sentiments: Sentiment[] = ['POSITIVE', 'NEUTRAL', 'NEGATIVE', 'UNKNOWN'];
  const priorities: CasePriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const statuses: CaseStatus[] = ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'];
  const agentIds = (await prisma.user.findMany({
    where: { userRoles: { some: { role: { name: 'AGENT' } } } },
  })).map(u => u.id);
  const adminId = (await prisma.user.findUniqueOrThrow({ where: { email: 'admin@orm.local' } })).id;

  let caseCounter = 1;
  for (let i = 0; i < TARGET_MENTIONS; i++) {
    const pl = faker.helpers.arrayElement(platforms);
    const customerId = faker.helpers.arrayElement(customerIds);
    const postedAt = faker.date.recent({ days: 30 });
    const sentiment = faker.helpers.arrayElement(sentiments);
    const sentimentScore =
      sentiment === 'POSITIVE' ? faker.number.float({ min: 0.4, max: 1, fractionDigits: 4 }) :
      sentiment === 'NEGATIVE' ? faker.number.float({ min: -1, max: -0.3, fractionDigits: 4 }) :
      sentiment === 'NEUTRAL'  ? faker.number.float({ min: -0.2, max: 0.2, fractionDigits: 4 }) :
      null;

    const mention = await prisma.mention.create({
      data: {
        platformId: pl.id,
        customerId,
        externalId: `seed-msg-${pl.code}-${i}-${faker.string.alphanumeric(10)}`,
        content:    faker.lorem.sentences({ min: 1, max: 4 }),
        sentiment,
        sentimentScore: sentimentScore !== null ? new Prisma.Decimal(sentimentScore) : null,
        language:   'en',
        sourceUrl:  faker.internet.url(),
        postedAt,
      },
    });

    // Optional attachment
    if (faker.datatype.boolean({ probability: 0.15 })) {
      await prisma.mentionAttachment.create({
        data: {
          mentionId: mention.id,
          type: AttachmentType.IMAGE,
          url: faker.image.urlPicsumPhotos(),
          mimeType: 'image/jpeg',
          sizeBytes: faker.number.int({ min: 50_000, max: 800_000 }),
          width: 800, height: 600,
        },
      });
    }

    // Promote ~40% of mentions to cases (skew towards negative)
    const promote =
      sentiment === 'NEGATIVE' ? faker.datatype.boolean({ probability: 0.75 }) :
      faker.datatype.boolean({ probability: CASE_RATIO });

    if (!promote) continue;

    const priority: CasePriority =
      sentiment === 'NEGATIVE' && faker.datatype.boolean({ probability: 0.3 }) ? 'CRITICAL' :
      sentiment === 'NEGATIVE' ? faker.helpers.arrayElement<CasePriority>(['HIGH', 'MEDIUM']) :
      faker.helpers.arrayElement<CasePriority>(priorities);

    const status   = faker.helpers.arrayElement(statuses);
    const assignTo = ['NEW'].includes(status) ? null : faker.helpers.arrayElement(agentIds);

    const sla = await prisma.slaPolicy.findUnique({
      where: { platform_priority: { platformId: pl.id, priority } },
    });

    const slaFirstResponseDueAt = sla ? new Date(postedAt.getTime() + sla.firstResponseMinutes * 60_000) : null;
    const slaResolutionDueAt    = sla ? new Date(postedAt.getTime() + sla.resolutionMinutes    * 60_000) : null;

    const firstResponseAt = ['IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED'].includes(status)
      ? new Date(postedAt.getTime() + faker.number.int({ min: 5, max: 120 }) * 60_000)
      : null;
    const resolvedAt = ['RESOLVED','CLOSED'].includes(status)
      ? new Date(postedAt.getTime() + faker.number.int({ min: 120, max: 1500 }) * 60_000)
      : null;
    const closedAt = status === 'CLOSED' && resolvedAt
      ? new Date(resolvedAt.getTime() + faker.number.int({ min: 5, max: 720 }) * 60_000)
      : null;

    const caseNumber = `ORM-${new Date().getFullYear()}-${String(caseCounter++).padStart(6, '0')}`;
    const created = await prisma.case.create({
      data: {
        caseNumber,
        mentionId:               mention.id,
        platformId:              pl.id,
        customerId,
        status,
        priority,
        assignedToId:            assignTo ?? null,
        slaPolicyId:             sla?.id ?? null,
        slaFirstResponseDueAt,
        slaResolutionDueAt,
        firstResponseAt,
        resolvedAt,
        closedAt,
        createdById:             adminId,
      },
    });

    // Sample note + reply on a subset
    if (faker.datatype.boolean({ probability: 0.5 }) && assignTo) {
      await prisma.caseNote.create({
        data: {
          caseId:   created.id,
          authorId: assignTo,
          body:     faker.lorem.sentence({ min: 6, max: 14 }),
          isInternal: true,
        },
      });
    }

    if (firstResponseAt && assignTo) {
      const replyStatus: ReplyStatus = faker.helpers.arrayElement<ReplyStatus>(['PUBLISHED','PUBLISHED','PUBLISHED','PENDING_APPROVAL','DRAFT']);
      await prisma.caseReply.create({
        data: {
          caseId:   created.id,
          authorId: assignTo,
          body:     faker.lorem.sentences({ min: 1, max: 3 }),
          status:   replyStatus,
          submittedAt: replyStatus === 'DRAFT' ? null : firstResponseAt,
          publishedAt: replyStatus === 'PUBLISHED' ? firstResponseAt : null,
          externalPostId: replyStatus === 'PUBLISHED' ? `ext-${faker.string.alphanumeric(12)}` : null,
        },
      });
    }
  }

  // Sample notifications for the supervisor
  const supervisor = await prisma.user.findUnique({ where: { email: 'supervisor@orm.local' } });
  if (supervisor) {
    const pending = await prisma.caseReply.findMany({ where: { status: 'PENDING_APPROVAL' }, take: 5 });
    for (const r of pending) {
      await prisma.notification.create({
        data: {
          userId: supervisor.id,
          type:   NotificationType.REPLY_PENDING_APPROVAL,
          title:  'Reply awaiting approval',
          body:   `Reply #${r.id} is awaiting your approval.`,
          data:   { caseId: r.caseId.toString(), replyId: r.id.toString() },
        },
      });
    }
  }
}

async function ensureSystemSettings() {
  const settings: Array<{ key: string; value: Prisma.InputJsonValue; description: string }> = [
    { key: 'sla.warning_threshold_percent',   value: 75,          description: 'Send SLA warning at N% of due time elapsed' },
    { key: 'inbox.default_page_size',         value: 20,          description: 'Default page size for inbox listings' },
    { key: 'reply.approval_required_default', value: true,        description: 'Replies require supervisor approval by default' },
    { key: 'audit.retention_days',            value: 365,         description: 'Audit log retention (days)' },
    { key: 'activity.retention_days',         value: 180,         description: 'Activity log retention (days)' },
    { key: 'platforms.enabled',               value: ['instagram','facebook','linkedin','twitter','google'], description: 'Enabled platform codes' },
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where:  { key: s.key },
      update: { value: s.value, description: s.description },
      create: s,
    });
  }
}

// ----- Main ----------------------------------------------------------------
async function main() {
  console.log('Seeding permissions...');         await ensurePermissions();
  console.log('Seeding roles + mappings...');    await ensureRolesAndMappings();
  console.log('Seeding users...');               await ensureUsers();
  console.log('Seeding platforms...');           await ensurePlatforms();
  console.log('Seeding SLA policies...');        await ensureSlaPolicies();
  console.log('Seeding reply templates...');     await ensureTemplates();
  console.log('Seeding customers/mentions/cases (this can take a minute)...');
                                                 await ensureCustomersMentionsCases();
  console.log('Seeding system settings...');     await ensureSystemSettings();
  console.log('Seed complete.');
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
