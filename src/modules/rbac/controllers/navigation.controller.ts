import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import * as actorType from '@common/contracts/actor.type';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import { NavigationService } from '../services/navigation.service';
import * as rbacTypes from '../types/rbac.types';

@ApiTags(SWAGGER_TAGS.RBAC)
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@Controller('navigation')
export class NavigationController {
  constructor(private readonly navigationService: NavigationService) {}

  @Get('menus')
  @ApiOperation({
    summary:
      'Ambil menu navigasi & konteks panel sesuai role dan permission user aktif',
  })
  @ApiQuery({
    name: 'panel',
    required: false,
    enum: [
      'main_panel',
      'personal_workspace',
      'corvyn_team',
      'business_hub',
      'client_order',
    ],
  })
  @ApiOkResponse({ description: 'Menu navigasi berhasil dimuat' })
  async getMenus(
    @CurrentActor() actor: actorType.ActiveActor,
    @Query('panel') panel?: rbacTypes.PanelContextKey,
  ) {
    return this.navigationService.getNavigationForActor(actor, panel);
  }
}