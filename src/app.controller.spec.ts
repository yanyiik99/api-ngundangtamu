import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return API info for ngundangtamu.com', () => {
      expect(appController.getInfo()).toEqual({
        name: 'ngundangtamu-api',
        product: 'ngundangtamu.com',
        status: 'ok',
      });
    });
  });

  describe('health', () => {
    it('should return health status', () => {
      const health = appController.getHealth();
      expect(health.status).toBe('ok');
      expect(health.service).toBe('ngundangtamu-api');
      expect(typeof health.timestamp).toBe('string');
    });
  });
});
