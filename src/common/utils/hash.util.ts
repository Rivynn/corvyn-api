import { createHash, timingSafeEqual } from 'node:crypto';

export function hashSha256(plainText: string): string {
  return createHash('sha256').update(plainText).digest('hex');
}

export function verifySha256(plainText: string, expectedHash: string): boolean {
  const actualBuffer = Buffer.from(hashSha256(plainText), 'utf8');
  const expectedBuffer = Buffer.from(expectedHash, 'utf8');
  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }
  return timingSafeEqual(actualBuffer, expectedBuffer);
}
