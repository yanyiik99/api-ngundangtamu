import { Global, Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { securityConfig } from '../config/configuration';
import { ApiKeyGuard } from './guards/api-key.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [securityConfig.KEY],
      useFactory: (config: ConfigType<typeof securityConfig>) => ({
        secret: config.jwtSecret || undefined,
      }),
    }),
  ],
  providers: [ApiKeyGuard, JwtAuthGuard, RolesGuard],
  exports: [JwtModule, ApiKeyGuard, JwtAuthGuard, RolesGuard],
})
export class CommonModule {}
