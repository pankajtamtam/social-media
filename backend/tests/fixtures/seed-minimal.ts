/**
 * Minimal seed for integration tests — enough to support an authenticated user
 * and one platform. Faster than the full demo seed.
 */
import bcrypt from 'bcryptjs';
import { getPrisma } from '../helpers/db';

export interface MinimalSeed {
  superAdmin: { id: string; email: string };
  agent:      { id: string; email: string };
  platformId: number;
  passwordPlaintext: string;
}

export async function seedMinimal(): Promise<MinimalSeed> {
  const p = getPrisma();
  const password = 'TestUser!2026Aa';
  const hash = await bcrypt.hash(password, 4);

  const superRole = await p.role.upsert({
    where:  { name: 'SUPER_ADMIN' },
    update: {},
    create: { name: 'SUPER_ADMIN', isSystem: true, description: 'all' },
  });
  const agentRole = await p.role.upsert({
    where:  { name: 'AGENT' },
    update: {},
    create: { name: 'AGENT', isSystem: true, description: 'agent' },
  });

  const platform = await p.platform.upsert({
    where:  { code: 'twitter' },
    update: {},
    create: { code: 'twitter', name: 'Twitter/X', isEnabled: true },
  });

  const superAdmin = await p.user.create({
    data: {
      email: 'super@test.local', passwordHash: hash,
      firstName: 'Super', lastName: 'Admin', status: 'ACTIVE',
      userRoles: { create: { roleId: superRole.id } },
    },
  });

  const agent = await p.user.create({
    data: {
      email: 'agent@test.local', passwordHash: hash,
      firstName: 'Anita', lastName: 'Agent', status: 'ACTIVE',
      userRoles: { create: { roleId: agentRole.id } },
    },
  });

  return {
    superAdmin: { id: superAdmin.id.toString(), email: superAdmin.email },
    agent:      { id: agent.id.toString(),      email: agent.email },
    platformId: platform.id,
    passwordPlaintext: password,
  };
}
