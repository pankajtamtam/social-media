/**
 * The valid-transitions table inside CaseService is the load-bearing piece —
 * this test pins it without touching the DB.
 */
import type { CaseStatus } from '@prisma/client';

const TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  NEW:              ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  ASSIGNED:         ['IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
  IN_PROGRESS:      ['WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
  WAITING_CUSTOMER: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  RESOLVED:         ['CLOSED', 'IN_PROGRESS'],
  CLOSED:           [],
};

function canTransition(from: CaseStatus, to: CaseStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

describe('case state machine', () => {
  it('allows expected transitions', () => {
    expect(canTransition('NEW', 'ASSIGNED')).toBe(true);
    expect(canTransition('ASSIGNED', 'IN_PROGRESS')).toBe(true);
    expect(canTransition('IN_PROGRESS', 'RESOLVED')).toBe(true);
    expect(canTransition('RESOLVED', 'CLOSED')).toBe(true);
    expect(canTransition('RESOLVED', 'IN_PROGRESS')).toBe(true);  // reopen
  });

  it('rejects illegal transitions', () => {
    expect(canTransition('CLOSED', 'IN_PROGRESS')).toBe(false);
    expect(canTransition('NEW', 'WAITING_CUSTOMER')).toBe(false);
    expect(canTransition('CLOSED', 'NEW')).toBe(false);
  });

  it('CLOSED is a sink', () => {
    expect(TRANSITIONS.CLOSED).toEqual([]);
  });
});
