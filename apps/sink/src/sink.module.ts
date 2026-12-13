import { Module } from '@nestjs/common';
import { SinkController } from './sink.controller';

@Module({
  controllers: [SinkController],
})
export class SinkModule {}
