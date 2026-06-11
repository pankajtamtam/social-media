import * as yup from 'yup';

export const idParamSchema = yup.object({
  id: yup.string().matches(/^\d+$/, 'id must be numeric').required(),
});

export const pageQuerySchema = yup.object({
  page:     yup.number().integer().min(1).default(1),
  pageSize: yup.number().integer().min(1).max(100).default(20),
  sort:     yup.string().optional(),
});

export function asBigInt(s: string): bigint { return BigInt(s); }
export function asInt(s: string): number { return Number(s); }

export const enumString = (values: readonly string[]) =>
  yup.string().oneOf(values as string[]);

export const csvEnum = (values: readonly string[]) =>
  yup.string().transform((v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v)).test(
    'each-in-enum',
    `values must be a comma-separated list of: ${values.join(',')}`,
    (v: unknown) => v === undefined || (Array.isArray(v) && v.every((x) => values.includes(String(x)))),
  );
