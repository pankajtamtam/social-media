import * as yup from 'yup';

const STATUSES   = ['NEW','ASSIGNED','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED'];
const PRIORITIES = ['CRITICAL','HIGH','MEDIUM','LOW'];

const csvOf = (allowed: string[]) =>
  yup.string().transform((v: unknown) =>
    typeof v === 'string'
      ? v.split(',').map((s) => s.trim()).filter(Boolean)
      : v,
  ).test('subset', `must be a comma-separated subset of: ${allowed.join(',')}`, (v: unknown) => {
    if (v === undefined || v === null) return true;
    return Array.isArray(v) && v.every((x) => allowed.includes(String(x)));
  });

export const listCasesQuerySchema = yup.object({
  page:        yup.number().integer().min(1).default(1),
  pageSize:    yup.number().integer().min(1).max(100).default(20),
  status:      csvOf(STATUSES),
  priority:    csvOf(PRIORITIES),
  platformId:  csvOf([]).transform((v: unknown) => v),
  assignedTo:  yup.lazy((value) => typeof value === 'string' && value === 'unassigned' ? yup.string() : yup.number().integer()),
  customerId:  yup.number().integer(),
  caseNumber:  yup.string().max(40),
  search:      yup.string().max(200),
  from:        yup.date(),
  to:          yup.date(),
  slaAtRisk:   yup.boolean(),
  sort:        yup.string().max(200),
});

export const updateCaseSchema = yup.object({
  status:   yup.string().oneOf(STATUSES),
  priority: yup.string().oneOf(PRIORITIES),
}).strict().noUnknown();

export const assignCaseSchema = yup.object({
  assignedToId: yup.string().matches(/^\d+$/).required(),
  reason:       yup.string().max(500).optional(),
}).strict();

export const bulkActionSchema = yup.object({
  caseIds: yup.array().of(yup.string().matches(/^\d+$/).required()).min(1).max(100).required(),
  action: yup.object({
    type:  yup.string().oneOf(['status', 'priority', 'assign']).required(),
    value: yup.string().required(),
  }).required(),
}).strict();
