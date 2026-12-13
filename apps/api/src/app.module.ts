import { DynamicModule, Module } from '@nestjs/common';
import type { AppConfig } from '@hookrelay/contracts';
import { AppConfigModule } from './config/app-config.module';
import { HealthModule } from './health/health.module';
import { InfraModule } from './infra/infra.module';

@Module({})
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [AppConfigModule.forRoot(config), InfraModule, HealthModule],
    };
  }
}
