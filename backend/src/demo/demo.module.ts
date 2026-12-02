import { Module } from '@nestjs/common';
import { DemoController } from './demo.controller';
import { DemoService } from './demo.service';
import { SeedRunner } from './seed-runner';

@Module({
  controllers: [DemoController],
  providers: [DemoService, SeedRunner],
})
export class DemoModule {}
