import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  MessageEvent,
  Param,
  Patch,
  Post,
  Query,
  Sse,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import * as actorType from '@common/contracts/actor.type';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY } from '@config/swagger.config';
import * as listNotificationsSchema from '../dto/list-notifications.schema';
import * as registerDeviceSchema from '../dto/register-device.schema';
import * as sendNotificationSchema from '../dto/send-notification.schema';
import { DeviceTokenService } from '../services/device-token.service';
import { NotificationsService } from '../services/notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly deviceTokenService: DeviceTokenService,
  ) {}

  @Post('send')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Kirim notifikasi dengan kategori bebas (chat, order, maintenance, dll.), target fleksibel & gambar opsional',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['title', 'body', 'target'],
      properties: {
        type: { type: 'string', example: 'order.status_updated' },
        category: { type: 'string', example: 'order' },
        title: { type: 'string', example: 'Status Pesanan Diperbarui' },
        body: {
          type: 'string',
          example: 'Pesanan #INV-001 sedang diproses tim.',
        },
        imageUrl: {
          type: 'string',
          nullable: true,
          example: '/api/v1/files/public/announcements/banner.webp',
        },
        actionUrl: {
          type: 'string',
          nullable: true,
          example: '/orders/INV-001',
        },
        target: {
          type: 'object',
          properties: {
            broadcastAll: { type: 'boolean', example: false },
            userIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
            },
            roleCodes: {
              type: 'array',
              items: { type: 'string' },
              example: ['team_member'],
            },
            permissionCodes: {
              type: 'array',
              items: { type: 'string' },
              example: ['orders:manage'],
            },
            excludeUserIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
            },
          },
        },
      },
    },
  })
  async send(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(sendNotificationSchema.SendNotificationSchema))
    body: sendNotificationSchema.SendNotificationInput,
  ) {
    return this.notificationsService.dispatch({
      type: body.type,
      category: body.category,
      title: body.title,
      body: body.body,
      imageUrl: body.imageUrl ?? null,
      actionUrl: body.actionUrl ?? null,
      data: body.data ?? {},
      createdByUserId: actor.userId,
      target: body.target,
    });
  }

  @Get()
  @ApiOperation({
    summary:
      'Ambil inbox notifikasi user (filter kategori bebas, menandai terkirim & unreadCount)',
  })
  async listInbox(
    @CurrentActor() actor: actorType.ActiveActor,
    @Query(
      new ZodValidationPipe(
        listNotificationsSchema.ListNotificationsQuerySchema,
      ),
    )
    query: listNotificationsSchema.ListNotificationsQueryInput,
  ) {
    return this.notificationsService.getInbox(actor.userId, query);
  }

  @Get(':notificationId/stats')
  @ApiOperation({
    summary: 'Lihat statistik terkirim (delivered) & terbaca (read)',
  })
  @ApiOkResponse({ description: 'Statistik pengiriman notifikasi' })
  async stats(@Param('notificationId') notificationId: string) {
    return this.notificationsService.getDeliveryStats(notificationId);
  }

  @Sse('stream')
  @ApiOperation({ summary: 'Live stream notifikasi real-time via SSE' })
  stream(
    @CurrentActor() actor: actorType.ActiveActor,
  ): Observable<MessageEvent> {
    return this.notificationsService
      .subscribeStream(actor.userId)
      .pipe(map((item) => ({ data: item.data })));
  }

  @Patch(':notificationId/read')
  @ApiOperation({ summary: 'Tandai satu notifikasi sebagai sudah dibaca' })
  async markAsRead(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param('notificationId') notificationId: string,
  ) {
    return this.notificationsService.markRead(actor.userId, notificationId);
  }

  @Patch('read-all')
  @ApiOperation({
    summary: 'Tandai semua notifikasi milik user sebagai dibaca',
  })
  async markAllAsRead(@CurrentActor() actor: actorType.ActiveActor) {
    return this.notificationsService.markAllRead(actor.userId);
  }

  @Post('devices')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Daftarkan / perbarui token FCM perangkat user' })
  async registerDevice(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(registerDeviceSchema.RegisterDeviceSchema))
    body: registerDeviceSchema.RegisterDeviceInput,
  ) {
    return this.deviceTokenService.registerDevice(actor.userId, body);
  }

  @Delete('devices')
  @ApiOperation({
    summary: 'Nonaktifkan token FCM perangkat saat logout/uninstall',
  })
  async deactivateDevice(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(registerDeviceSchema.DeactivateDeviceSchema))
    body: registerDeviceSchema.DeactivateDeviceInput,
  ) {
    return this.deviceTokenService.deactivateDevice(
      actor.userId,
      body.fcmToken,
    );
  }
}