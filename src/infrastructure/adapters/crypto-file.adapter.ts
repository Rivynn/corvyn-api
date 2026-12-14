import { Injectable } from '@nestjs/common';
import * as crypto from 'node:crypto';

export interface EncryptedPayload {
  ciphertext: Buffer;
  ivHex: string;
  authTagHex: string;
}

@Injectable()
export class CryptoFileAdapter {
  private readonly keyBuffer: Buffer;

  constructor() {
    const rawKey =
      process.env.FILE_ENCRYPTION_KEY ??
      'corvyn-dev-32-byte-master-key-change-in-prod!!';
    this.keyBuffer = crypto.createHash('sha256').update(rawKey).digest();
  }

  encryptBuffer(plainBuffer: Buffer): EncryptedPayload {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.keyBuffer, iv);
    const ciphertext = Buffer.concat([
      cipher.update(plainBuffer),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return {
      ciphertext,
      ivHex: iv.toString('hex'),
      authTagHex: authTag.toString('hex'),
    };
  }

  decryptBuffer(
    ciphertext: Buffer,
    ivHex: string,
    authTagHex: string,
  ): Buffer {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.keyBuffer, iv);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  }
}