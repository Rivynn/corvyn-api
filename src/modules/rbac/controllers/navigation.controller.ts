import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import * as actorType from '@common/contracts/actor.type';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import { NavigationService } from '../services/navigation.service';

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
  @ApiOkResponse({ description: 'Menu navigasi berhasil dimuat' })
  async getMenus(@CurrentActor() actor: actorType.ActiveActor) {
    return this.navigationService.getNavigationForActor(actor);
  }
}
