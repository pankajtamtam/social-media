/**
 * Recursively convert BigInt values to strings so they can be JSON-serialised.
 * Prisma returns BigInt for IDs declared as BigInt in the schema.
 */
export function jsonSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))) as T;
}
