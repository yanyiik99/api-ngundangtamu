import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { HttpExceptionFilter } from './../src/common/filters/http-exception.filter';
import { LoggingInterceptor } from './../src/common/interceptors/logging.interceptor';
import { TimeoutInterceptor } from './../src/common/interceptors/timeout.interceptor';
import { TransformResponseInterceptor } from './../src/common/interceptors/transform-response.interceptor';
import { TrimStringsPipe } from './../src/common/pipes/trim-strings.pipe';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new TrimStringsPipe(),
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalInterceptors(
      new LoggingInterceptor(),
      new TimeoutInterceptor(30000),
      new TransformResponseInterceptor(),
      new ClassSerializerInterceptor(app.get(Reflector)),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  it('/api (GET) returns wrapped response with middleware headers', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-frame-options']).toBe('DENY');
        expect(res.headers['x-ratelimit-limit']).toBeDefined();
        expect(res.headers['x-ratelimit-remaining']).toBeDefined();
        expect(res.body).toMatchObject({
          success: true,
          data: {
            name: 'ngundangtamu-api',
            product: 'ngundangtamu.com',
            status: 'ok',
          },
        });
      });
  });

  it('/api/health (GET) returns wrapped health status without rate limit', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-ratelimit-limit']).toBeUndefined();
        expect(res.body).toMatchObject({
          success: true,
          data: {
            status: 'ok',
            service: 'ngundangtamu-api',
          },
        });
      });
  });

  it('/api/users/0 (GET) rejects non-positive id with consistent error envelope', () => {
    return request(app.getHttpServer())
      .get('/api/users/0')
      .expect(400)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
        expect(res.body).toMatchObject({
          success: false,
          path: '/api/users/0',
          requestId: res.headers['x-request-id'],
        });
      });
  });

  it('/api/does-not-exist (GET) still gets x-request-id on 404', () => {
    return request(app.getHttpServer())
      .get('/api/does-not-exist')
      .expect(404)
      .expect((res) => {
        expect(res.headers['x-request-id']).toBeDefined();
        expect(res.body).toMatchObject({
          success: false,
          path: '/api/does-not-exist',
          requestId: res.headers['x-request-id'],
        });
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
