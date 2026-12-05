import { Injectable } from '@nestjs/common';

export interface ApiInfo {
  name: string;
  product: string;
  status: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  timestamp: string;
}

@Injectable()
export class AppService {
  getInfo(): ApiInfo {
    return {
      name: 'ngundangtamu-api',
      product: 'ngundangtamu.com',
      status: 'ok',
    };
  }

  getHealth(): HealthStatus {
    return {
      status: 'ok',
      service: 'ngundangtamu-api',
      timestamp: new Date().toISOString(),
    };
  }
}
