export type ClientPlatform = 'web' | 'mobile' | 'system' | 'unknown';

export interface ActiveActor {
  userId: string;
  publicId?: string | null;
  role: string;
  permissions?: string[];
  sessionId?: string;
  clientType?: ClientPlatform;
}
