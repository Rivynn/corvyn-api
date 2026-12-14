import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { ApiEnvelopeResponse } from '@common/decorators/api-standard-responses.decorator';
import { Public } from '@common/decorators/public.decorator';
import { SWAGGER_TAGS } from '@config/swagger.config';

export interface HealthStatusResult {
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
  uptimeSeconds: number;
}

@ApiTags(SWAGGER_TAGS.HEALTH)
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  @Public()
  @ApiEnvelopeResponse({
    description: 'Status kesehatan API dan koneksi database MySQL',
    isPublic: true,
  })
  async check(): Promise<HealthStatusResult> {
    let dbConnected = false;
    try {
      if (this.dataSource.isInitialized) {
        await this.dataSource.query('SELECT 1');
        dbConnected = true;
      }
    } catch {
      dbConnected = false;
    }

    return {
      status: dbConnected ? 'ok' : 'degraded',
      database: dbConnected ? 'connected' : 'disconnected',
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }
}
