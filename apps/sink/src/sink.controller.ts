import { Controller, Get } from '@nestjs/common';

@Controller()
export class SinkController {
  @Get('health')
  getHealth(): { status: 'ok'; service: 'sink' } {
    return { status: 'ok', service: 'sink' };
  }
}
