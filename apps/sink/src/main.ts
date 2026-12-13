import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loadSinkConfigOrExit } from '@hookrelay/contracts';
import { SinkModule } from './sink.module';

async function bootstrap(): Promise<void> {
  const config = loadSinkConfigOrExit();
  const app = await NestFactory.create(SinkModule, {
    rawBody: true,
  });
  app.enableShutdownHooks();
  await app.listen(config.SINK_PORT);
}

void bootstrap();
