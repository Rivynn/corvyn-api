export type ActivitySeverity = 'info' | 'warning' | 'critical';

export interface ActivityActorSnapshot {
  actorId?: string | null;
  actorRole?: string | null;
  actorLabel?: string | null;
}

export interface ActivityEventPayload extends ActivityActorSnapshot {
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  severity?: ActivitySeverity;
  metadata?: Record<string, unknown>;
}
