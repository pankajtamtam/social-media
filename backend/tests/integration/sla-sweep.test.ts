/**
 * Run the SLA sweep against seeded data and confirm it records breach events
 * idempotently. Requires DB; skipped via SKIP_INTEGRATION.
 */
import { SlaService } from '../../src/services';
import { getPrisma, truncateAll, disconnect } from '../helpers/db';
import { seedMinimal } from '../fixtures/seed-minimal';

const RUN = process.env.SKIP_INTEGRATION !== '1';
const d = RUN ? describe : describe.skip;

d('sla sweep', () => {
  beforeAll(async () => { await truncateAll(); await seedMinimal(); });
  afterAll(disconnect);

  it('records breach exactly once per case/type', async () => {
    const p = getPrisma();
    const platform = await p.platform.findUniqueOrThrow({ where: { code: 'twitter' } });
    const customer = await p.customer.create({
      data: { platformId: platform.id, externalId: 'cust-1', displayName: 'Test' },
    });
    const past = new Date(Date.now() - 60 * 60_000);
    const mention = await p.mention.create({
      data: { platformId: platform.id, customerId: customer.id, externalId: 'm-1', content: 'help', postedAt: past },
    });
    await p.case.create({
      data: {
        caseNumber: 'ORM-TEST-000001', mentionId: mention.id, platformId: platform.id, customerId: customer.id,
        status: 'NEW', priority: 'HIGH',
        slaFirstResponseDueAt: new Date(Date.now() - 30 * 60_000),
        slaResolutionDueAt:    new Date(Date.now() - 15 * 60_000),
      },
    });

    const r1 = await SlaService.runSweep();
    expect(r1.breaches).toBeGreaterThanOrEqual(2);
    const eventsAfter1 = await p.slaEvent.count();

    // Second sweep should not create new breach events for the same case/type.
    const r2 = await SlaService.runSweep();
    const eventsAfter2 = await p.slaEvent.count();
    expect(eventsAfter2).toBe(eventsAfter1);
    expect(r2.breaches).toBe(0);
  });
});
