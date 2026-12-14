import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(
  plainPassword: string,
  storedHash: string,
): boolean {
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) {
    return false;
  }

  const derivedBuf = scryptSync(plainPassword, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');

  if (derivedBuf.length !== originalBuf.length) {
    return false;
  }

  return timingSafeEqual(derivedBuf, originalBuf);
}

export function hashSha256(plainText: string): string {
  return createHash('sha256').update(plainText).digest('hex');
}

export function verifySha256(plainText: string, expectedHash: string): boolean {
  const actualBuf = Buffer.from(hashSha256(plainText), 'utf8');
  const expectedBuf = Buffer.from(expectedHash, 'utf8');
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(actualBuf, expectedBuf);
}
