import { Injectable, Logger } from '@nestjs/common';

export interface FcmMulticastPayload {
  tokens: string[];
  title: string;
  body: string;
  imageUrl?: string | null;
  data?: Record<string, string>;
}

export interface FcmSendResult {
  successCount: number;
  invalidTokens: string[];
}

@Injectable()
export class FcmAdapter {
  private readonly logger = new Logger(FcmAdapter.name);

  async sendMulticast(payload: FcmMulticastPayload): Promise<FcmSendResult> {
    if (payload.tokens.length === 0) {
      return { successCount: 0, invalidTokens: [] };
    }

    // Hook siap pakai untuk Firebase Admin SDK (messaging().sendEachForMulticast)
    // saat kredensial FCM diaktifkan di environment produksi.
    this.logger.debug(
      `FCM dispatch to ${payload.tokens.length} device(s): "${payload.title}"`,
    );

    return {
      successCount: payload.tokens.length,
      invalidTokens: [],
    };
  }
}