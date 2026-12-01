import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { DemoService } from './demo.service';
import { ResetRolesDto } from './dto/reset-roles.dto';

@Controller('demo')
export class DemoController {
  constructor(private readonly demoService: DemoService) {}

  // 404 si no está activado en el servidor, 403 si el código es incorrecto
  @Post('reset-roles')
  @HttpCode(200)
  resetRoles(@Body() dto: ResetRolesDto) {
    return this.demoService.resetRoles(dto.key);
  }
}
