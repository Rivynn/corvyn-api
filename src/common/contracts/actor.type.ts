export type ClientPlatform = 'web' | 'mobile' | 'system' | 'unknown';

export interface ActiveActor {
  userId: string;
  role: string;
  permissions?: string[];
  sessionId?: string;
  clientType?: ClientPlatform;
}
