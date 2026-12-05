import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module';
import { HttpLoggerMiddleware } from './common/middleware/http-logger.middleware';
import { RateLimitMiddleware } from './common/middleware/rate-limit.middleware';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { SecurityHeadersMiddleware } from './common/middleware/security-headers.middleware';
import { databaseConfig, securityConfig } from './config/configuration';
import { validateEnv } from './config/validation';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, securityConfig],
      validate: validateEnv,
    }),
    CommonModule,
    PrismaModule,
    UsersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(
        RequestIdMiddleware,
        SecurityHeadersMiddleware,
        HttpLoggerMiddleware,
      )
      .forRoutes('{*splat}');

    consumer
      .apply(RateLimitMiddleware)
      .exclude('health', 'docs', 'docs/{*splat}', 'docs-json')
      .forRoutes('{*splat}');
  }
}
