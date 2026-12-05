import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  RequestTimeoutException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { delay, firstValueFrom, of } from 'rxjs';
import { ApiKeyGuard } from './guards/api-key.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { TimeoutInterceptor } from './interceptors/timeout.interceptor';
import { TransformResponseInterceptor } from './interceptors/transform-response.interceptor';
import type { AuthenticatedRequest } from './interfaces/authenticated-request.interface';
import { ParsePositiveIntPipe } from './pipes/parse-positive-int.pipe';
import { TrimStringsPipe } from './pipes/trim-strings.pipe';

function createHttpContext(
  request: Partial<AuthenticatedRequest>,
  statusCode = 200,
): ExecutionContext {
  const response = {
    statusCode,
    setHeader: jest.fn(),
  };

  return {
    getType: () => 'http',
    getHandler: () => (() => undefined) as unknown,
    getClass: () => class TestController {},
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;
}

describe('Common Guards, Interceptors, and Pipes', () => {
  describe('RolesGuard', () => {
    it('allows access when user role matches @Roles metadata', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['admin']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const ctx = createHttpContext({
        user: { id: 1, email: 'a@b.com', role: 'admin' },
      });

      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('throws ForbiddenException when user role does not match', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['admin']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const ctx = createHttpContext({
        user: { id: 2, email: 'u@b.com', role: 'guest' },
      });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });
  });

  describe('ApiKeyGuard', () => {
    const config = {
      jwtSecret: 'secret',
      apiKey: 'valid-api-key',
      requestTimeoutMs: 30000,
      rateLimitTtlMs: 60000,
      rateLimitMax: 100,
    };

    it('allows valid x-api-key header', () => {
      const guard = new ApiKeyGuard(config);
      const ctx = createHttpContext({
        headers: { 'x-api-key': 'valid-api-key' },
      });

      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('rejects missing or wrong x-api-key header', () => {
      const guard = new ApiKeyGuard(config);
      const ctx = createHttpContext({
        headers: { 'x-api-key': 'wrong-key' },
      });

      expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
    });
  });

  describe('JwtAuthGuard', () => {
    const config = {
      jwtSecret: 'test-secret',
      apiKey: 'test-key',
      requestTimeoutMs: 30000,
      rateLimitTtlMs: 60000,
      rateLimitMax: 100,
    };

    it('bypasses verification for @Public routes', async () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(true),
      } as unknown as Reflector;
      const jwtService = new JwtService({ secret: config.jwtSecret });
      const guard = new JwtAuthGuard(jwtService, reflector, config);

      await expect(
        guard.canActivate(createHttpContext({ headers: {} })),
      ).resolves.toBe(true);
    });

    it('verifies bearer token and attaches request.user', async () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(false),
      } as unknown as Reflector;
      const jwtService = new JwtService({ secret: config.jwtSecret });
      const token = await jwtService.signAsync({
        sub: 10,
        email: 'admin@ngundangtamu.com',
        role: 'admin',
        vendorId: 2,
      });

      const request: Partial<AuthenticatedRequest> = {
        headers: { authorization: `Bearer ${token}` },
      };
      const guard = new JwtAuthGuard(jwtService, reflector, config);

      await expect(guard.canActivate(createHttpContext(request))).resolves.toBe(
        true,
      );
      expect(request.user).toEqual({
        id: 10,
        email: 'admin@ngundangtamu.com',
        role: 'admin',
        vendorId: 2,
      });
    });

    it('throws UnauthorizedException for missing token', async () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(false),
      } as unknown as Reflector;
      const jwtService = new JwtService({ secret: config.jwtSecret });
      const guard = new JwtAuthGuard(jwtService, reflector, config);

      await expect(
        guard.canActivate(createHttpContext({ headers: {} })),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('TransformResponseInterceptor', () => {
    it('wraps standard JSON payloads in an envelope', async () => {
      const interceptor = new TransformResponseInterceptor();
      const ctx = createHttpContext({}, 200);

      const result = await firstValueFrom(
        interceptor.intercept(ctx, { handle: () => of({ ok: true }) }),
      );

      expect(result).toMatchObject({
        success: true,
        data: { ok: true },
      });
      expect(typeof (result as { timestamp: string }).timestamp).toBe('string');
    });

    it('passes through 204 No Content responses untouched', async () => {
      const interceptor = new TransformResponseInterceptor();
      const ctx = createHttpContext({}, 204);

      const result = await firstValueFrom(
        interceptor.intercept(ctx, { handle: () => of(undefined) }),
      );

      expect(result).toBeUndefined();
    });
  });

  describe('TimeoutInterceptor', () => {
    it('throws RequestTimeoutException when handler exceeds timeout', async () => {
      const interceptor = new TimeoutInterceptor(25);
      const ctx = createHttpContext({});

      await expect(
        firstValueFrom(
          interceptor.intercept(ctx, {
            handle: () => of('slow').pipe(delay(80)),
          }),
        ),
      ).rejects.toThrow(RequestTimeoutException);
    });
  });

  describe('ParsePositiveIntPipe', () => {
    const pipe = new ParsePositiveIntPipe();

    it('parses valid positive integer strings', () => {
      expect(pipe.transform('42', { type: 'param', data: 'id' })).toBe(42);
    });

    it('rejects zero, negative numbers, and non-numeric strings', () => {
      expect(() => pipe.transform('0', { type: 'param', data: 'id' })).toThrow(
        BadRequestException,
      );
      expect(() => pipe.transform('-5', { type: 'param', data: 'id' })).toThrow(
        BadRequestException,
      );
      expect(() =>
        pipe.transform('abc', { type: 'param', data: 'id' }),
      ).toThrow(BadRequestException);
    });
  });

  describe('TrimStringsPipe', () => {
    const pipe = new TrimStringsPipe();

    it('recursively trims body strings while preserving password fields', () => {
      const input = {
        name: '  Budi  ',
        password: '  keep-spaces  ',
        nested: { note: '  hello  ' },
      };

      expect(pipe.transform(input, { type: 'body' })).toEqual({
        name: 'Budi',
        password: '  keep-spaces  ',
        nested: { note: 'hello' },
      });
    });
  });
});
