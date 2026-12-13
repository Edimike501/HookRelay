import { DynamicModule, Module } from '@nestjs/common';
import type { AppConfig } from '@hookrelay/contracts';
import { WorkerConfigModule } from './config/worker-config.module';
import { HealthModule } from './health/health.module';
import { InfraModule } from './infra/infra.module';

@Module({})
export class WorkerModule {
  static register(config: AppConfig): DynamicModule {
    return {
      module: WorkerModule,
      imports: [WorkerConfigModule.forRoot(config), InfraModule, HealthModule],
    };
  }
}
