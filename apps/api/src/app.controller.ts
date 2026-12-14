import { Controller, Get } from '@nestjs/common';
import type { ApiHealthResponse } from '@orderwise/shared';

@Controller('health')
export class AppController {
  @Get()
  getHealth(): ApiHealthResponse {
    return {
      status: 'ok',
      service: 'orderwise-api',
      timestamp: new Date().toISOString(),
    };
  }
}

