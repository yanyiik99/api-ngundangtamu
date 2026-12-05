import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import type { ApiInfo, HealthStatus } from './app.service';

@ApiTags('App')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Get basic API information' })
  @ApiOkResponse({ description: 'Returns service name, product, and status' })
  getInfo(): ApiInfo {
    return this.appService.getInfo();
  }

  @Get('health')
  @ApiOperation({ summary: 'Check API health status' })
  @ApiOkResponse({ description: 'Returns service health and timestamp' })
  getHealth(): HealthStatus {
    return this.appService.getHealth();
  }
}
