import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { DemoService } from './demo.service';
import { ResetDatabaseDto } from './dto/reset-database.dto';

@Controller('demo')
export class DemoController {
  constructor(private readonly demoService: DemoService) {}

  // Reinicia la base de datos al seed. 404 si no está activado, 403 si el código es
  // incorrecto, 409 si ya hay un reinicio en marcha.
  @Post('reset-database')
  @HttpCode(200)
  resetDatabase(@Body() dto: ResetDatabaseDto) {
    return this.demoService.resetDatabase(dto.key);
  }
}
