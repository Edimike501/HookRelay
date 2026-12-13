import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loadConfigOrExit } from '@hookrelay/contracts';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const config = loadConfigOrExit();
  const app = await NestFactory.create(AppModule.register(config), {
    rawBody: true,
  });
  app.enableShutdownHooks();
  await app.listen(config.API_PORT);
}

void bootstrap();
