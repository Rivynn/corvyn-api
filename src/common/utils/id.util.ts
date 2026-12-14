import { randomBytes, randomUUID } from 'node:crypto';

export function generateUuid(): string {
  return randomUUID();
}

export function generatePrefixedId(prefix: string, byteLength = 6): string {
  return `${prefix}_${randomBytes(byteLength).toString('hex')}`;
}

export function generateTrackingCode(prefix = 'CRV'): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${randomPart}`;
}
