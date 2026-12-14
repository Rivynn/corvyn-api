import { Injectable } from '@nestjs/common';

export interface SystemMetricsSnapshot {
  pid: number;
  uptimeSeconds: number;
  memoryMb: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
  };
  eventLoopDelayMs: number;
  capturedAt: string;
}

function toMb(bytes: number): number {
  return Number((bytes / (1024 * 1024)).toFixed(2));
}

@Injectable()
export class SystemMetricsService {
  async captureSnapshot(): Promise<SystemMetricsSnapshot> {
    const start = performance.now();
    await new Promise<void>((resolve) => setImmediate(resolve));
    const eventLoopDelayMs = Number(
      Math.max(0, performance.now() - start).toFixed(2),
    );

    const mem = process.memoryUsage();

    return {
      pid: process.pid,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryMb: {
        rss: toMb(mem.rss),
        heapTotal: toMb(mem.heapTotal),
        heapUsed: toMb(mem.heapUsed),
        external: toMb(mem.external),
      },
      eventLoopDelayMs,
      capturedAt: new Date().toISOString(),
    };
  }
}
