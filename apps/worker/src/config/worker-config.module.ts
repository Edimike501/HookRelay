import { DynamicModule, Global, Module } from '@nestjs/common';
import type { AppConfig } from '@hookrelay/contracts';

export const WORKER_CONFIG = Symbol('WORKER_CONFIG');

@Global()
@Module({})
export class WorkerConfigModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: WorkerConfigModule,
      providers: [
        {
          provide: WORKER_CONFIG,
          useValue: config,
        },
      ],
      exports: [WORKER_CONFIG],
    };
  }
}
