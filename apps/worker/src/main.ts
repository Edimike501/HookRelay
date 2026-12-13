import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loadConfigOrExit } from '@hookrelay/contracts';
import { WorkerModule } from './worker.module';

async function bootstrap(): Promise<void> {
  const config = loadConfigOrExit();
  const app = await NestFactory.create(WorkerModule.register(config));
  app.enableShutdownHooks();
  await app.listen(config.WORKER_METRICS_PORT);
}

void bootstrap();
